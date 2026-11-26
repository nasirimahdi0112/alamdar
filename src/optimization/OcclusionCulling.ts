import PERFORMANCE_CONFIG from '@/config/performanceConfig';
import type { Vec3 } from '@/math/Vec3';
import type { CullableEntity } from './types';

interface OccluderDisk {
  readonly x: number;
  readonly z: number;
  readonly dist: number;
  readonly radius: number;
}

/**
 * حذف اشیاء پنهان‌شده پشت ساختمان‌های بزرگ (Software Occlusion Culling با بازه پرس‌وجوی بهینه)
 */
export class OcclusionCulling {
  private enabled: boolean = PERFORMANCE_CONFIG.CULLING.OCCLUSION_ENABLED;
  private queryInterval: number = PERFORMANCE_CONFIG.CULLING.OCCLUSION_QUERY_INTERVAL;
  private frameCounter = 0;
  private readonly cachedOccludedIds: Set<string> = new Set();

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.cachedOccludedIds.clear();
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  /** شناسایی اشیاء کوچک پشت اشیاء بزرگِ مسدودکننده دید نسبت به دوربین */
  public filter<T extends CullableEntity>(cameraPos: Vec3, entities: readonly T[]): { visible: T[]; culled: number } {
    if (!this.enabled || entities.length === 0) {
      return { visible: entities.slice(), culled: 0 };
    }

    this.frameCounter++;
    const shouldRefresh = this.frameCounter >= this.queryInterval;
    if (shouldRefresh) {
      this.frameCounter = 0;
      this.cachedOccludedIds.clear();

      // جمع‌آوری اشیاء مسدودکننده (ساختمان‌های بزرگ و نزدیک)
      const occluders: OccluderDisk[] = [];
      for (let i = 0; i < entities.length; i++) {
        const e = entities[i];
        if (!e.isOccluder && e.boundingRadius < 8) continue;
        const dx = e.position.x - cameraPos.x;
        const dz = e.position.z - cameraPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 4 && dist < 180) {
          occluders.push({ x: dx / dist, z: dz / dist, dist, radius: e.boundingRadius * 0.78 });
        }
      }

      if (occluders.length > 0) {
        for (let i = 0; i < entities.length; i++) {
          const e = entities[i];
          if (e.isOccluder || e.boundingRadius >= 8) continue;
          const dx = e.position.x - cameraPos.x;
          const dz = e.position.z - cameraPos.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 18) continue;
          const nx = dx / dist;
          const nz = dz / dist;

          for (let j = 0; j < occluders.length; j++) {
            const occ = occluders[j];
            if (dist <= occ.dist + occ.radius) continue;
            const dot = nx * occ.x + nz * occ.z;
            if (dot <= 0.92) continue;
            const perpDist = Math.sqrt(Math.max(0, 1 - dot * dot)) * occ.dist;
            if (perpDist + e.boundingRadius < occ.radius) {
              this.cachedOccludedIds.add(e.id);
              break;
            }
          }
        }
      }
    }

    const visible: T[] = [];
    let culled = 0;
    for (let i = 0; i < entities.length; i++) {
      if (this.cachedOccludedIds.has(entities[i].id)) culled++;
      else visible.push(entities[i]);
    }
    return { visible, culled };
  }

  public dispose(): void {
    this.cachedOccludedIds.clear();
  }
}
