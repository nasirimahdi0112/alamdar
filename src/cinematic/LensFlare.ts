import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import type { CameraRig } from './CameraRig';
import type { Vec2Data } from './types';

/**
 * شبح منفرد در افکت لنز فلر
 */
export class FlareGhost {
  public readonly position: Vec2Data;
  public size: number;
  public readonly color: Vec3;
  public opacity: number;
  public readonly scaleAlongAxis: number;

  public constructor(scaleAlongAxis: number, size: number, color: Vec3, opacity: number) {
    this.position = { x: 0.5, y: 0.5 };
    this.scaleAlongAxis = scaleAlongAxis;
    this.size = size;
    this.color = color.clone();
    this.opacity = opacity;
  }
}

/**
 * افکت لنز فلر (LensFlare): بازتاب سینمایی ماه، چراغ‌های خیابان و نورهای شبانه در عدسی دوربین
 */
export class LensFlare {
  public intensity: number = CINEMATIC_CONFIG.EFFECTS.LENS_FLARE.INTENSITY;
  public threshold: number = CINEMATIC_CONFIG.EFFECTS.LENS_FLARE.THRESHOLD;
  public readonly ghosts: FlareGhost[] = [];
  public readonly lightSources: Vec3[] = [];
  public isActive = true;

  private activeStrength = 0;
  private primaryScreenPos: Vec2Data = { x: 0.5, y: 0.25 };

  public constructor() {
    // منابع نور شبانه پیش‌فرض: ماه و چند چراغ بلند میدان مرکزی
    this.lightSources.push(
      new Vec3(-120, 145, -180),
      new Vec3(14, 9.5, 14),
      new Vec3(-14, 9.5, -14),
      new Vec3(14, 9.5, -14)
    );
  }

  public async init(): Promise<void> {
    this.ghosts.length = 0;
    const count = CINEMATIC_CONFIG.EFFECTS.LENS_FLARE.GHOST_COUNT;
    const palette: Vec3[] = [
      new Vec3(255, 226, 170),
      new Vec3(165, 205, 255),
      new Vec3(255, 196, 140),
      new Vec3(135, 185, 255),
      new Vec3(245, 230, 195),
    ];
    for (let i = 0; i < count; i++) {
      const factor = -0.35 + (i / Math.max(1, count - 1)) * 1.65;
      const size = 24 + (i % 3) * 18;
      this.ghosts.push(new FlareGhost(factor, size, palette[i % palette.length], 0.16 - i * 0.02));
    }
  }

  /** نگاشت منابع نور به فضای صفحه و به‌روزرسانی موقعیت شبح‌های لنز فلر */
  public update(_dt: number, camera: CameraRig): void {
    if (!this.isActive || this.lightSources.length === 0) {
      this.activeStrength = 0;
      return;
    }

    const camPos = camera.getPosition();
    const camFwd = camera.getForward();
    const viewProj = camera.getProjectionMatrix(true);
    viewProj.multiply(camera.getViewMatrix());

    let bestAlignment = 0;
    let bestScreenX = 0.5;
    let bestScreenY = 0.3;

    for (const src of this.lightSources) {
      const dir = src.clone().sub(camPos).normalize();
      const align = dir.dot(camFwd);
      if (align > this.threshold && align > bestAlignment) {
        const projected = viewProj.transformPoint(src);
        const sx = projected.x * 0.5 + 0.5;
        const sy = 0.5 - projected.y * 0.5;
        if (sx >= -0.15 && sx <= 1.15 && sy >= -0.15 && sy <= 1.15) {
          bestAlignment = align;
          bestScreenX = sx;
          bestScreenY = sy;
        }
      }
    }

    if (bestAlignment <= this.threshold) {
      this.activeStrength = 0;
      return;
    }

    this.activeStrength =
      MathUtils.smoothstep(this.threshold, 0.99, bestAlignment) * this.intensity;
    this.primaryScreenPos.x = bestScreenX;
    this.primaryScreenPos.y = bestScreenY;

    const dx = 0.5 - bestScreenX;
    const dy = 0.5 - bestScreenY;
    for (const ghost of this.ghosts) {
      ghost.position.x = bestScreenX + dx * (1 + ghost.scaleAlongAxis);
      ghost.position.y = bestScreenY + dy * (1 + ghost.scaleAlongAxis);
    }
  }

  public addLightSource(position: Vec3): void {
    this.lightSources.push(position.clone());
  }

  public removeLightSource(position: Vec3): void {
    const idx = this.lightSources.findIndex((p) => p.distance(position) < 0.25);
    if (idx >= 0) this.lightSources.splice(idx, 1);
  }

  public setIntensity(intensity: number): void {
    this.intensity = MathUtils.clamp(intensity, 0, 2);
  }

  public render(_renderPass?: GPURenderPassEncoder): void {
    // رندر روی لایه پس‌پردازش سینمایی انجام می‌شود
  }

  /** رندر هاله آنامورفیک و شبح‌های نوری روی بوم پس‌پردازش */
  public renderOverlay(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    if (!this.isActive || this.activeStrength < 0.02) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const lx = this.primaryScreenPos.x * width;
    const ly = this.primaryScreenPos.y * height;

    // خط آنامورفیک افقی سینمایی روی منبع نور اصلی
    const streakW = width * 0.28;
    const streak = ctx.createLinearGradient(lx - streakW, ly, lx + streakW, ly);
    streak.addColorStop(0, 'rgba(180, 210, 255, 0)');
    streak.addColorStop(0.5, `rgba(215, 232, 255, ${(this.activeStrength * 0.26).toFixed(3)})`);
    streak.addColorStop(1, 'rgba(180, 210, 255, 0)');
    ctx.fillStyle = streak;
    ctx.fillRect(lx - streakW, ly - 2.5, streakW * 2, 5);

    // شبح‌های دایره‌ای روی محور عدسی
    for (const ghost of this.ghosts) {
      const gx = ghost.position.x * width;
      const gy = ghost.position.y * height;
      const alpha = ghost.opacity * this.activeStrength;
      if (alpha < 0.008) continue;
      const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, ghost.size);
      grad.addColorStop(0, `rgba(${ghost.color.x}, ${ghost.color.y}, ${ghost.color.z}, ${alpha.toFixed(3)})`);
      grad.addColorStop(1, `rgba(${ghost.color.x}, ${ghost.color.y}, ${ghost.color.z}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gx, gy, ghost.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  public dispose(): void {
    this.ghosts.length = 0;
    this.lightSources.length = 0;
    this.activeStrength = 0;
  }
}
