import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import { CameraTransition } from '../CameraTransition';

/**
 * ترنزیشن برش فوری (CutTransition): تعویض لحظه‌ای نما بدون گذار برای ریتم تند
 */
export class CutTransition extends CameraTransition {
  public constructor() {
    super('cut', CINEMATIC_CONFIG.TRANSITIONS.CUT.duration);
  }

  public override renderOverlay(_ctx: CanvasRenderingContext2D, _width: number, _height: number): void {
    // برش فوری بدون لایه پوششی
  }
}
