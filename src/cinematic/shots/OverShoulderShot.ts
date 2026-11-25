import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import { Vec3 } from '@/math/Vec3';
import { applyEasing } from '../CameraPath';
import { CameraShot } from '../CameraShot';
import type { ShotConfig } from '../types';

export interface OverShoulderShotOptions extends Omit<ShotConfig, 'type'> {
  readonly shoulderSide?: 'left' | 'right';
}

/**
 * نمای از روی شانه (OverShoulderShot): قاب سینمایی استاندارد برای گفتگوهای دونفره
 */
export class OverShoulderShot extends CameraShot {
  private readonly lateralDrift: Vec3;

  public constructor(options: OverShoulderShotOptions) {
    const side = options.shoulderSide === 'left' ? -1 : 1;
    super({
      ...options,
      type: 'over_shoulder',
      fov: options.fov ?? CINEMATIC_CONFIG.SHOT_TYPES.OVER_SHOULDER.fov,
      effects: [
        { name: 'dof', enabled: true, params: { aperture: 2.4, maxBlur: 5.0 } },
        ...(options.effects ?? []),
      ],
    });
    this.lateralDrift = new Vec3(0.45 * side, 0.08, -0.25);
  }

  protected override onUpdateMotion(progress: number): void {
    const t = applyEasing(progress, 'easeInOut');
    this.currentPosition.copy(this.position).addScaled(this.lateralDrift, t);
    this.currentLookAt.copy(this.lookAt);
  }
}
