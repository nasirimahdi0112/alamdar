import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import { MathUtils } from '@/math/MathUtils';
import { applyEasing } from '../CameraPath';
import { CameraShot } from '../CameraShot';
import type { ShotConfig } from '../types';

export interface DroneShotOptions extends Omit<ShotConfig, 'type'> {
  readonly sweepAngleDeg?: number;
  readonly altitudeGain?: number;
}

/**
 * نمای پهپاد (DroneShot): حرکت هوایی باشکوه بر فراز شهر شبانه و جمعیت میدان
 */
export class DroneShot extends CameraShot {
  private readonly sweepAngleRad: number;
  private readonly altitudeGain: number;
  private readonly startAngle: number;
  private readonly startRadius: number;

  public constructor(options: DroneShotOptions) {
    super({
      ...options,
      type: 'drone',
      fov: options.fov ?? CINEMATIC_CONFIG.SHOT_TYPES.DRONE.fov,
    });
    this.sweepAngleRad = MathUtils.degToRad(options.sweepAngleDeg ?? 65);
    this.altitudeGain = options.altitudeGain ?? 10.0;
    const offset = this.position.clone().sub(this.lookAt);
    this.startRadius = Math.max(12, Math.hypot(offset.x, offset.z));
    this.startAngle = Math.atan2(offset.x, offset.z);
  }

  protected override onUpdateMotion(progress: number): void {
    const t = applyEasing(progress, 'easeInOut');
    const angle = this.startAngle + this.sweepAngleRad * t;
    const radius = MathUtils.lerp(this.startRadius, this.startRadius * 1.18, t);
    this.currentPosition.set(
      this.lookAt.x + Math.sin(angle) * radius,
      this.position.y + this.altitudeGain * t,
      this.lookAt.z + Math.cos(angle) * radius
    );
    this.currentLookAt.copy(this.lookAt);
  }
}
