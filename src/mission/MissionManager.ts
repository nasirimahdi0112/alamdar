import type { AudioManager } from '@/audio/AudioManager';
import type { Character } from '@/character/Character';
import { MissionAudio } from '@/audio/MissionAudio';
import MISSION_CONFIG from '@/config/missionConfig';
import type { Mission } from '@/mission/Mission';
import {
  createMissionChains,
  detectNewlyDiscoveredLandmarks,
  findTriggeredHiddenMissions,
  registerCoreMissionCatalog,
  registerEpisodeCatalog,
  resolveMasterCollectionProgress,
} from '@/mission/MissionCatalog';
import type { MissionChain } from '@/mission/MissionChain';
import { MissionEvent } from '@/mission/MissionEvent';
import { MissionGenerator } from '@/mission/MissionGenerator';
import { MissionSystem } from '@/mission/MissionSystem';
import { MissionTracker } from '@/mission/MissionTracker';
import { MissionUI } from '@/mission/MissionUI';
import { SideMission } from '@/mission/SideMission';
import type { MissionEvalContext, MissionWorldBridge, MissionWorldFrame } from '@/mission/types';
import { StoryState } from '@/narrative/StoryState';
import type { CharacterId } from '@/narrative/types';
import { ProgressionManager } from '@/progression/ProgressionManager';
import { toPersianDigits } from '@/progression/StatTracker';
import type { ProgressionEvalContext } from '@/progression/types';
import type { WeatherType } from '@/weather/types';
import type { WorldManager } from '@/world/WorldManager';

export interface ActiveMapMarker {
  readonly missionId: string;
  readonly title: string;
  readonly x: number;
  readonly z: number;
  readonly color: string;
}

/**
 * مدیر جامع کل سیستم مأموریت‌ها، زنجیره‌ها، مأموریت‌های پویا، پیشرفت، دستاوردها و رابط کاربری
 */
export class MissionManager {
  public readonly missionSystem: MissionSystem;
  public readonly tracker: MissionTracker;
  public readonly generator: MissionGenerator;
  public readonly progressionManager: ProgressionManager;
  public ui: MissionUI | null = null;

  private audio: MissionAudio | null = null;
  private storyState: StoryState;
  private worldBridge: MissionWorldBridge = {};
  private worldManager: WorldManager | null = null;

  private activeMissions: Mission[] = [];
  private readonly completedMissions: Set<string> = new Set();
  private readonly failedMissions: Set<string> = new Set();
  private availableMissions: Mission[] = [];
  private chains: Map<string, MissionChain> = new Map();
  private readonly loadedEpisodes: Set<number> = new Set();

  private initialized = false;
  private evalTimer = 0;
  private saveTimer = 0;
  private landmarkTimer = 0;
  private lastWeather: WeatherType = 'CLEAR';
  private lastPlayerX = 0;
  private lastPlayerZ = 0;

  public constructor(progressionManager?: ProgressionManager, storyState?: StoryState) {
    this.missionSystem = new MissionSystem();
    this.tracker = new MissionTracker();
    this.generator = new MissionGenerator(2, 50);
    this.progressionManager = progressionManager ?? new ProgressionManager();
    this.storyState = storyState ?? new StoryState();
  }

  public setDependencies(deps: {
    storyState?: StoryState;
    audioManager?: AudioManager;
    worldManager?: WorldManager;
    bridge?: MissionWorldBridge;
  }): void {
    if (deps.storyState) this.storyState = deps.storyState;
    if (deps.audioManager) this.audio = new MissionAudio(deps.audioManager);
    if (deps.worldManager) this.worldManager = deps.worldManager;
    if (deps.bridge) this.worldBridge = deps.bridge;
  }

