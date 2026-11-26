import { MathUtils } from '@/math/MathUtils';

/**
 * رزولوشن پویا: کاهش تدریجی مقیاس رندر هنگام افت فریم و بازیابی نرم در شرایط روان
 */
export class DynamicResolution {
  private currentScale = 1.0;
  private targetScale = 1.0;
  private readonly minScale: number;
  private readonly maxScale: number;
  private enabled = true;
  private readonly history: number[] = [];
  private adjustCooldown = 0;

  public constructor(minScale = 0.5, maxScale = 1.0) {
    this.minScale = MathUtils.clamp(minScale, 0.35, 1.0);
    this.maxScale = MathUtils.clamp(maxScale, this.minScale, 1.0);
  }

  public init(): void {
    this.currentScale = this.maxScale;
    this.targetScale = this.maxScale;
    this.history.length = 0;
  }

  /**
   * الگوریتم تنظیم نرم رزولوشن:
   * اگر frameTime > 20ms => کاهش هدف به اندازه ۰.۰۵
   * اگر frameTime < 14ms => افزایش هدف به اندازه ۰.۰۲
   */
  public update(dt: number, frameTime: number): void {
    if (!this.enabled) {
      this.currentScale = MathUtils.lerp(this.currentScale, this.maxScale, 0.15);
      return;
    }

    this.adjustCooldown += dt;
    if (this.adjustCooldown >= 0.35) {
      this.adjustCooldown = 0;
      if (frameTime > 20) {
        this.targetScale -= 0.05;
      } else if (frameTime < 14) {
        this.targetScale += 0.02;
      }
      this.targetScale = MathUtils.clamp(this.targetScale, this.minScale, this.maxScale);
    }

    this.currentScale = MathUtils.clamp(
      MathUtils.lerp(this.currentScale, this.targetScale, 0.1),
      this.minScale,
      this.maxScale
    );

    this.history.push(this.currentScale);
    if (this.history.length > 120) this.history.shift();
  }

  public getScale(): number {
    return this.currentScale;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.targetScale = this.maxScale;
      this.currentScale = this.maxScale;
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public getHistory(): number[] {
    return this.history.slice();
  }

  public dispose(): void {
    this.history.length = 0;
  }
}
