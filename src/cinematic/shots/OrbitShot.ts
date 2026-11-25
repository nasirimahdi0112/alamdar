import { MathUtils } from '@/math/MathUtils';
import { applyEasing } from '../CameraPath';
import { CameraShot } from '../CameraShot';
import type { ShotConfig } from '../types';

export interface OrbitShotOptions extends Omit<ShotConfig, 'type'> {
  /** زاویه چرخش مداری به درجه (مثلاً 180 یا 360) */
  readonly orbitAngleDeg?: number;
  readonly radius?: number;
  readonly heightOffset?: number;
}

/**
 * نمای مداری (OrbitShot): چرخش حماسی ۳۶۰ درجه یا قوسی دور شخصیت یا پرچم
 */
export class OrbitShot extends CameraShot {
  private readonly orbitAngleRad: number;
  private readonly radius: number;
  private readonly heightOffset: number;
  private readonly startAngle: number;

  public constructor(options: OrbitShotOptions) {
    super({ ...options, type: 'orbit', fov: options.fov ?? 48 });
    this.orbitAngleRad = MathUtils.degToRad(options.orbitAngleDeg ?? 180);
    const offset = this.position.clone().sub(this.lookAt);
    this.radius = options.radius ?? Math.max(2.5, Math.hypot(offset.x, offset.z));
    this.heightOffset = options.heightOffset ?? offset.y;
    this.startAngle = Math.atan2(offset.x, offset.z);
  }

  protected override onUpdateMotion(progress: number): void {
    const t = applyEasing(progress, 'easeInOut');
    const angle = this.startAngle + this.orbitAngleRad * t;
    this.currentPosition.set(
      this.lookAt.x + Math.sin(angle) * this.radius,
      this.lookAt.y + this.heightOffset,
      this.lookAt.z + Math.cos(angle) * this.radius
    );
    this.currentLookAt.copy(this.lookAt);
  }
}