  public async init(uiRoot?: HTMLElement): Promise<void> {
    if (this.initialized) return;

    await this.progressionManager.init();
    this.tracker.load();
    this.missionSystem.load();
    this.generator.init();

    registerCoreMissionCatalog(this.missionSystem);
    for (let ep = 1; ep <= 10; ep++) this.ensureEpisodeLoaded(ep);

    this.rebuildMissionLists();
    this.chains = createMissionChains(this.completedMissions);
    this.wireEvents();

    this.ui = new MissionUI(uiRoot ?? document.body, {
      getMissionsByType: (type) => this.missionSystem.getMissionsByType(type),
      getAllMissions: () => this.missionSystem.getAllMissions(),
      worldManager: this.worldManager,
      detailCallbacks: {
        onStart: (id) => this.startMission(id),
        onTrack: (id) => {
          this.ui?.hud.focusMission(id, this.activeMissions);
          this.ui?.listUI.hide();
        },
        onAbandon: (id) => this.abandonMission(id),
        onShowOnMap: () => undefined,
        resolveMissionTitle: (id) => this.missionSystem.getMission(id)?.title ?? id,
      },
      logDataSource: {
        getHistory: () => this.tracker.getHistory(),
        getAchievements: () => this.progressionManager.achievementSystem.getAchievements(),
        getStats: () => this.progressionManager.getStats(),
        getFormattedStat: (k) => this.progressionManager.statTracker.getFormattedStat(k),
        getCompletionBreakdown: () => this.progressionManager.completionTracker.getBreakdown(),
      },
    });

    const totalCount = this.missionSystem.getMissionCount();
    this.tracker.setTotalRegisteredMissions(totalCount);
    this.progressionManager.completionTracker.setMissionCounts(this.completedMissions.size, totalCount);
    this.initialized = true;
  }

  public ensureEpisodeLoaded(episode: number): void {
    if (this.loadedEpisodes.has(episode)) return;
    this.loadedEpisodes.add(episode);
    registerEpisodeCatalog(this.missionSystem, episode);
  }

  private wireEvents(): void {
    this.missionSystem.onMissionEvent('OBJECTIVE_COMPLETED', (ev) => {
      this.audio?.playObjectiveComplete();
      const desc = ev.getData().objectiveDescription;
      if (desc) this.ui?.showNotice('✓', 'هدف تکمیل شد', desc, ev.getData().missionTitle ?? '');
    });

    this.missionSystem.onMissionEvent('BONUS_OBJECTIVE', (ev) => {
      this.audio?.playObjectiveComplete();
      this.progressionManager.addXP(25, 'هدف اختیاری');
      this.ui?.showNotice('★', 'هدف اختیاری تکمیل شد', ev.getData().objectiveDescription ?? '', '+۲۵ XP');
    });

    this.progressionManager.onAchievementUnlocked((ach) => {
      this.audio?.playAchievementUnlocked();
      this.ui?.showAchievement(ach);
    });

    this.progressionManager.onLevelUp((level, rewards) => {
      this.audio?.playAchievementUnlocked();
      const extra = rewards.length > 0 ? rewards.map((r) => r.description).join('، ') : 'توانمندی شما افزایش یافت';
      this.ui?.showNotice('⭐', `ارتقای سطح به ${toPersianDigits(level)}!`, 'تبریک علم‌دار', extra);
    });

    this.generator.onMissionGenerated((dynMission) => {
      this.missionSystem.registerMission(dynMission);
      this.startMission(dynMission.id);
      this.audio?.playNewMission();
      this.ui?.showNotice('⚡', 'مأموریت پویا فعال شد!', dynMission.title, dynMission.description);
    });
  }

  public ensureInitialMissionStarted(): void {
    if (this.activeMissions.some((m) => m.type === 'MAIN')) return;
    const starter = this.missionSystem.getMission('ep1_main_1');
    if (starter && !starter.state.isCompleted()) {
      this.startMission('ep1_main_1');
    } else {
      const nextMain = this.availableMissions.find((m) => m.type === 'MAIN');
      if (nextMain) this.startMission(nextMain.id);
    }
  }

