import { Vec3 } from '@/math/Vec3';
import type { MissionCondition } from '@/mission/MissionCondition';
import type { ObjectiveConfig, ObjectiveType } from '@/mission/types';
import { toPersianDigits } from '@/progression/StatTracker';

const DEFAULT_UNITS: Readonly<Record<ObjectiveType, string>> = {
  REACH_LOCATION: '',
  CARRY_FLAG: 'ثانیه',
  GATHER_CROWD: 'نفر',
  TALK_TO: '',
  SURVIVE: 'ثانیه',
  PROTECT: 'ثانیه',
  COLLECT: 'مورد',
  CHANT: 'ثانیه',
  EXPLORE: 'مکان',
  ESCORT: '',
  DEFEND: 'ثانیه',
  DELIVER: '',
};

/**
 * نماینده یک هدف مأموریت از میان ۱۲ نوع هدف تعریف‌شده
 */
export class MissionObjective {
  public readonly id: string;
  public readonly type: ObjectiveType;
  public readonly description: string;
  public readonly targetValue: number;
  public readonly unitLabel: string;
  public readonly isOptional: boolean;
  public readonly isHidden: boolean;
  public readonly location: Vec3 | null;
  public readonly targetEntity: string | null;
  public readonly radius: number;
  public readonly conditions: MissionCondition[];
  public readonly order: number;

  public currentValue = 0;
  private completed = false;

  public constructor(config: ObjectiveConfig, conditions: MissionCondition[] = []) {
    this.id = config.id;
    this.type = config.type;
    this.description = config.description;
    this.targetValue = Math.max(1, config.targetValue);
    this.unitLabel = config.unitLabel ?? DEFAULT_UNITS[config.type];
    this.isOptional = config.isOptional ?? false;
    this.isHidden = config.isHidden ?? false;
    this.location = config.location ? new Vec3(config.location[0], config.location[1], config.location[2]) : null;
    this.targetEntity = config.targetEntity ?? null;
    this.radius = config.radius ?? 5;
    this.conditions = conditions;
    this.order = config.order ?? 0;
  }

  /** به‌روزرسانی مقدار پیشرفت هدف؛ در صورت تغییر یا تکمیل true برمی‌گرداند */
  public update(progress: number): boolean {
    if (this.completed) return false;
    const clamped = Math.max(0, Math.min(this.targetValue, progress));
    const changed = Math.abs(clamped - this.currentValue) > 0.001;
    this.currentValue = clamped;
    if (this.currentValue >= this.targetValue - 0.0001) {
      this.currentValue = this.targetValue;
      this.completed = true;
      return true;
    }
    return changed;
  }

  /** افزایش نسبی مقدار پیشرفت هدف */
  public increment(delta: number): boolean {
    if (this.completed || delta <= 0) return false;
    return this.update(this.currentValue + delta);
  }

  public isComplete(): boolean {
    return this.completed;
  }

  public getProgress(): number {
    return Math.min(1, Math.max(0, this.currentValue / this.targetValue));
  }

  /** نمایش فارسی پیشرفت مانند «۳ از ۵ نفر» یا «۴۵ از ۱۲۰ ثانیه» */
  public getProgressText(): string {
    if (this.completed) return 'تکمیل شد';
    if (this.targetValue <= 1 && !this.unitLabel) {
      return 'در حال انجام';
    }
    const cur = Math.floor(this.currentValue);
    const tgt = Math.ceil(this.targetValue);
    const unit = this.unitLabel ? ` ${this.unitLabel}` : '';
    return `${toPersianDigits(cur)} از ${toPersianDigits(tgt)}${unit}`;
  }

  public reset(): void {
    this.currentValue = 0;
    this.completed = false;
  }

  public getMarkerPosition(): Vec3 | null {
    return this.location ? this.location.clone() : null;
  }

  public dispose(): void {
    this.conditions.length = 0;
  }
}
