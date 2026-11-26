import PERFORMANCE_CONFIG from '@/config/performanceConfig';
import type { Camera } from '@/renderer/Camera';
import type { CullableEntity } from './types';

/**
 * حذف اشیاء خارج از هرم دید دوربین (Frustum Culling) با حاشیه امن برای جلوگیری از چشمک لبه‌ها
 */
export class FrustumCulling {
  private margin: number = PERFORMANCE_CONFIG.CULLING.FRUSTUM_MARGIN;
  private lastNear = 0.1;
  private lastFar = 500;

  public updateFrustum(camera: Camera): void {
    this.lastNear = camera.near;
    this.lastFar = camera.far;
  }

  public getFrustumRange(): { near: number; far: number } {
    return { near: this.lastNear, far: this.lastFar };
  }

  public setMargin(margin: number): void {
    this.margin = Math.max(0, Math.min(0.5, margin));
  }

  /** بررسی قرارگیری کره محاطی شیء درون هرم دید دوربین */
  public isVisible(camera: Camera, entity: CullableEntity): boolean {
    const camPos = camera.position;
    const fx = camera.target.x - camPos.x;
    const fy = camera.target.y - camPos.y;
    const fz = camera.target.z - camPos.z;
    const fLen = Math.hypot(fx, fy, fz) || 1;
    const nx = fx / fLen;
    const ny = fy / fLen;
    const nz = fz / fLen;

    const dx = entity.position.x - camPos.x;
    const dy = entity.position.y - camPos.y;
    const dz = entity.position.z - camPos.z;
    const forwardDist = dx * nx + dy * ny + dz * nz;
    const radius = entity.boundingRadius * (1 + this.margin);

    if (forwardDist + radius < camera.near || forwardDist - radius > camera.far) {
      return false;
    }

    const halfV = Math.tan(((camera.fov * Math.PI) / 180) * 0.5) * Math.max(forwardDist, 1);
    const halfH = halfV * Math.max(camera.aspect, 0.5);
    const lateralSq = Math.max(0, dx * dx + dy * dy + dz * dz - forwardDist * forwardDist);
    const maxAllowed = Math.hypot(halfH, halfV) * (1 + this.margin) + radius;
    return lateralSq <= maxAllowed * maxAllowed;
  }

  public filter<T extends CullableEntity>(camera: Camera, entities: readonly T[]): { visible: T[]; culled: number } {
    const visible: T[] = [];
    let culled = 0;
    for (let i = 0; i < entities.length; i++) {
      if (this.isVisible(camera, entities[i])) visible.push(entities[i]);
      else culled++;
    }
    return { visible, culled };
  }
}
