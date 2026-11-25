import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import { CameraTransition } from '../CameraTransition';

/**
 * ترنزیشن برش تطبیقی (MatchCutTransition): گذار هماهنگ با درخشش کانونی میان دو شکل همسان
 */
export class MatchCutTransition extends CameraTransition {
  public constructor(duration = CINEMATIC_CONFIG.TRANSITIONS.MATCH_CUT.duration) {
    super('match_cut', duration);
  }

  public override renderOverlay(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    if (!this.isActive) return;
    const pulse = Math.sin(this.progress * Math.PI);
    ctx.save();
    const cx = width * 0.5;
    const cy = height * 0.5;
    const radius = Math.max(width, height) * (0.15 + this.progress * 0.55);
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    grad.addColorStop(0, `rgba(240, 210, 140, ${(pulse * 0.35).toFixed(3)})`);
    grad.addColorStop(0.5, `rgba(18, 24, 38, ${(pulse * 0.52).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(6, 8, 14, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}
