import { Vec3 } from '@/math/Vec3';
import { applyEasing } from '../CameraPath';
import { CameraShot } from '../CameraShot';
import type { ShotConfig } from '../types';

export interface FollowShotOptions extends Omit<ShotConfig, 'type'> {
  readonly travelVector?: Vec3;
  readonly followOffset?: Vec3;
}

/**
 * نمای دنبال‌کننده (FollowShot): حرکت سوم‌شخص پشت شخصیت در مسیر خیابان
 */
export class FollowShot extends CameraShot {
  private readonly travelVector: Vec3;
  private readonly followOffset: Vec3;

  public constructor(options: FollowShotOptions) {
    super({ ...options, type: 'follow', fov: options.fov ?? 52 });
    this.travelVector = options.travelVector ? options.travelVector.clone() : new Vec3(0, 0, -14);
    this.followOffset = options.followOffset ? options.followOffset.clone() : new Vec3(0.6, 2.2, 4.8);
  }

  protected override onUpdateMotion(progress: number): void {
    const t = applyEasing(progress, 'easeInOut');
    const targetNow = this.lookAt.clone().addScaled(this.travelVector, t);
    this.currentPosition.copy(targetNow).add(this.followOffset);
    this.currentPosition.y += Math.sin(this.elapsed * 4.5) * 0.05;
    this.currentLookAt.copy(targetNow);
  }
}