  /** به‌روزرسانی فریم (زیر ۱ میلی‌ثانیه: فقط مأموریت‌های فعال و ارزیابی دوره‌ای) */
  public update(dt: number, frame?: MissionWorldFrame): void {
    if (!this.initialized || dt <= 0) return;
    this.progressionManager.update(dt);
    this.saveTimer += dt;
    if (this.saveTimer >= 5) {
      this.saveTimer = 0;
      this.missionSystem.save();
    }

    if (frame) {
      this.lastPlayerX = frame.playerPosition.x;
      this.lastPlayerZ = frame.playerPosition.z;
      this.updateWorldFrame(frame);
    }

    const evalCtx = this.buildEvalContext(frame);

    for (let i = this.activeMissions.length - 1; i >= 0; i--) {
      const mission = this.activeMissions[i];
      const status = mission.update(dt, evalCtx);
      if (status === 'time_warning') {
        this.audio?.playTimeWarning();
        this.missionSystem.triggerMissionEvent(
          new MissionEvent('TIME_WARNING', { missionId: mission.id, missionTitle: mission.title, remainingSeconds: 30 })
        );
      } else if (status === 'failed') {
        this.failMission(mission.id, mission.state.getFailReason() || 'زمان به پایان رسید');
      } else if (mission.isComplete()) {
        this.completeMission(mission.id);
      }
    }

    this.evalTimer += dt;
    if (this.evalTimer >= 0.5) {
      this.evalTimer = 0;
      this.generator.update(0.5, evalCtx);
      if (frame) {
        for (const hidden of findTriggeredHiddenMissions(this.missionSystem, frame)) {
          hidden.state.transitionTo('AVAILABLE');
          this.startMission(hidden.id);
          this.ui?.showNotice('👁️', 'مأموریت مخفی کشف شد!', hidden.title, hidden.description);
        }
      }
      this.progressionManager.evaluateProgress(this.buildProgressionContext(evalCtx));
    }

    this.ui?.update(dt, this.activeMissions, this.progressionManager.getSnapshot(), this.lastPlayerX, this.lastPlayerZ);
  }

  private updateWorldFrame(frame: MissionWorldFrame): void {
    if (frame.playerMovingDistance > 0.001) {
      this.progressionManager.statTracker.incrementStat('distanceWalked', frame.playerMovingDistance);
    }
    this.progressionManager.statTracker.setMaxStat('crowdGathered', frame.crowdCount);

    if (frame.weatherType !== this.lastWeather) {
      this.onWeatherChanged(frame.weatherType);
      this.lastWeather = frame.weatherType;
    }

    const comp = this.progressionManager.completionTracker;
    for (const mission of this.activeMissions) {
      for (const obj of mission.objectives) {
        if (obj.isComplete()) continue;
        const masterVal = resolveMasterCollectionProgress(obj.targetEntity, comp);
        if (masterVal !== null) {
          this.trackObjective(mission.id, obj.id, masterVal);
          continue;
        }
        const handler = this.missionSystem.getObjectiveHandler(obj.type);
        const nextVal = handler ? handler(obj, frame) : null;
        if (nextVal !== null && nextVal !== obj.currentValue) this.trackObjective(mission.id, obj.id, nextVal);
      }
    }

    this.landmarkTimer += frame.dt;
    if (this.landmarkTimer >= 0.4) {
      this.landmarkTimer = 0;
      for (const lm of detectNewlyDiscoveredLandmarks(frame, comp)) {
        this.ui?.showNotice('🧭', 'مکان جدید کشف شد', lm.name, lm.description);
        const expMission = this.missionSystem.getMission(`exp_${lm.id}`);
        if (expMission && !expMission.state.isCompleted()) this.completeMission(expMission.id);
      }
    }
  }

  public startMission(missionId: string): boolean {
    const mission = this.missionSystem.getMission(missionId);
    if (!mission || !mission.canStart(this.storyState, this.completedMissions)) return false;

    this.missionSystem.activateMission(mission);
    if (!this.activeMissions.some((m) => m.id === mission.id)) this.activeMissions.push(mission);
    this.availableMissions = this.availableMissions.filter((m) => m.id !== mission.id);
    for (const obj of mission.objectives) this.tracker.trackObjective(mission.id, obj.id, obj.targetValue, obj.currentValue);

    this.ui?.hud.focusMission(mission.id, this.activeMissions);
    this.audio?.playMissionStart();
    this.worldBridge.onMissionStartedCutscene?.(mission.id);
    this.missionSystem.save();
    return true;
  }

