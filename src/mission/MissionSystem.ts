import type { Mission } from '@/mission/Mission';
import { MissionEvent, type MissionEventListener } from '@/mission/MissionEvent';
import type { MissionObjective } from '@/mission/MissionObjective';
import type {
  MissionEventType,
  MissionStateType,
  MissionType,
  MissionWorldFrame,
  ObjectiveType,
} from '@/mission/types';

const STORAGE_KEY = 'alamdar_mission_system_v1';

/** تابع ارزیابی پیشرفت یک هدف خاص بر اساس وضعیت فریم زنده جهان */
export type ObjectiveHandler = (
  objective: MissionObjective,
  frame: MissionWorldFrame
) => number | null;

interface SavedMissionRecord {
  id: string;
  state: MissionStateType;
  objectives: Array<{ id: string; value: number }>;
}

/**
 * هسته مرکزی ثبت، کش کردن، ارزیابی اهداف ۱۲گانه، مدیریت رویدادها و ذخیره‌سازی مأموریت‌ها
 */
export class MissionSystem {
  private readonly missions: Map<string, Mission> = new Map();
  private readonly objectiveHandlers: Map<ObjectiveType, ObjectiveHandler> = new Map();
  private readonly eventListeners: Map<MissionEventType, Set<MissionEventListener>> = new Map();

  // کش پرسرعت برای دسترسی زیر ۱ میلی‌ثانیه
  private cacheDirty = true;
  private readonly byTypeCache: Map<MissionType, Mission[]> = new Map();
  private readonly byEpisodeCache: Map<number, Mission[]> = new Map();
  private savedStates: Map<string, SavedMissionRecord> = new Map();

  public constructor() {
    this.registerDefaultObjectiveHandlers();
  }

