import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import { Vec3 } from '@/math/Vec3';
import { applyEasing } from '../CameraPath';
import { CameraShot } from '../CameraShot';
import type { ShotConfig } from '../types';

export interface WideShotOptions extends Omit<ShotConfig, 'type'> {
  readonly panOffset?: Vec3;
}

/**
 * نمای باز (WideShot): نمایش حماسی میدان، جمعیت و پرچم در مقیاس گسترده
 */
export class WideShot extends CameraShot {
  private readonly panOffset: Vec3;

  public constructor(options: WideShotOptions) {
    super({
      ...options,
      type: 'wide',
      fov: options.fov ?? CINEMATIC_CONFIG.SHOT_TYPES.WIDE.fov,
    });
    this.panOffset = options.panOffset ? options.panOffset.clone() : new Vec3(2.8, 0.4, 0);
  }

  protected override onUpdateMotion(progress: number): void {
    const t = applyEasing(progress, 'easeInOut');
    this.currentPosition.copy(this.position).addScaled(this.panOffset, t);
    this.currentLookAt.copy(this.lookAt).addScaled(this.panOffset, t * 0.35);
  }
}
