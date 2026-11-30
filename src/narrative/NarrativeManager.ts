import DIALOGUE_CONFIG from '@/config/dialogueConfig';
import type { DialogueWorldBridge } from '@/dialogue/types';
import type { ActManager } from './ActManager';
import type { ChoiceTracker } from './ChoiceTracker';
import type { ConsequenceSystem } from './ConsequenceSystem';
import type { EndingSystem } from './EndingSystem';
import type { EpisodeManager } from './EpisodeManager';
import type { MemorySystem } from './MemorySystem';
import { NarrativeEngine } from './NarrativeEngine';
import type { RelationshipSystem } from './RelationshipSystem';
import type { StoryGraph } from './StoryGraph';
import type { StoryState } from './StoryState';
import type { ChoicePattern, EpisodeData } from './types';

const STORY_STORAGE_KEY = 'alamdar_story_state_v1';

/**
 * مدیر جامع روایت اپیزودیک بازی «علم‌دار: ۲۰۰ شب حماسه»
 * بارگذاری تدریجی اپیزودها، ذخیره خودکار، مدیریت حافظه، روابط، انتخاب‌ها، پیامدها و پایان‌بندی‌ها
 */
export class NarrativeManager {
  public readonly engine: NarrativeEngine;
  public readonly storyState: StoryState;
  public readonly storyGraph: StoryGraph;
  public readonly actManager: ActManager;
  public readonly episodeManager: EpisodeManager;
  public readonly memorySystem: MemorySystem;
  public readonly relationshipSystem: RelationshipSystem;
  public readonly choiceTracker: ChoiceTracker;
  public readonly consequenceSystem: ConsequenceSystem;
  public readonly endingSystem: EndingSystem;

  private initialized = false;
  private onEpisodeStartCallback: ((episode: EpisodeData) => Promise<void> | void) | null = null;
  private onEpisodeCompleteCallback: ((episodeNumber: number) => void) | null = null;
  private onMajorEventCallback: ((eventName: string) => void) | null = null;
  private worldBridge?: DialogueWorldBridge;

  public constructor() {
    this.engine = new NarrativeEngine();
    this.storyState = this.engine.storyState;
    this.storyGraph = this.engine.storyGraph;
    this.actManager = this.engine.actManager;
    this.episodeManager = this.engine.episodeManager;
    this.memorySystem = this.engine.memorySystem;
    this.relationshipSystem = this.engine.relationshipSystem;
    this.choiceTracker = this.engine.choiceTracker;
    this.consequenceSystem = this.engine.consequenceSystem;
    this.endingSystem = this.engine.endingSystem;
  }

  public setWorldBridge(bridge: DialogueWorldBridge): void {
    this.worldBridge = bridge;
  }

  public setOnEpisodeStart(cb: (episode: EpisodeData) => Promise<void> | void): void {
    this.onEpisodeStartCallback = cb;
  }

  public setOnEpisodeComplete(cb: (episodeNumber: number) => void): void {
    this.onEpisodeCompleteCallback = cb;
  }

  public setOnMajorEvent(cb: (eventName: string) => void): void {
    this.onMajorEventCallback = cb;
  }

  public emitMajorEvent(eventName: string): void {
    this.onMajorEventCallback?.(eventName);
  }

  /** بارگذاری گراف داستان، ثبت بارگذارهای تدریجی اپیزودهای ۱ تا ۱۰ و بازیابی ذخیره قبلی */
  public async init(): Promise<void> {
    if (this.initialized) return;

    this.engine.buildStoryGraph();
    this.registerEpisodeLoaders();
    this.load();

    // بارگذاری فوری اپیزود اول برای آغاز بی‌درنگ بازی
    await this.episodeManager.loadEpisode(this.storyState.currentEpisode);
    this.episodeManager.setCurrentEpisode(this.storyState.currentEpisode);
    this.actManager.setCurrentAct(this.storyState.currentAct);
    this.initialized = true;
  }

  /** ثبت بارگذاری تدریجی (Lazy Loading) تمام ۱۰ اپیزود برای مصرف حافظه بهینه */
  private registerEpisodeLoaders(): void {
    this.episodeManager.registerLazyLoader(1, async () => (await import('./content/Episode01')).EPISODE_01);
    this.episodeManager.registerLazyLoader(2, async () => (await import('./content/Episode02')).EPISODE_02);
    this.episodeManager.registerLazyLoader(3, async () => (await import('./content/Episode03')).EPISODE_03);
    this.episodeManager.registerLazyLoader(4, async () => (await import('./content/Episode04')).EPISODE_04);
    this.episodeManager.registerLazyLoader(5, async () => (await import('./content/Episode05')).EPISODE_05);
    this.episodeManager.registerLazyLoader(6, async () => (await import('./content/Episode06')).EPISODE_06);
    this.episodeManager.registerLazyLoader(7, async () => (await import('./content/Episode07')).EPISODE_07);
    this.episodeManager.registerLazyLoader(8, async () => (await import('./content/Episode08')).EPISODE_08);
    this.episodeManager.registerLazyLoader(9, async () => (await import('./content/Episode09')).EPISODE_09);
    this.episodeManager.registerLazyLoader(10, async () => (await import('./content/Episode10')).EPISODE_10);
  }

