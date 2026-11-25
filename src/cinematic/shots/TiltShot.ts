import { MathUtils } from '@/math/MathUtils';
import { applyEasing } from '../CameraPath';
import { CameraShot } from '../CameraShot';
import type { ShotConfig } from '../types';

export interface TiltShotOptions extends Omit<ShotConfig, 'type'> {
  /** تغییر ارتفاع نقطه نگاه از ابتدا تا انتها */
  readonly tiltHeightDelta?: number;
}

/**
 * نمای شیبدار عمودی (TiltShot): حرکت نگاه دوربین از زمین به آسمان یا از پرچم به چهره مردم
 */
export class TiltShot extends CameraShot {
  private readonly tiltHeightDelta: number;

  public constructor(options: TiltShotOptions) {
    super({ ...options, type: 'tilt', fov: options.fov ?? 50 });
    this.tiltHeightDelta = options.tiltHeightDelta ?? 8.5;
  }

  protected override onUpdateMotion(progress: number): void {
    const t = applyEasing(progress, 'easeInOut');
    this.currentPosition.copy(this.position);
    this.currentLookAt.set(
      this.lookAt.x,
      MathUtils.lerp(this.lookAt.y, this.lookAt.y + this.tiltHeightDelta, t),
      this.lookAt.z
    );
  }
}
