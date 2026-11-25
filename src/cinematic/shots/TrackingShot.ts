import { Vec3 } from '@/math/Vec3';
import { applyEasing } from '../CameraPath';
import { CameraShot } from '../CameraShot';
import type { ShotConfig } from '../types';

export interface TrackingShotOptions extends Omit<ShotConfig, 'type'> {
  readonly endPosition: Vec3;
  readonly endLookAt?: Vec3;
}

/**
 * نمای تعقیبی (TrackingShot): حرکت موازی با کاراکتر یا جمعیت در طول خیابان
 */
export class TrackingShot extends CameraShot {
  private readonly endPosition: Vec3;
  private readonly endLookAt: Vec3;

  public constructor(options: TrackingShotOptions) {
    super({ ...options, type: 'tracking', fov: options.fov ?? 48 });
    this.endPosition = options.endPosition.clone();
    this.endLookAt = options.endLookAt
      ? options.endLookAt.clone()
      : options.lookAt.clone().add(options.endPosition.clone().sub(options.position));
  }

  protected override onUpdateMotion(progress: number): void {
    const t = applyEasing(progress, 'easeInOut');
    this.currentPosition.copy(this.position).lerp(this.endPosition, t);
    this.currentLookAt.copy(this.lookAt).lerp(this.endLookAt, t);
    // لرزش ظریف گام‌برداشتن ریل حرکتی
    this.currentPosition.y += Math.sin(this.elapsed * 5.2) * 0.04;
  }
}
