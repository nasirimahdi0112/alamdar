import PERFORMANCE_CONFIG from '@/config/performanceConfig';
import type { Vec3 } from '@/math/Vec3';
import { LevelOfDetail } from './LevelOfDetail';
import type { LODLevel } from './types';

interface TrackedLODEntry {
  readonly id: string;
  position: Vec3;
  readonly customLevels?: readonly LODLevel[];
}

/**
 * مدیر متمرکز LOD اشیاء صحنه با به‌روزرسانی بهینه هر ۰.۵ ثانیه و پشتیبانی از LOD Bias پویا
 */
export class LODManager {
  public readonly lodLevels: Map<string, LODLevel[]> = new Map();
  private readonly trackedEntities: Map<string, TrackedLODEntry> = new Map();
  private readonly activeLODs: Map<string, number> = new Map();
  private readonly defaultEvaluator: LevelOfDetail = new LevelOfDetail();

  private updateInterval = PERFORMANCE_CONFIG.LOD.UPDATE_INTERVAL;
  private lastUpdateTime = -1;
  private lodBias = 1.0;

  public init(): void {
    this.lastUpdateTime = -1;
  }

  /** ثبت یک موجودیت برای پایش خودکار سطح جزئیات */
  public registerEntity(id: string, position: Vec3, levels?: LODLevel[]): void {
    this.trackedEntities.set(id, { id, position, customLevels: levels });
    if (levels) this.lodLevels.set(id, levels);
    if (!this.activeLODs.has(id)) this.activeLODs.set(id, 0);
  }

  public unregisterEntity(id: string): void {
    this.trackedEntities.delete(id);
    this.lodLevels.delete(id);
    this.activeLODs.delete(id);
  }

  /** به‌روزرسانی فاصله اشیاء و انتخاب سطح LOD مناسب (محدود به هر ۰.۵ ثانیه) */
  public update(cameraPosition: Vec3, force = false): void {
    const now = performance.now() * 0.001;
    if (!force && this.lastUpdateTime >= 0 && now - this.lastUpdateTime < this.updateInterval) {
      return;
    }
    this.lastUpdateTime = now;

    this.trackedEntities.forEach((entry, id) => {
      const dx = entry.position.x - cameraPosition.x;
      const dy = entry.position.y - cameraPosition.y;
      const dz = entry.position.z - cameraPosition.z;
      const dist = Math.hypot(dx, dy, dz);

      if (entry.customLevels && entry.customLevels.length > 0) {
        const effDist = dist / Math.max(0.25, this.lodBias);
        let chosen = entry.customLevels[entry.customLevels.length - 1].level;
        for (let i = 0; i < entry.customLevels.length; i++) {
          if (effDist <= entry.customLevels[i].maxDistance) {
            chosen = entry.customLevels[i].level;
            break;
          }
        }
        this.activeLODs.set(id, chosen);
      } else {
        this.activeLODs.set(id, this.defaultEvaluator.evaluate(dist, this.lodBias));
      }
    });
  }

  public getLODLevel(entityId: string): number {
    return this.activeLODs.get(entityId) ?? 0;
  }

  public setLODBias(bias: number): void {
    this.lodBias = Math.max(0.3, Math.min(2.0, bias));
    this.lastUpdateTime = -1;
  }

  public getLODBias(): number {
    return this.lodBias;
  }

  /** آمار تعداد اشیاء در هر سطح LOD برای پروفایلر و دیباگ */
  public getLODStats(): Map<number, number> {
    const stats = new Map<number, number>([
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
    ]);
    this.activeLODs.forEach((lvl) => {
      stats.set(lvl, (stats.get(lvl) ?? 0) + 1);
    });
    return stats;
  }

  public dispose(): void {
    this.trackedEntities.clear();
    this.lodLevels.clear();
    this.activeLODs.clear();
  }
}
