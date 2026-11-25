import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import { CameraTransition } from '../CameraTransition';

/**
 * ترنزیشن روشنایی (LumaTransition): گذار هنری که نواحی روشن تصویر را زودتر محو و ترکیب می‌کند
 */
export class LumaTransition extends CameraTransition {
  public constructor(duration = CINEMATIC_CONFIG.TRANSITIONS.LUMA.duration) {
    super('luma', duration);
  }

  public override renderOverlay(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    if (!this.isActive) return;
    const wave = Math.sin(this.progress * Math.PI);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.42,
      width * 0.05,
      width * 0.5,
      height * 0.42,
      Math.max(width, height) * 0.75
    );
    grad.addColorStop(0, `rgba(255, 240, 200, ${(wave * 0.48).toFixed(3)})`);
    grad.addColorStop(0.55, `rgba(140, 175, 230, ${(wave * 0.2).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}
