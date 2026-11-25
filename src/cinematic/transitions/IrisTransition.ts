import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import { CameraTransition } from '../CameraTransition';

/**
 * ترنزیشن دیافراگم دایره‌ای (IrisTransition): باز و بسته شدن کلاسیک لنز دوربین
 */
export class IrisTransition extends CameraTransition {
  private readonly mode: 'open' | 'close' | 'pulse';

  public constructor(duration = CINEMATIC_CONFIG.TRANSITIONS.IRIS.duration, mode: 'open' | 'close' | 'pulse' = 'pulse') {
    super('iris', duration);
    this.mode = mode;
  }

  public override renderOverlay(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    if (!this.isActive) return;
    const maxR = Math.hypot(width * 0.5, height * 0.5) * 1.05;
    let openRatio = 1;
    if (this.mode === 'open') {
      openRatio = this.progress;
    } else if (this.mode === 'close') {
      openRatio = 1 - this.progress;
    } else {
      openRatio = Math.abs(this.progress * 2 - 1);
    }

    const r = Math.max(0, maxR * openRatio);
    ctx.save();
    ctx.fillStyle = '#03050a';
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.arc(width * 0.5, height * 0.5, r, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
    ctx.restore();
  }
}
