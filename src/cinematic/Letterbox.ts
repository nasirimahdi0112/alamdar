import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import { MathUtils } from '@/math/MathUtils';

/**
 * مدیریت نوارهای سیاه سینمایی بالا و پایین صفحه (Letterbox) با انیمیشن نرم
 */
export class Letterbox {
  public height = 0;
  public targetHeight = 0;
  public transitionSpeed = 4.2;

  private active = false;
  private readonly defaultHeight: number = CINEMATIC_CONFIG.CUTSCENE.LETTERBOX_HEIGHT;

  public init(): void {
    this.height = 0;
    this.targetHeight = 0;
    this.active = false;
  }

  /** انتقال نرم ارتفاع نوارها */
  public update(dt: number): void {
    const t = MathUtils.clamp(1 - Math.exp(-this.transitionSpeed * Math.max(0, dt)), 0, 1);
    this.height = MathUtils.lerp(this.height, this.targetHeight, t);
    if (!this.active && this.height < 0.001) {
      this.height = 0;
    }
  }

  /** نمایش نوارهای سینمایی */
  public show(): void {
    this.active = true;
    this.targetHeight = this.defaultHeight;
  }

  /** پنهان کردن تدریجی نوارهای سینمایی */
  public hide(): void {
    this.active = false;
    this.targetHeight = 0;
  }

  public setHeight(height: number): void {
    const clamped = MathUtils.clamp(height, 0, 0.28);
    this.targetHeight = clamped;
    this.active = clamped > 0.001;
  }

  public isActive(): boolean {
    return this.active || this.height > 0.002;
  }

  public render(_renderPass?: GPURenderPassEncoder): void {
    // رندر همزمان از طریق بوم پس‌پردازش و عناصر DOM سینمایی
  }

  /** رسم دو مستطیل سیاه سینمایی بالا و پایین قاب */
  public renderOverlay(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    if (this.height <= 0.001) return;
    const barH = Math.ceil(height * this.height);
    ctx.save();
    ctx.fillStyle = '#020307';
    ctx.fillRect(0, 0, width, barH);
    ctx.fillRect(0, height - barH, width, barH);
    // خط طلایی بسیار ظریف در لبه داخلی نوار سینمایی
    ctx.fillStyle = 'rgba(218, 178, 102, 0.22)';
    ctx.fillRect(0, barH - 1, width, 1);
    ctx.fillRect(0, height - barH, width, 1);
    ctx.restore();
  }

  public dispose(): void {
    this.init();
  }
}
