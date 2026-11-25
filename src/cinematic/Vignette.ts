import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';

/**
 * افکت وینیت (Vignette): تیرگی نرم حاشیه تصویر برای تمرکز دراماتیک روی مرکز قاب
 */
export class Vignette {
  public intensity: number = CINEMATIC_CONFIG.EFFECTS.VIGNETTE.INTENSITY;
  public radius: number = CINEMATIC_CONFIG.EFFECTS.VIGNETTE.RADIUS;
  public softness: number = CINEMATIC_CONFIG.EFFECTS.VIGNETTE.SOFTNESS;
  public readonly color: Vec3 = new Vec3(4, 6, 12);
  public isActive = true;

  private targetIntensity: number = CINEMATIC_CONFIG.EFFECTS.VIGNETTE.INTENSITY;

  public async init(): Promise<void> {
    this.targetIntensity = this.intensity;
  }

  public update(dt: number): void {
    const goal = this.isActive ? this.targetIntensity : 0;
    this.intensity = MathUtils.lerp(this.intensity, goal, Math.min(1, dt * 5));
  }

  public setIntensity(intensity: number): void {
    this.targetIntensity = MathUtils.clamp(intensity, 0, 1.2);
  }

  public setRadius(radius: number): void {
    this.radius = MathUtils.clamp(radius, 0.2, 1.2);
  }

  public setSoftness(softness: number): void {
    this.softness = MathUtils.clamp(softness, 0.05, 1.0);
  }

  public setColor(color: Vec3): void {
    this.color.copy(color);
  }

  public render(_renderPass?: GPURenderPassEncoder): void {
    // رندر یکپارچه در لایه پس‌پردازش
  }

  public renderOverlay(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    if (this.intensity < 0.01) return;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const maxR = Math.hypot(cx, cy);
    const innerR = maxR * MathUtils.clamp(this.radius - this.softness * 0.5, 0.1, 0.9);
    const outerR = maxR * MathUtils.clamp(this.radius + this.softness * 0.5, innerR / maxR + 0.1, 1.35);

    ctx.save();
    const grad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    grad.addColorStop(0, `rgba(${this.color.x}, ${this.color.y}, ${this.color.z}, 0)`);
    grad.addColorStop(
      1,
      `rgba(${this.color.x}, ${this.color.y}, ${this.color.z}, ${MathUtils.clamp(this.intensity, 0, 0.92).toFixed(3)})`
    );
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  public dispose(): void {
    this.isActive = false;
    this.intensity = 0;
  }
}
