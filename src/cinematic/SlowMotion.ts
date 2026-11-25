import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import { MathUtils } from '@/math/MathUtils';

/**
 * مدیریت حرکت آهسته سینمایی (SlowMotion): انتقال نرم ضریب زمان برای لحظات حماسی و دراماتیک
 */
export class SlowMotion {
  public factor = 1.0;
  public targetFactor = 1.0;
  public transitionTime: number = CINEMATIC_CONFIG.SLOW_MOTION.TRANSITION_TIME;
  public maxDuration: number = CINEMATIC_CONFIG.SLOW_MOTION.MAX_DURATION;
  public elapsed = 0;

  private active = false;
  private currentDuration = 0;

  public init(): void {
    this.factor = 1.0;
    this.targetFactor = 1.0;
    this.active = false;
    this.elapsed = 0;
  }

  /** به‌روزرسانی نرم ضریب زمان با زمان واقعی (unscaled dt) */
  public update(dt: number): void {
    const safeDt = Math.max(0, dt);
    if (this.active) {
      this.elapsed += safeDt;
      if (this.currentDuration > 0 && this.elapsed >= this.currentDuration) {
        this.stop();
      }
    }
    const speed = 1 / Math.max(0.05, this.transitionTime);
    this.factor = MathUtils.lerp(this.factor, this.targetFactor, Math.min(1, safeDt * speed * 4));
    if (!this.active && Math.abs(this.factor - 1.0) < 0.005) {
      this.factor = 1.0;
    }
  }

  public setFactor(factor: number): void {
    this.targetFactor = MathUtils.clamp(factor, 0.15, 1.0);
    this.active = this.targetFactor < 0.99;
  }

  public getTimeScale(): number {
    return this.factor;
  }

  public isActive(): boolean {
    return this.active || this.factor < 0.98;
  }

  /** آغاز حرکت آهسته با ضریب و مدت مشخص */
  public start(factor = 0.35, duration = 3.0): void {
    this.targetFactor = MathUtils.clamp(factor, 0.2, 0.95);
    this.currentDuration = MathUtils.clamp(duration, 0.2, this.maxDuration * 2);
    this.elapsed = 0;
    this.active = true;
  }

  /** بازگشت نرم به سرعت عادی بازی */
  public stop(): void {
    this.targetFactor = 1.0;
    this.active = false;
    this.elapsed = 0;
    this.currentDuration = 0;
  }

  public dispose(): void {
    this.init();
  }
}
