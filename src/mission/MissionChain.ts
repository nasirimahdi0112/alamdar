import { MissionReward } from '@/mission/MissionReward';
import type { ChainConfig } from '@/mission/types';

/**
 * مدیریت زنجیره‌های پیوسته مأموریت (پرچم، جمعیت، شخصیت‌ها و اپیزودها)
 */
export class MissionChain {
  public readonly id: string;
  public readonly name: string;
  public readonly missions: readonly string[];
  public readonly rewards: MissionReward[];

  private currentMissionIndex = 0;
  private completed = false;
  private started = false;

  public constructor(config: ChainConfig) {
    this.id = config.id;
    this.name = config.name;
    this.missions = [...config.missions];
    this.rewards = config.rewards.map((rw) => new MissionReward(rw));
  }

  public start(): void {
    if (this.missions.length === 0) {
      this.completed = true;
      return;
    }
    this.started = true;
    this.currentMissionIndex = 0;
    this.completed = false;
  }

  public isStarted(): boolean {
    return this.started;
  }

  public getCurrentMission(): string | null {
    if (this.completed || this.currentMissionIndex >= this.missions.length) {
      return null;
    }
    return this.missions[this.currentMissionIndex] ?? null;
  }

  public getCurrentIndex(): number {
    return this.currentMissionIndex;
  }

  /** رفتن به مأموریت بعدی در زنجیره؛ اگر زنجیره کامل شد true برمی‌گرداند */
  public advanceToNext(): boolean {
    if (this.completed) return false;
    this.started = true;
    this.currentMissionIndex += 1;
    if (this.currentMissionIndex >= this.missions.length) {
      this.completed = true;
      return true;
    }
    return false;
  }

  /** همگام‌سازی پیشرفت زنجیره با مجموعه مأموریت‌های تکمیل‌شده */
  public syncWithCompleted(completedMissions: ReadonlySet<string>): boolean {
    let idx = 0;
    while (idx < this.missions.length && completedMissions.has(this.missions[idx])) {
      idx++;
    }
    const wasComplete = this.completed;
    this.currentMissionIndex = idx;
    if (idx > 0) this.started = true;
    this.completed = this.missions.length > 0 && idx >= this.missions.length;
    return !wasComplete && this.completed;
  }

  public isComplete(): boolean {
    return this.completed;
  }

  public getProgress(): number {
    if (this.missions.length === 0) return 1;
    return Math.min(1, Math.max(0, this.currentMissionIndex / this.missions.length));
  }

  public getChainRewards(): MissionReward[] {
    return [...this.rewards];
  }

  public dispose(): void {
    this.rewards.forEach((r) => r.dispose());
  }
}
