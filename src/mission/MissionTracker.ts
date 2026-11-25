import type { MissionHistoryEntry } from '@/mission/types';

const STORAGE_KEY = 'alamdar_mission_tracker_v1';

/** وضعیت ردیابی یک هدف خاص */
export class ObjectiveProgress {
  public readonly objectiveId: string;
  public readonly missionId: string;
  public currentValue: number;
  public targetValue: number;
  public isComplete: boolean;
  public lastUpdateTime: number;

  public constructor(missionId: string, objectiveId: string, targetValue = 1, currentValue = 0) {
    this.missionId = missionId;
    this.objectiveId = objectiveId;
    this.targetValue = Math.max(1, targetValue);
    this.currentValue = Math.max(0, currentValue);
    this.isComplete = this.currentValue >= this.targetValue;
    this.lastUpdateTime = Date.now();
  }

  public getRatio(): number {
    return Math.min(1, Math.max(0, this.currentValue / this.targetValue));
  }
}

interface SavedTrackerData {
  completedObjectives: string[];
  totalObjectivesCompleted: number;
  totalMissionsCompleted: number;
  history: MissionHistoryEntry[];
}

/**
 * ردیاب دقیق پیشرفت تمام اهداف و تاریخچه کامل مأموریت‌های بازی
 */
export class MissionTracker {
  private readonly activeTracking: Map<string, ObjectiveProgress> = new Map();
  private readonly completedObjectives: Set<string> = new Set();
  private totalObjectivesCompleted = 0;
  private totalMissionsCompleted = 0;
  private totalRegisteredMissions = 1;
  private history: MissionHistoryEntry[] = [];

  public setTotalRegisteredMissions(count: number): void {
    this.totalRegisteredMissions = Math.max(1, count);
  }

  /** شروع ردیابی یک هدف */
  public trackObjective(missionId: string, objectiveId: string, targetValue = 1, initialValue = 0): void {
    const existing = this.activeTracking.get(objectiveId);
    if (existing) {
      existing.targetValue = Math.max(1, targetValue);
      existing.currentValue = initialValue;
      existing.isComplete = initialValue >= targetValue;
      existing.lastUpdateTime = Date.now();
      return;
    }
    this.activeTracking.set(objectiveId, new ObjectiveProgress(missionId, objectiveId, targetValue, initialValue));
  }

  /** حذف اهداف یک مأموریت از لیست ردیابی فعال */
  public untrackMission(missionId: string): void {
    this.activeTracking.forEach((entry, key) => {
      if (entry.missionId === missionId) {
        this.activeTracking.delete(key);
      }
    });
  }

  public updateProgress(objectiveId: string, value: number): void {
    const entry = this.activeTracking.get(objectiveId);
    if (!entry) return;
    entry.currentValue = Math.max(0, Math.min(entry.targetValue, value));
    entry.lastUpdateTime = Date.now();
    if (entry.currentValue >= entry.targetValue && !entry.isComplete) {
      this.completeObjective(objectiveId);
    }
  }

  public completeObjective(objectiveId: string): void {
    const entry = this.activeTracking.get(objectiveId);
    if (entry) {
      entry.currentValue = entry.targetValue;
      entry.isComplete = true;
      entry.lastUpdateTime = Date.now();
    }
    if (!this.completedObjectives.has(objectiveId)) {
      this.completedObjectives.add(objectiveId);
      this.totalObjectivesCompleted += 1;
    }
  }

  public recordMissionOutcome(entry: MissionHistoryEntry): void {
    this.history.unshift(entry);
    if (this.history.length > 250) {
      this.history.length = 250;
    }
    if (entry.status === 'COMPLETED') {
      this.totalMissionsCompleted += 1;
    }
    this.untrackMission(entry.missionId);
    this.save();
  }

  public getProgress(objectiveId: string): number {
    const entry = this.activeTracking.get(objectiveId);
    if (entry) return entry.getRatio();
    return this.completedObjectives.has(objectiveId) ? 1 : 0;
  }

  public isObjectiveComplete(objectiveId: string): boolean {
    if (this.completedObjectives.has(objectiveId)) return true;
    return this.activeTracking.get(objectiveId)?.isComplete ?? false;
  }

  public getTrackedObjectives(): ObjectiveProgress[] {
    return Array.from(this.activeTracking.values());
  }

  public getMissionProgress(missionId: string): number {
    let count = 0;
    let sum = 0;
    this.activeTracking.forEach((entry) => {
      if (entry.missionId === missionId) {
        count += 1;
        sum += entry.getRatio();
      }
    });
    if (count === 0) return 0;
    return Math.min(1, Math.max(0, sum / count));
  }

  public getTotalObjectivesCompleted(): number {
    return this.totalObjectivesCompleted;
  }

  public getTotalMissionsCompleted(): number {
    return this.totalMissionsCompleted;
  }

  /** درصد تکمیل کل مأموریت‌های بازی (۰ تا ۱۰۰) */
  public getTotalCompletion(): number {
    const ratio = Math.min(1, this.totalMissionsCompleted / this.totalRegisteredMissions);
    return Math.round(ratio * 1000) / 10;
  }

  public getHistory(): MissionHistoryEntry[] {
    return [...this.history];
  }

  public save(): void {
    try {
      const payload: SavedTrackerData = {
        completedObjectives: Array.from(this.completedObjectives),
        totalObjectivesCompleted: this.totalObjectivesCompleted,
        totalMissionsCompleted: this.totalMissionsCompleted,
        history: this.history.slice(0, 150),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // نادیده گرفته می‌شود
    }
  }

  public load(): void {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<SavedTrackerData>;
      parsed.completedObjectives?.forEach((id) => this.completedObjectives.add(id));
      if (typeof parsed.totalObjectivesCompleted === 'number') {
        this.totalObjectivesCompleted = parsed.totalObjectivesCompleted;
      }
      if (typeof parsed.totalMissionsCompleted === 'number') {
        this.totalMissionsCompleted = parsed.totalMissionsCompleted;
      }
      if (Array.isArray(parsed.history)) {
        this.history = parsed.history.filter(
          (item): item is MissionHistoryEntry =>
            typeof item === 'object' &&
            item !== null &&
            typeof item.missionId === 'string' &&
            typeof item.title === 'string'
        );
      }
    } catch {
      // نادیده گرفته می‌شود
    }
  }
}
