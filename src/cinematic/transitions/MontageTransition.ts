import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import { CameraTransition } from '../CameraTransition';

/**
 * ترنزیشن مونتاژ (MontageTransition): گذار ریتمیک چندفریمه برای خلاصه‌سازی خاطرات ۲۰۰ شب
 */
export class MontageTransition extends CameraTransition {
  public constructor(duration = CINEMATIC_CONFIG.TRANSITIONS.MONTAGE.duration) {
    super('montage', duration);
  }

  public override renderOverlay(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    if (!this.isActive) return;
    const pulse = Math.abs(Math.sin(this.progress * Math.PI * 3));
    const fade = Math.sin(this.progress * Math.PI);
    ctx.save();
    ctx.fillStyle = `rgba(235, 212, 165, ${(pulse * fade * 0.34).toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);

    // کادر فیلم سینمایی گذرا
    ctx.strokeStyle = `rgba(255, 240, 200, ${(fade * 0.45).toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.strokeRect(width * 0.06, height * 0.14, width * 0.88, height * 0.72);
    ctx.restore();
  }
}
