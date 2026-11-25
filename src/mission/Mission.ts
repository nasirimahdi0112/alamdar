import MISSION_CONFIG from '@/config/missionConfig';
import { Vec3 } from '@/math/Vec3';
import type { MissionCondition } from '@/mission/MissionCondition';
import { MissionObjective } from '@/mission/MissionObjective';
import { MissionReward } from '@/mission/MissionReward';
import { MissionState } from '@/mission/MissionState';
import type { ChallengeDifficulty, MissionConfig, MissionEvalContext, MissionType } from '@/mission/types';
import type { StoryState } from '@/narrative/StoryState';
import type { CharacterId } from '@/narrative/types';

/**
 * کلاس پایه مأموریت با مدیریت کامل چرخه حیات، اهداف، تایمر، شرایط شکست و جوایز
 */
export class Mission {
  public readonly id: string;
  public readonly title: string;
  public readonly description: string;
  public readonly type: MissionType;
  public readonly episode: number;
  public readonly act: number;
  public readonly objectives: MissionObjective[];
  public readonly rewards: MissionReward[];
  public readonly prerequisites: string[];
  public readonly unlocks: string[];
  public readonly timeLimit: number | null;
  public readonly canFail: boolean;
  public readonly failConditions: MissionCondition[];
  public readonly isRepeatable: boolean;
  public readonly isHidden: boolean;
  public readonly tags: string[];
  public readonly state: MissionState;
  public readonly giver: CharacterId | null;
  public readonly location: Vec3 | null;
  public readonly difficulty?: ChallengeDifficulty;
  public readonly category?: MissionConfig['category'];

  public progress = 0;
  protected elapsedTime = 0;
  protected timeWarningTriggered = false;

  public constructor(config: MissionConfig, failConditions: MissionCondition[] = []) {
    this.id = config.id;
    this.title = config.title;
    this.description = config.description;
    this.type = config.type;
    this.episode = config.episode;
    this.act = config.act;
    this.objectives = config.objectives
      .map((obj, idx) => new MissionObjective({ ...obj, order: obj.order ?? idx }))
      .sort((a, b) => a.order - b.order);
    this.rewards = config.rewards.map((rw) => new MissionReward(rw));
    this.prerequisites = [...(config.prerequisites ?? [])];
    this.unlocks = [...(config.unlocks ?? [])];
    this.timeLimit = config.timeLimit ?? null;
    this.canFail = config.canFail ?? MISSION_CONFIG.TYPES[config.type].canFail;
    this.failConditions = failConditions;
    this.isRepeatable = config.isRepeatable ?? Boolean(MISSION_CONFIG.TYPES[config.type].repeatable);
    this.isHidden = config.isHidden ?? Boolean(MISSION_CONFIG.TYPES[config.type].secret);
    this.tags = [...(config.tags ?? [])];
    this.state = new MissionState(this.prerequisites.length === 0 && !this.isHidden ? 'AVAILABLE' : 'LOCKED');
    this.giver = config.giver ?? null;
    this.location = config.location ? new Vec3(config.location[0], config.location[1], config.location[2]) : null;
    this.difficulty = config.difficulty;
    this.category = config.category;
  }

  /** شروع مأموریت، ریست اهداف در صورت تکرار و آغاز تایمر */
  public start(): void {
    if (this.state.isCompleted() && this.isRepeatable) {
      this.objectives.forEach((o) => o.reset());
    } else if (this.state.isFailed() || this.state.isAbandoned()) {
      this.objectives.forEach((o) => o.reset());
    }
    this.elapsedTime = 0;
    this.timeWarningTriggered = false;
    this.state.transitionTo('ACTIVE');
    this.recomputeProgress();
  }

  /**
   * به‌روزرسانی تایمر و شرایط شکست مأموریت فعال
   * خروجی: 'time_warning' | 'failed' | null
   */
  public update(dt: number, ctx?: MissionEvalContext): 'time_warning' | 'failed' | null {
    if (!this.state.isActive()) return null;

    this.elapsedTime += dt;
    this.recomputeProgress();

    if (this.canFail && ctx && this.failConditions.length > 0) {
      for (const cond of this.failConditions) {
        if (cond.evaluate(ctx)) {
          this.fail('شرایط شکست مأموریت رخ داد');
          return 'failed';
        }
      }
    }

    if (this.timeLimit !== null) {
      const remaining = this.timeLimit - this.elapsedTime;
      if (remaining <= 0) {
        if (this.canFail) {
          this.fail('زمان مأموریت به پایان رسید');
          return 'failed';
        }
      } else if (remaining <= 30 && !this.timeWarningTriggered) {
        this.timeWarningTriggered = true;
        return 'time_warning';
      }
    }

    return null;
  }

  public complete(): void {
    this.objectives.forEach((o) => {
      if (!o.isOptional && !o.isComplete()) {
        o.update(o.targetValue);
      }
    });
    this.progress = 1;
    this.state.transitionTo('COMPLETED');
  }

  public fail(reason: string): void {
    if (!this.canFail) return;
    this.state.transitionTo('FAILED', reason);
  }

  public isComplete(): boolean {
    const required = this.objectives.filter((o) => !o.isOptional);
    if (required.length === 0) return this.objectives.every((o) => o.isComplete());
    return required.every((o) => o.isComplete());
  }

  public isFailed(): boolean {
    return this.state.isFailed();
  }

  public recomputeProgress(): number {
    const required = this.objectives.filter((o) => !o.isOptional);
    const list = required.length > 0 ? required : this.objectives;
    if (list.length === 0) {
      this.progress = this.state.isCompleted() ? 1 : 0;
      return this.progress;
    }
    let sum = 0;
    for (const obj of list) {
      sum += obj.getProgress();
    }
    this.progress = Math.min(1, Math.max(0, sum / list.length));
    return this.progress;
  }

  public getProgress(): number {
    return this.recomputeProgress();
  }

  public getActiveObjectives(): MissionObjective[] {
    return this.objectives.filter((o) => !o.isComplete());
  }

  public getCompletedObjectives(): MissionObjective[] {
    return this.objectives.filter((o) => o.isComplete());
  }

  public getRemainingTime(): number | null {
    if (this.timeLimit === null) return null;
    return Math.max(0, this.timeLimit - this.elapsedTime);
  }

  public getRewardSummary(): string {
    if (this.rewards.length === 0) return 'بدون جایزه ثبت‌شده';
    return this.rewards.map((r) => r.getDescription()).join('، ');
  }

  /** بررسی اینکه آیا تمام پیش‌نیازهای مأموریت برآورده شده است */
  public canStart(state: StoryState, completedIds?: ReadonlySet<string>): boolean {
    if (this.state.isActive()) return false;
    if (this.state.isCompleted() && !this.isRepeatable) return false;
    if (this.prerequisites.length === 0) return true;
    return this.prerequisites.every((reqId) => {
      if (completedIds?.has(reqId)) return true;
      return state.getFlag(`mission_done_${reqId}`);
    });
  }

  /** موقعیت نشانگر اصلی مأموریت (اولین هدف مکانی فعال یا مختصات خود مأموریت) */
  public getPrimaryMarkerPosition(): Vec3 | null {
    for (const obj of this.objectives) {
      if (!obj.isComplete()) {
        const pos = obj.getMarkerPosition();
        if (pos) return pos;
      }
    }
    return this.location ? this.location.clone() : null;
  }

  public dispose(): void {
    this.objectives.forEach((o) => o.dispose());
    this.rewards.forEach((r) => r.dispose());
  }
}
