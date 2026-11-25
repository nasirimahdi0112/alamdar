import { applyEasing } from '../CameraPath';
import { CameraShot } from '../CameraShot';
import type { ShotConfig } from '../types';

export interface DollyShotOptions extends Omit<ShotConfig, 'type'> {
  /** مقدار جابجایی به جلو (مثبت) یا عقب (منفی) روی محور دید */
  readonly distanceDelta?: number;
}

/**
 * نمای دولی (DollyShot): حرکت فیزیکی دوربین به جلو یا عقب برای تأکید سینمایی
 */
export class DollyShot extends CameraShot {
  private readonly distanceDelta: number;

  public constructor(options: DollyShotOptions) {
    super({ ...options, type: 'dolly', fov: options.fov ?? 46 });
    this.distanceDelta = options.distanceDelta ?? 4.5;
  }

  protected override onUpdateMotion(progress: number): void {
    const t = applyEasing(progress, 'easeInOut');
    const forward = this.lookAt.clone().sub(this.position);
    if (forward.lengthSquared() > 1e-5) {
      forward.normalize();
      this.currentPosition.copy(this.position).addScaled(forward, this.distanceDelta * t);
    }
    this.currentLookAt.copy(this.lookAt);
  }
}
