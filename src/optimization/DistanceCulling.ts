import PERFORMANCE_CONFIG from '@/config/performanceConfig';
import type { Vec3 } from '@/math/Vec3';
import type { CullableEntity } from './types';

/**
 * حذف اشیاء دورتر از آستانه دید و حذف اشیاء بسیار ریز در فواصل متوسط (Distance & Small-Object Culling)
 */
export class DistanceCulling {
  private enabled: boolean = PERFORMANCE_CONFIG.CULLING.DISTANCE_CULL_ENABLED;
  private maxDistance: number = PERFORMANCE_CONFIG.LOD.CULL_DISTANCE;
  private smallObjectThreshold: number = PERFORMANCE_CONFIG.CULLING.SMALL_OBJECT_CULL_SIZE;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public setMaxDistance(distance: number): void {
    this.maxDistance = Math.max(50, distance);
  }

  public filter<T extends CullableEntity>(cameraPos: Vec3, entities: readonly T[]): { visible: T[]; culled: number } {
    if (!this.enabled) {
      return { visible: entities.slice(), culled: 0 };
    }
    const maxSq = this.maxDistance * this.maxDistance;
    const smallCullDistSq = (this.maxDistance * 0.35) ** 2;
    const visible: T[] = [];
    let culled = 0;

    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      const dx = e.position.x - cameraPos.x;
      const dy = e.position.y - cameraPos.y;
      const dz = e.position.z - cameraPos.z;
      const distSq = dx * dx + dy * dy + dz * dz;

      if (distSq > maxSq) {
        culled++;
      } else if (e.boundingRadius < this.smallObjectThreshold && distSq > smallCullDistSq) {
        culled++;
      } else {
        visible.push(e);
      }
    }
    return { visible, culled };
  }
}
