import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import { Vec3 } from '@/math/Vec3';
import { applyEasing } from '../CameraPath';
import { CameraShot } from '../CameraShot';
import type { ShotConfig } from '../types';

export interface EstablishingShotOptions extends Omit<ShotConfig, 'type'> {
  readonly driftOffset?: Vec3;
}

/**
 * نمای معرف (EstablishingShot): نمای باز و آرام از شهر و محیط برای آغاز کات‌سین
 */
export class EstablishingShot extends CameraShot {
  private readonly driftOffset: Vec3;

  public constructor(options: EstablishingShotOptions) {
    super({
      ...options,
      type: 'establishing',
      fov: options.fov ?? CINEMATIC_CONFIG.SHOT_TYPES.ESTABLISHING.fov,
    });
    this.driftOffset = options.driftOffset ? options.driftOffset.clone() : new Vec3(0, -1.2, -6.5);
  }

  protected override onUpdateMotion(progress: number): void {
    const t = applyEasing(progress, 'easeInOut');
    this.currentPosition.copy(this.position).addScaled(this.driftOffset, t);
    this.currentLookAt.copy(this.lookAt);
  }
}