  private registerDefaultObjectiveHandlers(): void {
    // ۱. رسیدن به مکان (شعاع پیش‌فرض ۵ متر)
    this.objectiveHandlers.set('REACH_LOCATION', (obj, frame) => {
      if (!obj.location) return null;
      const dx = frame.playerPosition.x - obj.location.x;
      const dz = frame.playerPosition.z - obj.location.z;
      const dist = Math.hypot(dx, dz);
      return dist <= obj.radius ? obj.targetValue : null;
    });

    // ۲. حمل پرچم (رساندن پرچم به مقصد یا نگه داشتن پرچم برای مدت مشخص در محدوده)
    this.objectiveHandlers.set('CARRY_FLAG', (obj, frame) => {
      if (!frame.isCarryingFlag) return null;
      if (obj.location) {
        const dx = frame.playerPosition.x - obj.location.x;
        const dz = frame.playerPosition.z - obj.location.z;
        const allowedRadius = obj.targetValue <= 1 ? obj.radius : Math.max(obj.radius, 22);
        if (Math.hypot(dx, dz) > allowedRadius) return null;
      }
      return obj.targetValue <= 1 ? obj.targetValue : obj.currentValue + frame.dt;
    });

    // ۳. جمع کردن جمعیت در اطراف بازیکن یا در سطح شهر
    this.objectiveHandlers.set('GATHER_CROWD', (obj, frame) => {
      const count = obj.targetValue <= 250 ? Math.max(frame.crowdNearPlayer, frame.crowdCount) : frame.crowdCount;
      return count > obj.currentValue ? count : null;
    });

    // ۴. صحبت با شخصیت (به‌روزرسانی رویدادمحور هنگام پایان دیالوگ)
    this.objectiveHandlers.set('TALK_TO', () => null);

    // ۵. بقا (گذر زمان در شرایط مشخص)
    this.objectiveHandlers.set('SURVIVE', (obj, frame) => {
      if (obj.location && Math.hypot(frame.playerPosition.x - obj.location.x, frame.playerPosition.z - obj.location.z) > obj.radius) return null;
      if (obj.targetEntity === 'rain' && frame.rainIntensity < 0.15) return null;
      if (obj.targetEntity === 'storm' && !frame.isStorming) return null;
      if (obj.targetEntity === 'chant' && !frame.isChanting) return null;
      if (obj.targetEntity === 'midnight_silence') {
        const isNearMidnight = frame.timeOfDay >= 23.0 || frame.timeOfDay <= 1.5;
        if (!isNearMidnight || frame.playerMovingDistance > 0.05) return null;
      }
      return obj.currentValue + frame.dt;
    });

    // ۶. محافظت از پرچم یا شخصیت
    this.objectiveHandlers.set('PROTECT', (obj, frame) => {
      if (obj.targetEntity === 'flag' && !frame.isCarryingFlag) return null;
      if (obj.location) {
        const dist = Math.hypot(
          frame.playerPosition.x - obj.location.x,
          frame.playerPosition.z - obj.location.z
        );
        if (dist > Math.max(obj.radius, 18)) return null;
      }
      return obj.currentValue + frame.dt;
    });

    // ۷. جمع‌آوری آیتم (یا نزدیک شدن به نقطه آیتم برای برداشتن خودکار)
    this.objectiveHandlers.set('COLLECT', (obj, frame) => {
      if (obj.targetEntity === 'flag_pickup') {
        return frame.isCarryingFlag ? obj.targetValue : null;
      }
      if (obj.location) {
        const dist = Math.hypot(
          frame.playerPosition.x - obj.location.x,
          frame.playerPosition.z - obj.location.z
        );
        if (dist <= Math.max(obj.radius, 4.5)) {
          return obj.targetValue;
        }
      }
      return null;
    });

    // ۸. شعار دادن جمعی
    this.objectiveHandlers.set('CHANT', (obj, frame) => {
      if (!frame.isChanting) return null;
      if (obj.location && Math.hypot(frame.playerPosition.x - obj.location.x, frame.playerPosition.z - obj.location.z) > Math.max(obj.radius, 18)) return null;
      if (obj.targetValue <= 1) return 1;
      return obj.currentValue + frame.dt;
    });

    // ۹. اکتشاف نقاط شهر
    this.objectiveHandlers.set('EXPLORE', (obj, frame) => {
      if (!obj.location) return null;
      const dist = Math.hypot(
        frame.playerPosition.x - obj.location.x,
        frame.playerPosition.z - obj.location.z
      );
      return dist <= Math.max(obj.radius, 8) ? obj.targetValue : null;
    });

    // ۱۰. اسکورت به مقصد
    this.objectiveHandlers.set('ESCORT', (obj, frame) => {
      if (!obj.location) return null;
      const dist = Math.hypot(
        frame.playerPosition.x - obj.location.x,
        frame.playerPosition.z - obj.location.z
      );
      return dist <= Math.max(obj.radius, 7) ? obj.targetValue : null;
    });

    // ۱۱. دفاع از یک منطقه
    this.objectiveHandlers.set('DEFEND', (obj, frame) => {
      if (obj.location) {
        const dist = Math.hypot(
          frame.playerPosition.x - obj.location.x,
          frame.playerPosition.z - obj.location.z
        );
        if (dist > Math.max(obj.radius, 20)) return null;
      }
      return obj.currentValue + frame.dt;
    });

    // ۱۲. رساندن آیتم یا پیام به مقصد/شخصیت
    this.objectiveHandlers.set('DELIVER', (obj, frame) => {
      if (!obj.location) return null;
      const dist = Math.hypot(
        frame.playerPosition.x - obj.location.x,
        frame.playerPosition.z - obj.location.z
      );
      return dist <= Math.max(obj.radius, 6) ? obj.targetValue : null;
    });
  }

  public registerObjectiveHandler(type: ObjectiveType, handler: ObjectiveHandler): void {
    this.objectiveHandlers.set(type, handler);
  }

  public getObjectiveHandler(type: ObjectiveType): ObjectiveHandler | undefined {
    return this.objectiveHandlers.get(type);
  }

  public registerMission(mission: Mission): void {
    this.missions.set(mission.id, mission);
    const saved = this.savedStates.get(mission.id);
    if (saved) {
      mission.state.forceSet(saved.state);
      for (const objState of saved.objectives) {
        const targetObj = mission.objectives.find((o) => o.id === objState.id);
        if (targetObj) {
          targetObj.update(objState.value);
        }
      }
      mission.recomputeProgress();
    }
    this.cacheDirty = true;
  }

  public unregisterMission(missionId: string): void {
    const mission = this.missions.get(missionId);
    if (mission) {
      mission.dispose();
      this.missions.delete(missionId);
      this.cacheDirty = true;
    }
  }

  public getMission(id: string): Mission | null {
    return this.missions.get(id) ?? null;
  }

  public getAllMissions(): Mission[] {
    return Array.from(this.missions.values());
  }

  public getMissionCount(): number {
    return this.missions.size;
  }

