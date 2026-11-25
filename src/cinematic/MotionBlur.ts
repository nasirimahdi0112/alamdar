import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import { MathUtils } from '@/math/MathUtils';
import type { CameraRig } from './CameraRig';

/**
 * افکت محو حرکتی (MotionBlur): محاسبه سرعت دوربین و رسم خطوط محو جهتی در حرکات سریع
 */
export class MotionBlur {
  public intensity: number = CINEMATIC_CONFIG.EFFECTS.MOTION_BLUR.INTENSITY;
  public samples: number = CINEMATIC_CONFIG.EFFECTS.MOTION_BLUR.SAMPLES;
  public maxVelocity: number = CINEMATIC_CONFIG.EFFECTS.MOTION_BLUR.MAX_VELOCITY;
  public isActive = true;

  private currentBlurAmount = 0;
  private motionAngle = 0;

  public async init(): Promise<void> {
    this.currentBlurAmount = 0;
  }

  /** محاسبه سرعت لحظه‌ای دوربین و تنظیم شدت بلور حرکتی */
  public update(dt: number, camera: CameraRig): void {
    if (!this.isActive) {
      this.currentBlurAmount = 0;
      return;
    }
    const speed = camera.velocity.length();
    const normalized = MathUtils.clamp(speed / Math.max(this.maxVelocity, 1), 0, 1);
    const target = normalized * this.intensity;
    this.currentBlurAmount = MathUtils.lerp(this.currentBlurAmount, target, Math.min(1, dt * 10));
    if (speed > 0.25) {
      this.motionAngle = Math.atan2(camera.velocity.y, camera.velocity.x);
    }
  }

  public setIntensity(intensity: number): void {
    this.intensity = MathUtils.clamp(intensity, 0, 1.5);
  }

  public setSamples(samples: number): void {
    this.samples = Math.max(2, Math.min(16, Math.floor(samples)));
  }

  public getCurrentAmount(): number {
    return this.currentBlurAmount;
  }

  public getMotionAngle(): number {
    return this.motionAngle;
  }

  public render(_renderPass?: GPURenderPassEncoder): void {
    // رندر یکپارچه در لایه پس‌پردازش
  }

  /** اعمال هاله سرعت پیرامونی در حرکات سریع دوربین (مانند چرخش شلاقی یا تعقیب) */
  public renderOverlay(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    if (!this.isActive || this.currentBlurAmount < 0.08) return;
    const strength = MathUtils.clamp(this.currentBlurAmount, 0, 0.75);
    ctx.save();
    const lines = Math.max(6, this.samples);
    const cos = Math.cos(this.motionAngle);
    const sin = Math.sin(this.motionAngle);
    ctx.strokeStyle = `rgba(190, 210, 240, ${(strength * 0.14).toFixed(3)})`;
    ctx.lineWidth = 2;

    for (let i = 0; i < lines; i++) {
      const ratio = (i + 0.5) / lines;
      const cx = ratio * width;
      const cy = ((i * 0.37) % 1) * height;
      const len = width * 0.16 * strength;
      ctx.beginPath();
      ctx.moveTo(cx - cos * len, cy - sin * len);
      ctx.lineTo(cx + cos * len, cy + sin * len);
      ctx.stroke();
    }
    ctx.restore();
  }

  public dispose(): void {
    this.isActive = false;
    this.currentBlurAmount = 0;
  }
}
