import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import { MathUtils } from '@/math/MathUtils';
import type { Vec3 } from '@/math/Vec3';
import type { CameraRig } from './CameraRig';

/**
 * شبیه‌ساز عمق میدان سینمایی (DepthOfField): فوکوس خودکار روی سوژه و محوکردن پیرامون در نماهای نزدیک
 */
export class DepthOfField {
  public focusDistance = 6.0;
  public focalLength: number = CINEMATIC_CONFIG.EFFECTS.DOF.FOCAL_LENGTH;
  public aperture: number = CINEMATIC_CONFIG.EFFECTS.DOF.APERTURE;
  public maxBlur: number = CINEMATIC_CONFIG.EFFECTS.DOF.MAX_BLUR;
  public focusTarget: Vec3 | null = null;
  public isAutoFocus = true;
  public isActive = false;

  private targetFocusDistance = 6.0;
  private currentBlur = 0;

  public async init(): Promise<void> {
    // آماده‌سازی پارامترهای پایه عمق میدان
    this.currentBlur = 0;
  }

  /** به‌روزرسانی فاصله فوکوس و محاسبه شدت بوکه بر اساس دیافراگم و فاصله کانونی */
  public update(dt: number, camera: CameraRig): void {
    if (!this.isActive) {
      this.currentBlur = MathUtils.lerp(this.currentBlur, 0, Math.min(1, dt * 8));
      return;
    }

    if (this.isAutoFocus) {
      const target = this.focusTarget ?? camera.getLookAtPoint();
      this.targetFocusDistance = Math.max(0.5, camera.getPosition().distance(target));
    }

    const focusRate = Math.min(1, dt * CINEMATIC_CONFIG.EFFECTS.DOF.FOCUS_SPEED);
    this.focusDistance = MathUtils.lerp(this.focusDistance, this.targetFocusDistance, focusRate);

    // شدت بلور محیطی متناسب با فاصله کانونی و عکس عدد دیافراگم (f-stop)
    const apertureFactor = MathUtils.clamp(4.0 / Math.max(this.aperture, 1.2), 0.3, 2.2);
    const proximityBoost = MathUtils.clamp(6.0 / Math.max(this.focusDistance, 1.0), 0.35, 1.8);
    const desiredBlur = MathUtils.clamp(apertureFactor * proximityBoost * 2.2, 0, this.maxBlur);
    this.currentBlur = MathUtils.lerp(this.currentBlur, desiredBlur, Math.min(1, dt * 6));
  }

  public setFocusDistance(distance: number): void {
    this.targetFocusDistance = Math.max(0.3, distance);
    this.isAutoFocus = false;
  }

  public setFocusTarget(target: Vec3): void {
    this.focusTarget = target.clone();
    this.isAutoFocus = true;
  }

  public setAutoFocus(enabled: boolean): void {
    this.isAutoFocus = enabled;
  }

  public setAperture(aperture: number): void {
    this.aperture = MathUtils.clamp(aperture, 1.2, 16);
  }

  public getCurrentBlur(): number {
    return this.isActive ? this.currentBlur : 0;
  }

  public render(_renderPass?: GPURenderPassEncoder): void {
    // توسط کامپوزیتور پس‌پردازش و لایه Canvas اعمال می‌شود
  }

  /** رندر هاله نرم عمق میدان پیرامون کانون فوکوس (حالت نمای نزدیک سینمایی) */
  public renderOverlay(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    if (this.currentBlur < 0.15) return;
    const strength = MathUtils.clamp(this.currentBlur / Math.max(this.maxBlur, 1), 0, 1);
    ctx.save();
    const cx = width * 0.5;
    const cy = height * 0.48;
    const innerR = Math.min(width, height) * 0.28;
    const outerR = Math.max(width, height) * 0.68;
    const grad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    grad.addColorStop(0, 'rgba(10, 14, 24, 0)');
    grad.addColorStop(0.75, `rgba(12, 18, 30, ${(strength * 0.18).toFixed(3)})`);
    grad.addColorStop(1, `rgba(8, 12, 22, ${(strength * 0.38).toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  public dispose(): void {
    this.focusTarget = null;
    this.isActive = false;
    this.currentBlur = 0;
  }
}
