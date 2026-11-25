import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import { MathUtils } from '@/math/MathUtils';
import { applyEasing } from '../CameraPath';
import { CameraShot } from '../CameraShot';
import type { ShotConfig } from '../types';

export interface CloseUpShotOptions extends Omit<ShotConfig, 'type'> {
  readonly endFov?: number;
  readonly breathingAmplitude?: number;
}

/**
 * نمای نزدیک (CloseUpShot): تمرکز بر صورت شخصیت یا جزئیات پرچم با عمق میدان کم و زوم لطیف
 */
export class CloseUpShot extends CameraShot {
  private readonly endFov: number;
  private readonly breathingAmplitude: number;

  public constructor(options: CloseUpShotOptions) {
    const baseFov = options.fov ?? CINEMATIC_CONFIG.SHOT_TYPES.CLOSE_UP.fov;
    super({
      ...options,
      type: 'close_up',
      fov: baseFov,
      effects: [
        { name: 'dof', enabled: true, params: { aperture: 2.0, maxBlur: 6.5 } },
        ...(options.effects ?? []),
      ],
    });
    this.endFov = options.endFov ?? Math.max(24, baseFov - 4);
    this.breathingAmplitude = options.breathingAmplitude ?? 0.035;
  }

  protected override onUpdateMotion(progress: number): void {
    const t = applyEasing(progress, 'easeInOut');
    this.currentFov = MathUtils.lerp(this.fov, this.endFov, t);
    const breath = Math.sin(this.elapsed * 1.9) * this.breathingAmplitude;
    this.currentPosition.set(this.position.x, this.position.y + breath, this.position.z);
    this.currentLookAt.copy(this.lookAt);
  }
}
