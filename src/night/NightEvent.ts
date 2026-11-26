import { MathUtils } from '@/math/MathUtils';
import type { Vec3 } from '@/math/Vec3';
import type { EventEffect, NightEventConfig, NightEventType } from './types';

let eventSequence = 1;

/**
 * رویداد پویا در طول یک شب (انفجار، شعار، تجمع، ورود، خروج، تغییر آب‌وهوا یا رویداد شخصی)
 */
export class NightEvent {
  public readonly id: string;
  public readonly type: NightEventType;
  public readonly title: string;
  public readonly description: string;
  public readonly time: number;
  public readonly location: Vec3 | null;
  public readonly importance: number;
  public readonly effects: EventEffect[];
  public readonly duration: number;

  public isTriggered = false;
  public isCompleted = false;
  private elapsed = 0;

  public constructor(config: NightEventConfig) {
    this.id = config.id ?? `nevt_${String(eventSequence++).padStart(4, '0')}`;
    this.type = config.type;
    this.title = config.title;
    this.description = config.description;
    this.time = Math.max(0, config.time);
    this.location = config.location ? config.location.clone() : null;
    this.importance = Math.round(MathUtils.clamp(config.importance ?? 3, 1, 5));
    this.effects = config.effects ? [...config.effects] : [];
    this.duration = Math.max(4, config.duration ?? 14);
  }

  /** فعال‌سازی رویداد در لحظه مقرر شب */
  public trigger(): void {
    if (this.isTriggered) return;
    this.isTriggered = true;
    this.elapsed = 0;
  }

  /** پیشبرد عمر رویداد تا زمان تکمیل */
  public update(dt: number): void {
    if (!this.isTriggered || this.isCompleted) return;
    this.elapsed += Math.max(0, dt);
    if (this.elapsed >= this.duration) {
      this.isCompleted = true;
    }
  }

  public isComplete(): boolean {
    return this.isCompleted;
  }

  public getEffects(): EventEffect[] {
    return [...this.effects];
  }

  public dispose(): void {
    this.effects.length = 0;
  }
}
