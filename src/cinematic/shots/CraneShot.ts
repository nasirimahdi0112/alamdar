import { MathUtils } from '@/math/MathUtils';
import { applyEasing } from '../CameraPath';
import { CameraShot } from '../CameraShot';
import type { ShotConfig } from '../types';

export interface CraneShotOptions extends Omit<ShotConfig, 'type'> {
  readonly heightDelta?: number;
  readonly pullBackDistance?: number;
}

/**
 * نمای جرثقیل (CraneShot): صعود یا فرود عمودی دراماتیک برای نمایش گستردگی جمعیت و شهر
 */
export class CraneShot extends CameraShot {
  private readonly heightDelta: number;
  private readonly pullBackDistance: number;

  public constructor(options: CraneShotOptions) {
    super({ ...options, type: 'crane', fov: options.fov ?? 58 });
    this.heightDelta = options.heightDelta ?? 12.0;
    this.pullBackDistance = options.pullBackDistance ?? 8.0;
  }

  protected override onUpdateMotion(progress: number): void {
    const t = applyEasing(progress, 'easeInOutCubic');
    const dir = this.position.clone().sub(this.lookAt);
    dir.y = 0;
    if (dir.lengthSquared() < 1e-4) dir.set(0, 0, 1);
    dir.normalize();

    this.currentPosition.copy(this.position).addScaled(dir, this.pullBackDistance * t);
    this.currentPosition.y = this.position.y + this.heightDelta * t;
    this.currentLookAt.set(
      this.lookAt.x,
      MathUtils.lerp(this.lookAt.y, this.lookAt.y + this.heightDelta * 0.15, t),
      this.lookAt.z
    );
  }
}