  public completeMission(missionId: string): void {
    const mission = this.missionSystem.getMission(missionId);
    if (!mission || mission.state.isCompleted()) return;
    // Exploration missions can be completed by discovering a landmark without
    // being manually started. Enter ACTIVE first so the completion is persisted.
    if (!mission.state.isActive() && !mission.state.transitionTo('ACTIVE')) return;
    mission.complete();
    this.activeMissions = this.activeMissions.filter((m) => m.id !== missionId);
    this.completedMissions.add(missionId);
    this.failedMissions.delete(missionId);
    this.storyState.setFlag(`mission_done_${missionId}`, true);

    if (mission.id.startsWith('col_flag_')) this.progressionManager.completionTracker.collectFlag(mission.id);
    if (mission.id.startsWith('col_photo_')) this.progressionManager.completionTracker.takePhoto(mission.id);

    const mult = MISSION_CONFIG.PROGRESSION.XP_MULTIPLIERS[mission.type];
    let earnedXP = 0;
    for (const rw of mission.rewards) {
      if (rw.type === 'xp') {
        const finalXP = Math.round(rw.amount * mult);
        earnedXP += finalXP;
        this.progressionManager.addXP(finalXP, `مأموریت: ${mission.title}`);
      } else {
        rw.apply(this.storyState, this.worldBridge);
        if (rw.type === 'unlock' && rw.itemId) this.progressionManager.unlockSystem.unlock(rw.itemId);
      }
    }

    this.progressionManager.statTracker.incrementStat('missionsCompleted', 1);
    this.tracker.recordMissionOutcome({
      missionId: mission.id, title: mission.title, type: mission.type, status: 'COMPLETED', timestamp: Date.now(), xpEarned: earnedXP,
    });
    this.progressionManager.completionTracker.setMissionCounts(this.completedMissions.size, this.missionSystem.getMissionCount());

    this.unlockFollowUpMissions(mission);
    this.syncChainsAfterCompletion();
    // پشتیبانی از کال‌بک async روایت (بارگذاری اپیزود بعدی ممکن است Promise باشد)
    try {
      const narrativeResult = this.worldBridge.onMissionCompletedNarrative?.(mission.id, mission.episode);
      if (narrativeResult instanceof Promise) {
        void narrativeResult.catch(() => undefined);
      }
    } catch {
      // ignore narrative errors
    }
    this.worldBridge.onMissionCompletedCutscene?.(mission.id, mission.episode);
    this.missionSystem.triggerMissionEvent(new MissionEvent('MISSION_COMPLETED', {
      missionId: mission.id, missionTitle: mission.title, missionType: mission.type, rewards: mission.rewards.map((r) => r.toConfig()),
    }));

    this.audio?.playMissionComplete();
    if (mission.type !== 'COLLECTION' || mission.id.startsWith('col_master_')) {
      this.ui?.showRewardPopup(mission.title, mission.rewards);
    }

    const nextMainId = mission.unlocks.find((id) => this.missionSystem.getMission(id)?.type === 'MAIN');
    if (nextMainId && !this.activeMissions.some((m) => m.type === 'MAIN')) this.startMission(nextMainId);
    this.missionSystem.save();
  }

  public failMission(missionId: string, reason = 'شرایط شکست رخ داد'): void {
    const mission = this.missionSystem.getMission(missionId);
    if (!mission || !mission.canFail) return;

    mission.fail(reason);
    this.activeMissions = this.activeMissions.filter((m) => m.id !== missionId);
    this.failedMissions.add(missionId);
    this.progressionManager.statTracker.incrementStat('missionsFailed', 1);
    this.tracker.recordMissionOutcome({
      missionId: mission.id, title: mission.title, type: mission.type, status: 'FAILED', timestamp: Date.now(), xpEarned: 0, note: reason,
    });
    this.audio?.playMissionFailed();
    this.ui?.showNotice('✕', 'مأموریت ناموفق بود', mission.title, reason);
    this.missionSystem.triggerMissionEvent(new MissionEvent('MISSION_FAILED', { missionId: mission.id, missionTitle: mission.title, reason }));
    this.missionSystem.save();
  }

