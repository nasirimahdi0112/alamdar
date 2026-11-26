import PERFORMANCE_CONFIG from '@/config/performanceConfig';
import type { LODLevel } from './types';

/**
 * تعریف استاندارد سطوح جزئیات (LOD 0 تا LOD 4) و محاسبه انتقال نرم بین سطوح
 */
export class LevelOfDetail {
  public readonly levels: readonly LODLevel[];
  private transitionSpeed: number;

  public constructor(customLevels?: readonly LODLevel[]) {
    this.transitionSpeed = PERFORMANCE_CONFIG.LOD.TRANSITION_SPEED;
    this.levels = customLevels ?? [
      { level: 0, maxDistance: PERFORMANCE_CONFIG.LOD.HIGH_DETAIL_DISTANCE, triangleRatio: 1.0, label: 'جزئیات کامل' },
      { level: 1, maxDistance: PERFORMANCE_CONFIG.LOD.MEDIUM_DETAIL_DISTANCE, triangleRatio: 0.55, label: 'جزئیات متوسط' },
      { level: 2, maxDistance: PERFORMANCE_CONFIG.LOD.LOW_DETAIL_DISTANCE, triangleRatio: 0.25, label: 'جزئیات ساده' },
      { level: 3, maxDistance: PERFORMANCE_CONFIG.LOD.IMPOSTOR_DISTANCE, triangleRatio: 0.05, label: 'ایمپاستر' },
      { level: 4, maxDistance: PERFORMANCE_CONFIG.LOD.CULL_DISTANCE, triangleRatio: 0.0, label: 'حذف‌شده' },
    ];
  }

  /** تعیین سطح LOD مناسب بر اساس فاصله از دوربین و ضریب lodBias */
  public evaluate(distance: number, lodBias = 1.0): number {
    const safeBias = Math.max(0.25, lodBias);
    const effectiveDist = distance / safeBias;
    for (let i = 0; i < this.levels.length; i++) {
      if (effectiveDist <= this.levels[i].maxDistance) {
        return this.levels[i].level;
      }
    }
    return this.levels[this.levels.length - 1]?.level ?? 4;
  }

  /** ضریب انتقال نرم (۰ تا ۱) برای جلوگیری از پرش ناگهانی بین سطوح LOD */
  public computeTransitionAlpha(current: number, target: number, dt: number): number {
    const step = Math.min(1, dt * this.transitionSpeed);
    return current + (target - current) * step;
  }

  public getTriangleRatio(level: number): number {
    return this.levels[level]?.triangleRatio ?? 0;
  }
}
