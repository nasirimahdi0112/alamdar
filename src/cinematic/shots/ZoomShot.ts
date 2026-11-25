import { MathUtils } from '@/math/MathUtils';
import { applyEasing } from '../CameraPath';
import { CameraShot } from '../CameraShot';
import type { ShotConfig } from '../types';

export interface ZoomShotOptions extends Omit<ShotConfig, 'type'> {
  readonly startFov?: number;
  readonly endFov?: number;
}

/**
 * نمای زوم (ZoomShot): تغییر فاصله کانونی برای تأکید ناگهانی یا آرام بر سوژه
 */
export class ZoomShot extends CameraShot {
  private readonly startFov: number;
  private readonly endFov: number;

  public constructor(options: ZoomShotOptions) {
    const start = options.startFov ?? options.fov ?? 60;
    super({ ...options, type: 'zoom', fov: start });
    this.startFov = start;
    this.endFov = options.endFov ?? 28;
  }

  protected override onUpdateMotion(progress: number): void {
    const t = applyEasing(progress, 'easeInOutCubic');
    this.currentFov = MathUtils.lerp(this.startFov, this.endFov, t);
    this.currentPosition.copy(this.position);
    this.currentLookAt.copy(this.lookAt);
  }
}
