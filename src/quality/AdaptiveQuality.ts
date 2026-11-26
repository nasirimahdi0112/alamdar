import type { PerformanceSample } from './types';

/** رابط حداقلی آمار عملکرد مورد نیاز کیفیت تطبیقی */
export interface AdaptiveStatsInput {
  readonly fps: number;
  readonly frameTime: number;
}

/**
 * سیستم کیفیت تطبیقی:
 * با تحلیل میانگین ۶۰ فریم اخیر، سطح کیفیت را بین ۰ (حداقل) تا ۴ (فوق‌العاده) به‌صورت خودکار تنظیم می‌کند
 */
export class AdaptiveQuality {
  private currentLevel = 3; // 0: minimum, 1: low, 2: medium, 3: high, 4: ultra
  private targetLevel = 3;
  private enabled = true;
  private readonly history: PerformanceSample[] = [];
  private cooldown = 0;

  public init(): void {
    this.history.length = 0;
    this.cooldown = 0;
  }

  public setCurrentLevel(level: number): void {
    this.currentLevel = Math.max(0, Math.min(4, Math.round(level)));
    this.targetLevel = this.currentLevel;
  }

  /** تحلیل میانگین ۶۰ فریم اخیر و تصمیم برای کاهش یا افزایش یک سطحی کیفیت */
  public update(dt: number, stats: AdaptiveStatsInput): number | null {
    if (!this.enabled) return null;

    this.history.push({
      timestamp: performance.now(),
      fps: stats.fps,
      frameTime: stats.frameTime,
    });
    if (this.history.length > 60) {
      this.history.shift();
    }

    this.cooldown += dt;
    if (this.history.length < 60 || this.cooldown < 4.0) {
      return null;
    }

    let sumFps = 0;
    for (let i = 0; i < this.history.length; i++) {
      sumFps += this.history[i].fps;
    }
    const avgFps = sumFps / this.history.length;

    if (avgFps < 30 && this.currentLevel > 0) {
      this.targetLevel = this.currentLevel - 1;
      this.currentLevel = this.targetLevel;
      this.cooldown = 0;
      this.history.length = 0;
      return this.currentLevel;
    }

    if (avgFps > 55 && this.currentLevel < 4) {
      this.targetLevel = this.currentLevel + 1;
      this.currentLevel = this.targetLevel;
      this.cooldown = 0;
      this.history.length = 0;
      return this.currentLevel;
    }

    return null;
  }

  public getQualityLevel(): number {
    return this.currentLevel;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public getHistory(): PerformanceSample[] {
    return this.history.slice();
  }

  public dispose(): void {
    this.history.length = 0;
  }
}
