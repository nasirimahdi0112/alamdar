import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import { CameraTransition } from '../CameraTransition';

/**
 * ترنزیشن چرخش شلاقی (WhipPanTransition): خطوط کشیده افقی شبیه چرخش سریع دوربین
 */
export class WhipPanTransition extends CameraTransition {
  public constructor(duration = CINEMATIC_CONFIG.TRANSITIONS.WHIP_PAN.duration) {
    super('whip_pan', duration);
  }

  public override renderOverlay(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    if (!this.isActive) return;
    const intensity = Math.sin(this.progress * Math.PI);
    ctx.save();
    ctx.fillStyle = `rgba(12, 16, 26, ${(intensity * 0.48).toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);

    const streakCount = 18;
    for (let i = 0; i < streakCount; i++) {
      const y = ((i + 0.5) / streakCount) * height;
      const offset = ((this.progress * 3.5 + i * 0.17) % 1) * width;
      const grad = ctx.createLinearGradient(offset - width * 0.35, y, offset + width * 0.35, y);
      grad.addColorStop(0, 'rgba(200, 215, 240, 0)');
      grad.addColorStop(0.5, `rgba(210, 224, 245, ${(intensity * 0.22).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(200, 215, 240, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, y - 3, width, 6);
    }
    ctx.restore();
  }
}
