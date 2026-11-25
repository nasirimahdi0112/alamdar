import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import { CameraTransition } from '../CameraTransition';

/**
 * ترنزیشن برش پرشی (JumpCutTransition): پرش سریع زمانی با فلش گذرا برای ریتم پرتنش و مونتاژ
 */
export class JumpCutTransition extends CameraTransition {
  public constructor() {
    super('jump_cut', Math.max(0.08, CINEMATIC_CONFIG.TRANSITIONS.JUMP_CUT.duration));
  }

  public override renderOverlay(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    if (!this.isActive) return;
    const alpha = (1 - this.progress) * 0.25;
    ctx.save();
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}
