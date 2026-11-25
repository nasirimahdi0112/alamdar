import { Mission } from '@/mission/Mission';
import type { MissionCondition } from '@/mission/MissionCondition';
import type { SideMissionConfig } from '@/mission/types';

/**
 * مأموریت فرعی متصل به یک شخصیت دهنده، درخت دیالوگ و امکان رها کردن یا تکرار
 */
export class SideMission extends Mission {
  public readonly dialogueTree: string;
  public readonly canAbandon: boolean;
  public readonly repeatCooldown: number;
  private readonly giverDialogue: string;
  private lastCompletedAt = 0;

  public constructor(config: SideMissionConfig, failConditions: MissionCondition[] = []) {
    super(config, failConditions);
    this.dialogueTree = config.dialogueTree;
    this.canAbandon = config.canAbandon ?? true;
    this.repeatCooldown = config.repeatCooldown ?? 0;
    this.giverDialogue = config.giverDialogue ?? config.description;
  }

  /** پذیرش مأموریت فرعی از شخصیت دهنده */
  public accept(): boolean {
    if (!this.isCooldownReady()) return false;
    this.start();
    return true;
  }

  /** رد کردن مأموریت (در حالت در دسترس باقی می‌ماند) */
  public decline(): void {
    if (this.state.isActive()) {
      this.abandon();
    } else if (!this.state.isCompleted()) {
      this.state.transitionTo('AVAILABLE');
    }
  }

  /** رها کردن مأموریت فرعی فعال */
  public abandon(): boolean {
    if (!this.canAbandon || !this.state.isActive()) return false;
    this.objectives.forEach((o) => o.reset());
    this.progress = 0;
    this.state.transitionTo('ABANDONED');
    return true;
  }

  public override complete(): void {
    super.complete();
    this.lastCompletedAt = Date.now();
  }

  public isCooldownReady(): boolean {
    if (this.repeatCooldown <= 0 || this.lastCompletedAt === 0) return true;
    return (Date.now() - this.lastCompletedAt) / 1000 >= this.repeatCooldown;
  }

  public getGiverDialogue(): string {
    return this.giverDialogue;
  }
}
