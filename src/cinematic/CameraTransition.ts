import { MathUtils } from '@/math/MathUtils';
import type { TransitionType } from './types';

/**
 * کلاس پایه انتزاعی ترنزیشن‌های سینمایی بین دو نما
 */
export abstract class CameraTransition {
  public readonly type: TransitionType;
  public duration: number;
  public progress = 0;
  public isActive = false;

  protected elapsed = 0;

  public constructor(type: TransitionType, duration: number) {
    this.type = type;
    this.duration = Math.max(0, duration);
  }

  /** آغاز اجرای ترنزیشن */
  public start(): void {
    this.elapsed = 0;
    this.progress = this.duration <= 0 ? 1 : 0;
    this.isActive = this.duration > 0;
  }

  /** پیشبرد پیشرفت ترنزیشن در هر فریم */
  public update(dt: number): void {
    if (!this.isActive) return;
    this.elapsed += Math.max(0, dt);
    if (this.duration <= 0 || this.elapsed >= this.duration) {
      this.progress = 1;
      this.isActive = false;
    } else {
      this.progress = MathUtils.clamp(this.elapsed / this.duration, 0, 1);
    }
  }

  public isFinished(): boolean {
    return !this.isActive && this.progress >= 1;
  }

  /** قلاب رندر برای مسیر WebGPU (در صورت ارسال RenderPass) */
  public render(_renderPass?: GPURenderPassEncoder): void {
    // پیاده‌سازی بصری یکپارچه روی لایه کامپوزیتور سینمایی برای WebGPU و WebGL2
  }

  /** رندر بصری ترنزیشن روی بوم لایه پس‌پردازش سینمایی */
  public abstract renderOverlay(ctx: CanvasRenderingContext2D, width: number, height: number): void;

  public dispose(): void {
    this.isActive = false;
    this.progress = 0;
    this.elapsed = 0;
  }
}