  /** شروع یک اپیزود: بارگذاری تدریجی محتوا، تنظیم پرده فعال و اجرای کارت عنوان */
  public async startEpisode(episodeNumber: number): Promise<EpisodeData | null> {
    const episode = await this.episodeManager.loadEpisode(episodeNumber);
    if (!episode) return null;

    this.storyState.currentEpisode = episode.number;
    this.storyState.currentAct = episode.act;
    this.episodeManager.setCurrentEpisode(episode.number);
    this.actManager.setCurrentAct(episode.act);

    this.memorySystem.addMemory({
      id: `mem_ep_start_${episode.number}`,
      timestamp: Date.now(),
      episode: episode.number,
      type: 'event',
      description: `آغاز اپیزود ${episode.number}: «${episode.title}» — ${episode.summary}`,
      characters: ['SARA'],
      importance: 4,
      tags: [`اپیزود${episode.number}`, episode.actTitle],
      isForgotten: false,
    });

    if (this.onEpisodeStartCallback) {
      await this.onEpisodeStartCallback(episode);
    }
    this.save();
    return episode;
  }

  public completeEpisode(episodeNumber: number): void {
    this.storyState.markEpisodeCompleted(episodeNumber);
    this.engine.syncSystems(this.worldBridge);
    this.onEpisodeCompleteCallback?.(episodeNumber);
    this.save();
  }

  /** اتصال تکمیل مأموریت‌های اصلی به پیشرفت اپیزودها، تغییر خودکار محیط مرحله و ثبت خاطره داستانی */
  public async onMissionCompleted(missionId: string, episode: number): Promise<void> {
    this.storyState.completeQuest(missionId);
    if (missionId === 'hidden_201_nights') {
      this.storyState.setFlag('راز_شب_دویست_و_یکم', true);
      this.storyState.addEndingPoints('ending_secret', 100);
      this.engine.syncSystems(this.worldBridge);
    }
    if (missionId === `ep${episode}_main_3`) {
      this.completeEpisode(episode);
      if (episode < DIALOGUE_CONFIG.NARRATIVE.TOTAL_EPISODES && this.storyState.currentEpisode <= episode) {
        // منتظر بارگذاری کامل اپیزود بعدی قبل از ادامه، تا مأموریت‌های اپیزود جدید بلافاصله در دسترس باشند
        await this.startEpisode(episode + 1);
        return;
      }
    }
    this.save();
  }

  public getCurrentEpisode(): number {
    return this.storyState.currentEpisode;
  }

  public getCurrentAct(): number {
    return this.storyState.currentAct;
  }

  public getProgress(): number {
    const completed = this.storyState.completedEpisodes.size;
    return Math.min(1, completed / DIALOGUE_CONFIG.NARRATIVE.TOTAL_EPISODES);
  }

  public makeChoice(
    nodeId: string,
    choiceId: string,
    context = 'انتخاب داستانی',
    patternTag?: ChoicePattern['id']
  ): void {
    this.storyState.recordChoice(nodeId, choiceId);
    this.choiceTracker.recordChoice(nodeId, choiceId, context, this.storyState.currentEpisode, patternTag);
    this.memorySystem.addMemory({
      id: `mem_choice_${nodeId}_${choiceId}`,
      timestamp: Date.now(),
      episode: this.storyState.currentEpisode,
      type: 'choice',
      description: `انتخاب انجام‌شده: ${context}`,
      characters: ['SARA'],
      importance: 3,
      tags: ['انتخاب', `اپیزود${this.storyState.currentEpisode}`],
      isForgotten: false,
    });
    this.engine.syncSystems(this.worldBridge);
    this.save();
  }

  public update(dt: number): void {
    this.storyState.playTime += dt;
  }

  public syncWorldMetrics(): void {
    this.engine.syncSystems(this.worldBridge);
  }

  public getStoryState(): StoryState {
    return this.storyState;
  }

  public save(): void {
    try {
      window.localStorage.setItem(STORY_STORAGE_KEY, this.storyState.save());
      this.memorySystem.save();
      this.relationshipSystem.save();
      this.choiceTracker.save();
      this.consequenceSystem.save();
      this.endingSystem.save();
    } catch {
      // بدون خطا در محیط‌های بدون localStorage
    }
  }

  public load(): void {
    try {
      const raw = window.localStorage.getItem(STORY_STORAGE_KEY);
      if (raw) {
        this.storyState.load(raw);
      }
      this.memorySystem.load();
      this.relationshipSystem.load();
      this.choiceTracker.load();
      this.consequenceSystem.load();
      this.endingSystem.load();
    } catch {
      // حفظ حالت پیش‌فرض
    }
  }

  public dispose(): void {
    this.save();
    this.initialized = false;
  }
}
