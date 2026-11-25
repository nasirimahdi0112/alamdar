import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import { MathUtils } from '@/math/MathUtils';
import { CameraShot } from '../CameraShot';
import type { ShotConfig } from '../types';

export interface POVShotOptions extends Omit<ShotConfig, 'type'> {
  readonly lookSweepDeg?: number;
  readonly headBob?: number;
}

/**
 * نمای اول‌شخص (POVShot): از زاویه دید مستقیم کاراکتر برای غوطه‌وری بالا
 */
export class POVShot extends CameraShot {
  private readonly lookSweepRad: number;
  private readonly headBob: number;

  public constructor(options: POVShotOptions) {
    super({
      ...options,
      type: 'pov',
      fov: options.fov ?? CINEMATIC_CONFIG.SHOT_TYPES.POV.fov,
    });
    this.lookSweepRad = MathUtils.degToRad(options.lookSweepDeg ?? 14);
    this.headBob = options.headBob ?? 0.03;
  }

  protected override onUpdateMotion(progress: number): void {
    const yaw = Math.sin(progress * Math.PI * 2) * this.lookSweepRad * 0.5;
    const offset = this.lookAt.clone().sub(this.position);
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const rx = offset.x * cos - offset.z * sin;
    const rz = offset.x * sin + offset.z * cos;

    this.currentPosition.set(
      this.position.x,
      this.position.y + Math.sin(this.elapsed * 2.4) * this.headBob,
      this.position.z
    );
    this.currentLookAt.set(
      this.currentPosition.x + rx,
      this.currentPosition.y + offset.y,
      this.currentPosition.z + rz
    );
  }
}
