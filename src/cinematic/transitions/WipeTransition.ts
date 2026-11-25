import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import { CameraTransition } from '../CameraTransition';

/**
 * ترنزیشن پاک شدن خطی (WipeTransition): حرکت پرده نورانی افقی برای تغییر مکان
 */
export class WipeTransition extends CameraTransition {
  private readonly direction: 'rtl' | 'ltr';

  public constructor(duration = CINEMATIC_CONFIG.TRANSITIONS.WIPE.duration, direction: 'rtl' | 'ltr' = 'rtl') {
    super('wipe', duration);
    this.direction = direction;
  }

  public override renderOverlay(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    if (!this.isActive) return;
    const p = this.progress;
    const sweep = p < 0.5 ? p * 2 : (1 - p) * 2;
    const edgeX = this.direction === 'rtl' ? width * (1 - p) : width * p;
    const bandW = width * 0.32 * sweep;

    ctx.save();
    const grad = ctx.createLinearGradient(edgeX - bandW, 0, edgeX + bandW, 0);
    grad.addColorStop(0, 'rgba(6, 9, 16, 0)');
    grad.addColorStop(0.5, `rgba(6, 9, 16, ${(0.9 * sweep).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(6, 9, 16, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}