  public abandonMission(missionId: string): void {
    const mission = this.missionSystem.getMission(missionId);
    if (!mission || mission.type !== 'SIDE') return;
    if (mission instanceof SideMission) { if (!mission.abandon()) return; }
    else mission.state.transitionTo('ABANDONED');

    this.activeMissions = this.activeMissions.filter((m) => m.id !== missionId);
    this.tracker.recordMissionOutcome({
      missionId: mission.id, title: mission.title, type: mission.type, status: 'ABANDONED', timestamp: Date.now(), xpEarned: 0,
    });
    this.rebuildMissionLists();
    this.missionSystem.save();
  }

  private unlockFollowUpMissions(completed: Mission): void {
    for (const unlockId of completed.unlocks) {
      const next = this.missionSystem.getMission(unlockId);
      if (next && next.state.isLocked() && next.canStart(this.storyState, this.completedMissions)) {
        next.state.transitionTo('AVAILABLE');
        this.missionSystem.triggerMissionEvent(new MissionEvent('NEW_MISSION_AVAILABLE', { missionId: next.id, missionTitle: next.title }));
      }
    }
    this.rebuildMissionLists();
  }

  private syncChainsAfterCompletion(): void {
    this.chains.forEach((chain) => {
      if (chain.syncWithCompleted(this.completedMissions)) {
        for (const rw of chain.getChainRewards()) {
          if (rw.type === 'xp') this.progressionManager.addXP(rw.amount, `زنجیره: ${chain.name}`);
          else rw.apply(this.storyState, this.worldBridge);
        }
        this.missionSystem.triggerMissionEvent(new MissionEvent('MISSION_CHAIN_COMPLETED', { chainId: chain.id }));
        this.ui?.showNotice('🏅', 'زنجیره مأموریت تکمیل شد!', chain.name, 'جوایز ویژه زنجیره دریافت شد');
      }
    });
  }

  private rebuildMissionLists(): void {
    this.activeMissions = [];
    this.availableMissions = [];
    this.completedMissions.clear();
    const missions = this.missionSystem.getAllMissions();
    // Collect completions first: prerequisites may be registered later.
    for (const m of missions) if (m.state.isCompleted()) this.completedMissions.add(m.id);
    for (const m of missions) {
      if (m.state.isCompleted()) continue;
      else if (m.state.isActive()) this.activeMissions.push(m);
      else if (m.state.isAvailable()) this.availableMissions.push(m);
      else if (m.state.isLocked() && !m.isHidden && m.canStart(this.storyState, this.completedMissions)) {
        m.state.transitionTo('AVAILABLE');
        this.availableMissions.push(m);
      }
    }
  }

  public trackObjective(missionId: string, objectiveId: string, progress: number): void {
    const mission = this.missionSystem.getMission(missionId);
    if (!mission || !mission.state.isActive()) return;
    this.missionSystem.updateObjectiveProgress(mission, objectiveId, progress);
    this.tracker.updateProgress(objectiveId, progress);
    if (this.checkMissionCompletion(missionId)) this.completeMission(missionId);
  }

  public checkMissionCompletion(missionId: string): boolean {
    return this.missionSystem.getMission(missionId)?.isComplete() ?? false;
  }

  public onDialogueCompleted(treeId: string, speakerIds: readonly CharacterId[], npc: Character | null = null): void {
    this.progressionManager.statTracker.incrementStat('dialoguesCompleted', 1);
    this.progressionManager.completionTracker.collectStory(treeId);
    for (const sp of speakerIds) this.progressionManager.completionTracker.meetNpc(sp);
    // Story narration is not a conversation with an NPC. A character mentioned
    // in a dialogue also must not satisfy an objective at a different location.
    if (!npc) return;
    const npcId = npc.isAnchoredStoryNpc && npc.anchorDialogueTree !== 'npc_street_citizen'
      ? npc.type.toUpperCase() : null;
    for (const mission of [...this.activeMissions]) {
      for (const obj of mission.objectives) {
        if (obj.isComplete() || obj.type !== 'TALK_TO') continue;
        if (obj.location && Math.hypot(npc.position.x - obj.location.x, npc.position.z - obj.location.z) > obj.radius) continue;
        const matchAny = !obj.targetEntity || obj.targetEntity === 'ANY_NPC';
        if (matchAny || obj.targetEntity === npcId) this.trackObjective(mission.id, obj.id, obj.currentValue + 1);
      }
    }
  }