  private rebuildCaches(): void {
    if (!this.cacheDirty) return;
    this.byTypeCache.clear();
    this.byEpisodeCache.clear();
    this.missions.forEach((m) => {
      const tList = this.byTypeCache.get(m.type) ?? [];
      tList.push(m);
      this.byTypeCache.set(m.type, tList);

      const eList = this.byEpisodeCache.get(m.episode) ?? [];
      eList.push(m);
      this.byEpisodeCache.set(m.episode, eList);
    });
    this.cacheDirty = false;
  }

  public getMissionsByType(type: MissionType): Mission[] {
    this.rebuildCaches();
    return [...(this.byTypeCache.get(type) ?? [])];
  }

  public getMissionsByEpisode(episode: number): Mission[] {
    this.rebuildCaches();
    return [...(this.byEpisodeCache.get(episode) ?? [])];
  }

  public activateMission(mission: Mission): void {
    mission.start();
    this.triggerMissionEvent(
      new MissionEvent('MISSION_STARTED', {
        missionId: mission.id,
        missionTitle: mission.title,
        missionType: mission.type,
      })
    );
  }

  public deactivateMission(mission: Mission): void {
    if (mission.state.isActive()) {
      mission.state.transitionTo('AVAILABLE');
    }
  }

  /** به‌روزرسانی پیشرفت هدف و ارسال رویدادهای متناظر */
  public updateObjectiveProgress(mission: Mission, objectiveId: string, value: number): boolean {
    const obj = mission.objectives.find((o) => o.id === objectiveId);
    if (!obj || obj.isComplete()) return false;

    const wasComplete = obj.isComplete();
    const changed = obj.update(value);
    if (!changed) return false;

    mission.recomputeProgress();

    if (!wasComplete && obj.isComplete()) {
      this.triggerMissionEvent(
        new MissionEvent(obj.isOptional ? 'BONUS_OBJECTIVE' : 'OBJECTIVE_COMPLETED', {
          missionId: mission.id,
          missionTitle: mission.title,
          objectiveId: obj.id,
          objectiveDescription: obj.description,
          progress: obj.currentValue,
          targetValue: obj.targetValue,
        })
      );
      return true;
    }

    this.triggerMissionEvent(
      new MissionEvent('OBJECTIVE_UPDATED', {
        missionId: mission.id,
        objectiveId: obj.id,
        progress: obj.currentValue,
        targetValue: obj.targetValue,
      })
    );
    return false;
  }

  public checkObjectiveCompletion(objective: MissionObjective): boolean {
    return objective.isComplete();
  }

  public triggerMissionEvent(event: MissionEvent): void {
    const listeners = this.eventListeners.get(event.type);
    if (listeners) {
      listeners.forEach((cb) => cb(event));
    }
    event.trigger();
  }

  public onMissionEvent(type: MissionEventType, callback: MissionEventListener): void {
    let set = this.eventListeners.get(type);
    if (!set) {
      set = new Set();
      this.eventListeners.set(type, set);
    }
    set.add(callback);
  }

  public offMissionEvent(type: MissionEventType, callback: MissionEventListener): void {
    this.eventListeners.get(type)?.delete(callback);
  }

  public save(): void {
    try {
      const records: SavedMissionRecord[] = [];
      this.missions.forEach((m) => {
        if (m.type === 'DYNAMIC' && m.state.isFailed()) return;
        const st = m.state.getValue();
        if (st !== 'LOCKED' || m.progress > 0) {
          records.push({
            id: m.id,
            state: st,
            objectives: m.objectives.map((o) => ({ id: o.id, value: Math.round(o.currentValue * 100) / 100 })),
          });
        }
      });
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch {
      // نادیده گرفته می‌شود
    }
  }

  public load(): void {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return;
      this.savedStates.clear();
      for (const rec of parsed) {
        if (typeof rec === 'object' && rec !== null && typeof (rec as SavedMissionRecord).id === 'string') {
          const typed = rec as SavedMissionRecord;
          this.savedStates.set(typed.id, typed);
          const existing = this.missions.get(typed.id);
          if (existing) {
            existing.state.forceSet(typed.state);
            for (const o of typed.objectives ?? []) {
              existing.objectives.find((obj) => obj.id === o.id)?.update(o.value);
            }
            existing.recomputeProgress();
          }
        }
      }
    } catch {
      // نادیده گرفته می‌شود
    }
  }

  public dispose(): void {
    this.save();
    this.missions.forEach((m) => m.dispose());
    this.missions.clear();
    this.eventListeners.clear();
    this.byTypeCache.clear();
    this.byEpisodeCache.clear();
  }
}
