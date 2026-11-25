import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import { CameraTransition } from '../CameraTransition';

/**
 * ترنزیشن محو شدن (FadeTransition): سیاه شدن تدریجی و روشن شدن دوباره برای تغییر زمان
 */
export class FadeTransition extends CameraTransition {
  private readonly mode: 'in' | 'out' | 'inOut';

  public constructor(duration = CINEMATIC_CONFIG.TRANSITIONS.FADE.duration, mode: 'in' | 'out' | 'inOut' = 'inOut') {
    super('fade', duration);
    this.mode = mode;
  }

  public override renderOverlay(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    if (!this.isActive) return;
    let alpha = 0;
    if (this.mode === 'in') {
      alpha = 1 - this.progress;
    } else if (this.mode === 'out') {
      alpha = this.progress;
    } else {
      alpha = Math.sin(this.progress * Math.PI);
    }
    ctx.save();
    ctx.fillStyle = `rgba(3, 5, 10, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}