  public onChoiceMade(): void { this.progressionManager.statTracker.incrementStat('choicesMade', 1); }
  public onFlagPickedUp(): void { this.progressionManager.statTracker.incrementStat('flagsCarried', 1); }
  public onChantStarted(): void { this.progressionManager.statTracker.incrementStat('chantsStarted', 1); }

  public onWeatherChanged(weather: WeatherType): void {
    if (weather === 'RAIN_LIGHT' || weather === 'RAIN_HEAVY') {
      this.progressionManager.statTracker.incrementStat('rainCount', 1);
      if (this.storyState.currentEpisode === 1) {
        const rainMission = this.missionSystem.getMission('ep1_dyn_1');
        if (rainMission && rainMission.state.isAvailable()) this.startMission(rainMission.id);
      }
    } else if (weather === 'STORM') {
      this.progressionManager.statTracker.incrementStat('stormCount', 1);
      this.progressionManager.statTracker.incrementStat('lightningCount', 1);
      this.generator.triggerByType('storm', this.storyState.currentEpisode);
    }
  }

  public getActiveMarkers(): ActiveMapMarker[] {
    const markers: ActiveMapMarker[] = [];
    for (const m of this.activeMissions) {
      const pos = m.getPrimaryMarkerPosition();
      if (pos) markers.push({ missionId: m.id, title: m.title, x: pos.x, z: pos.z, color: MISSION_CONFIG.TYPES[m.type].color });
    }
    return markers;
  }

  private buildEvalContext(frame?: MissionWorldFrame): MissionEvalContext {
    return {
      storyState: this.storyState,
      completedMissions: this.completedMissions,
      playerLevel: this.progressionManager.getLevel(),
      weatherType: frame?.weatherType ?? this.lastWeather,
      crowdSize: frame?.crowdCount ?? this.storyState.crowdSize,
      morale: frame?.morale ?? this.storyState.morale,
      timeOfDay: frame?.timeOfDay ?? this.storyState.timeOfDay,
    };
  }

  /** اطمینان از اینکه کال‌بک‌های داستانی async به درستی await می‌شوند */
  public async notifyMissionCompletedNarrative(missionId: string, episode: number): Promise<void> {
    const cb = this.worldBridge.onMissionCompletedNarrative;
    if (!cb) return;
    const result = cb(missionId, episode);
    if (result instanceof Promise) await result;
  }

  private buildProgressionContext(base: MissionEvalContext): ProgressionEvalContext {
    const comp = this.progressionManager.completionTracker;
    return {
      ...base,
      stats: this.progressionManager.statTracker.getAllStats(),
      playTimeSeconds: this.progressionManager.getPlayTime(),
      collectedFlags: comp.getFlagsCount(),
      collectedStories: comp.getStoriesCount(),
      discoveredLocations: comp.getLocationsCount(),
      metNpcs: comp.getNpcsCount(),
      takenPhotos: comp.getPhotosCount(),
    };
  }

  public getActiveMissions(): Mission[] { return [...this.activeMissions]; }
  public getAvailableMissions(): Mission[] { return [...this.availableMissions]; }
  public getCompletedMissions(): Mission[] {
    return Array.from(this.completedMissions)
      .map((id) => this.missionSystem.getMission(id))
      .filter((m): m is Mission => m !== null);
  }
  public getMissionById(id: string): Mission | null { return this.missionSystem.getMission(id); }

  public dispose(): void {
    this.ui?.dispose();
    this.ui = null;
    this.generator.dispose();
    this.chains.forEach((c) => c.dispose());
    this.chains.clear();
    this.missionSystem.dispose();
    this.progressionManager.dispose();
    this.initialized = false;
  }
}
