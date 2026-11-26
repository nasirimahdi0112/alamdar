import type { Camera } from '@/renderer/Camera';
import { DistanceCulling } from './DistanceCulling';
import { FrustumCulling } from './FrustumCulling';
import { OcclusionCulling } from './OcclusionCulling';
import type { CullableEntity, CullingStats } from './types';

/**
 * سیستم جامع حذف اشیاء غیرقابل مشاهده (ترکیب Distance، Frustum و Occlusion Culling)
 */
export class CullingSystem {
  public readonly frustumCulling: FrustumCulling;
  public readonly occlusionCulling: OcclusionCulling;
  public readonly distanceCulling: DistanceCulling;

  private enabled = true;
  private readonly stats: CullingStats = {
    totalEntities: 0,
    visibleEntities: 0,
    frustumCulled: 0,
    occlusionCulled: 0,
    distanceCulled: 0,
  };

  public constructor() {
    this.frustumCulling = new FrustumCulling();
    this.occlusionCulling = new OcclusionCulling();
    this.distanceCulling = new DistanceCulling();
  }

  public init(): void {
    this.enabled = true;
  }

  /** حذف مرحله‌ای اشیاء دور، خارج از هرم دید و پنهان‌شده پشت موانع */
  public update<T extends CullableEntity>(camera: Camera, entities: readonly T[]): T[] {
    this.stats.totalEntities = entities.length;
    if (!this.enabled) {
      this.stats.visibleEntities = entities.length;
      this.stats.distanceCulled = 0;
      this.stats.frustumCulled = 0;
      this.stats.occlusionCulled = 0;
      return entities.slice();
    }

    const dRes = this.distanceCulling.filter(camera.position, entities);
    const fRes = this.frustumCulling.filter(camera, dRes.visible);
    const oRes = this.occlusionCulling.filter(camera.position, fRes.visible);

    this.stats.distanceCulled = dRes.culled;
    this.stats.frustumCulled = fRes.culled;
    this.stats.occlusionCulled = oRes.culled;
    this.stats.visibleEntities = oRes.visible.length;
    return oRes.visible;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public getCullingStats(): CullingStats {
    return { ...this.stats };
  }

  public dispose(): void {
    this.occlusionCulling.dispose();
  }
}
