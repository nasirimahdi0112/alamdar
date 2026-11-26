import { MathUtils } from '@/math/MathUtils';

/**
 * مقیاس‌گذاری ایمن رزولوشن رندر بوم بدون تغییر ابعاد نمایشی صفحه
 */
export class ResolutionScaler {
  private scale = 1.0;
  private minScale = 0.5;
  private maxScale = 1.0;
  private baseWidth = 1280;
  private baseHeight = 720;

  public constructor(minScale = 0.5, maxScale = 1.0) {
    this.minScale = minScale;
    this.maxScale = maxScale;
  }

  public setBaseResolution(width: number, height: number): void {
    this.baseWidth = Math.max(320, Math.round(width));
    this.baseHeight = Math.max(180, Math.round(height));
  }

  public setScale(scale: number): number {
    this.scale = MathUtils.clamp(scale, this.minScale, this.maxScale);
    return this.scale;
  }

  public getScale(): number {
    return this.scale;
  }

  public getScaledDimensions(): { width: number; height: number } {
    return {
      width: Math.max(320, Math.floor(this.baseWidth * this.scale)),
      height: Math.max(180, Math.floor(this.baseHeight * this.scale)),
    };
  }

  /** اعمال مستقیم مقیاس رزولوشن روی بوم HTML در صورت تغییر محسوس */
  public applyToCanvas(canvas: HTMLCanvasElement | null): boolean {
    if (!canvas) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = Math.max(canvas.clientWidth || window.innerWidth, 1);
    const cssH = Math.max(canvas.clientHeight || window.innerHeight, 1);
    this.setBaseResolution(cssW * dpr, cssH * dpr);
    const { width, height } = this.getScaledDimensions();
    if (Math.abs(canvas.width - width) > 2 || Math.abs(canvas.height - height) > 2) {
      canvas.width = width;
      canvas.height = height;
      return true;
    }
    return false;
  }

  public dispose(): void {
    this.scale = 1.0;
  }
}
