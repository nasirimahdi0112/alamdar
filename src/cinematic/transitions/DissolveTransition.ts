import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import { CameraTransition } from '../CameraTransition';

/**
 * ترنزیشن حل شدن (DissolveTransition): درهم‌آمیزی نرم و رؤیایی مناسب خاطرات و فلش‌بک‌ها
 */
export class DissolveTransition extends CameraTransition {
  public constructor(duration = CINEMATIC_CONFIG.TRANSITIONS.DISSOLVE.duration) {
    super('dissolve', duration);
  }

  public override renderOverlay(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    if (!this.isActive) return;
    const peak = Math.sin(this.progress * Math.PI);
    ctx.save();
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      width * 0.1,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    grad.addColorStop(0, `rgba(24, 30, 44, ${(peak * 0.58).toFixed(3)})`);
    grad.addColorStop(1, `rgba(8, 10, 18, ${(peak * 0.82).toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}
