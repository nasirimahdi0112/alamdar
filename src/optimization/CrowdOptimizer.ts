import PERFORMANCE_CONFIG from '@/config/performanceConfig';
import type { CrowdEntity } from '@/crowd/CrowdEntity';
import type { Vec3 } from '@/math/Vec3';
import type { OptimizationStats } from './types';

export interface CrowdRenderGroup {
  readonly tier: 'lod0' | 'lod1' | 'lod2' | 'impostor';
  readonly entities: CrowdEntity[];
}

/**
 * بهینه‌ساز جمعیت تا ۱۰,۰۰۰ نفر:
 * AI Throttling (فقط ۱۰٪ در هر فریم)، Distance-based Culling، گروه‌بندی Instancing و Impostor
 */
export class CrowdOptimizer {
  private maxVisible: number = PERFORMANCE_CONFIG.CROWD.MAX_VISIBLE;
  private maxActiveAI: number = PERFORMANCE_CONFIG.CROWD.MAX_ACTIVE_AI;
  private aiUpdateInterval: number = PERFORMANCE_CONFIG.CROWD.AI_UPDATE_INTERVAL;
  private impostorDistance: number = PERFORMANCE_CONFIG.CROWD.IMPOSTOR_DISTANCE;
  private cullDistance: number = PERFORMANCE_CONFIG.CROWD.CULL_DISTANCE;
  private cullingEnabled = true;

  private aiCursor = 0;
  private aiTimer = 0;
  private lastStats: OptimizationStats = {
    totalCrowd: 0,
    visibleCrowd: 0,
    activeAI: 0,
    impostorCount: 0,
    culledCount: 0,
    aiSliceRatio: 0.1,
  };

  public init(): void {
    this.aiCursor = 0;
    this.aiTimer = 0;
  }

  public setLimits(maxVisible: number, maxActiveAI?: number): void {
    this.maxVisible = Math.max(100, Math.min(10000, Math.round(maxVisible)));
    if (maxActiveAI !== undefined) {
      this.maxActiveAI = Math.max(50, Math.min(2500, Math.round(maxActiveAI)));
    }
  }

  public getMaxVisible(): number {
    return this.maxVisible;
  }

  public setCullingEnabled(enabled: boolean): void {
    this.cullingEnabled = enabled;
  }

  /** حذف افراد دورتر از cullDistance و انتخاب حداکثر maxVisible فرد نزدیک‌ترین به دوربین */
  public update(cameraPosition: Vec3, entities: readonly CrowdEntity[]): CrowdEntity[] {
    const cullSq = this.cullDistance * this.cullDistance;
    const impSq = this.impostorDistance * this.impostorDistance;
    const candidates: CrowdEntity[] = [];
    let culled = 0;
    let impostors = 0;

    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      const dx = e.position.x - cameraPosition.x;
      const dz = e.position.z - cameraPosition.z;
      const dSq = dx * dx + dz * dz;
      e.cameraDistSq = dSq;
      if (this.cullingEnabled && dSq > cullSq) {
        culled++;
      } else {
        candidates.push(e);
        if (dSq > impSq) impostors++;
      }
    }

    if (candidates.length > this.maxVisible) {
      candidates.sort((a, b) => a.cameraDistSq - b.cameraDistSq);
      culled += candidates.length - this.maxVisible;
      candidates.length = this.maxVisible;
    }

    this.lastStats = {
      totalCrowd: entities.length,
      visibleCrowd: candidates.length,
      activeAI: Math.min(candidates.length, this.maxActiveAI),
      impostorCount: impostors,
      culledCount: culled,
      aiSliceRatio: 0.1,
    };
    return candidates;
  }

  /**
   * به‌روزرسانی برشی AI: در هر فریم حداکثر ۱۰٪ افراد نزدیک (سقف maxActiveAI) پردازش می‌شوند
   */
  public optimizeAI(entities: readonly CrowdEntity[], dt: number, onTick?: (entity: CrowdEntity) => void): number {
    this.aiTimer += dt;
    if (this.aiTimer < this.aiUpdateInterval * 0.25 || entities.length === 0) return 0;
    this.aiTimer = 0;

    const sliceSize = Math.min(this.maxActiveAI, Math.max(1, Math.ceil(entities.length * 0.1)));
    let processed = 0;
    for (let i = 0; i < sliceSize; i++) {
      const idx = (this.aiCursor + i) % entities.length;
      onTick?.(entities[idx]);
      processed++;
    }
    this.aiCursor = (this.aiCursor + sliceSize) % entities.length;
    return processed;
  }

  /** گروه‌بندی جمعیت به ۴ دسته رندر Instanced و Impostor بر اساس فاصله از دوربین */
  public optimizeRendering(entities: readonly CrowdEntity[]): CrowdRenderGroup[] {
    const lod0: CrowdEntity[] = [];
    const lod1: CrowdEntity[] = [];
    const lod2: CrowdEntity[] = [];
    const impostor: CrowdEntity[] = [];

    const d0Sq = 30 * 30;
    const d1Sq = 80 * 80;
    const d2Sq = this.impostorDistance * this.impostorDistance;

    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (e.cameraDistSq <= d0Sq) lod0.push(e);
      else if (e.cameraDistSq <= d1Sq) lod1.push(e);
      else if (e.cameraDistSq <= d2Sq) lod2.push(e);
      else impostor.push(e);
    }

    return [
      { tier: 'lod0', entities: lod0 },
      { tier: 'lod1', entities: lod1 },
      { tier: 'lod2', entities: lod2 },
      { tier: 'impostor', entities: impostor },
    ];
  }

  public getOptimizationStats(): OptimizationStats {
    return { ...this.lastStats };
  }

  public dispose(): void {
    this.aiCursor = 0;
  }
}
