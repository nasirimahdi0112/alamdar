import { MathUtils } from '@/math/MathUtils';
import { applyEasing } from '../CameraPath';
import { CameraShot } from '../CameraShot';
import type { ShotConfig } from '../types';

export interface PanShotOptions extends Omit<ShotConfig, 'type'> {
  /** زاویه چرخش افقی به درجه */
  readonly panAngleDeg?: number;
}

/**
 * نمای چرخشی افقی (PanShot): چرخش نرم دوربین حول محور عمودی برای نمایش افق شهر
 */
export class PanShot extends CameraShot {
  private readonly panAngleRad: number;

  public constructor(options: PanShotOptions) {
    super({ ...options, type: 'pan', fov: options.fov ?? 55 });
    this.panAngleRad = MathUtils.degToRad(options.panAngleDeg ?? 45);
  }

  protected override onUpdateMotion(progress: number): void {
    const t = applyEasing(progress, 'easeInOut');
    const offset = this.lookAt.clone().sub(this.position);
    const angle = this.panAngleRad * (t - 0.5);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const rx = offset.x * cos - offset.z * sin;
    const rz = offset.x * sin + offset.z * cos;

    this.currentPosition.copy(this.position);
    this.currentLookAt.set(this.position.x + rx, this.position.y + offset.y, this.position.z + rz);
  }
}
