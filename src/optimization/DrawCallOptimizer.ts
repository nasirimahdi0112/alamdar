import { BatchRenderer } from './BatchRenderer';
import { InstancingOptimizer } from './InstancingOptimizer';
import type { InstancedGroup, RenderBatch, RenderItem } from './types';

/**
 * بهینه‌ساز فراخوانی‌های رندر (Draw Calls):
 * مرتب‌سازی بر اساس متریال، ادغام هندسه‌های هم‌متریال، اجرای BatchRenderer و پایش Instancing
 */
export class DrawCallOptimizer {
  public readonly batches: Map<string, RenderBatch> = new Map();
  public readonly instancedObjects: Map<string, InstancedGroup> = new Map();
  public readonly batchRenderer = new BatchRenderer();
  public readonly instancingOptimizer = new InstancingOptimizer();
  public materialSort = true;

  private lastInputCount = 0;
  private lastBatchCount = 0;
  private lastTotalTriangles = 0;

  public init(): void {
    this.batches.clear();
    this.instancedObjects.clear();
  }

  /** تبدیل فهرست آیتم‌های رندر به کمترین تعداد دسته (RenderBatch) با مرتب‌سازی متریال */
  public optimize(renderList: readonly RenderItem[]): RenderBatch[] {
    this.batches.clear();
    this.instancedObjects.clear();
    this.lastInputCount = renderList.length;
    this.lastTotalTriangles = 0;

    const sorted = this.materialSort
      ? renderList.slice().sort((a, b) => {
          const matCmp = a.materialKey.localeCompare(b.materialKey);
          if (matCmp !== 0) return matCmp;
          return a.distanceSq - b.distanceSq;
        })
      : renderList;

    const buckets = new Map<string, RenderItem[]>();
    for (let i = 0; i < sorted.length; i++) {
      const item = sorted[i];
      const key = `${item.materialKey}::${item.geometryKey}`;
      let list = buckets.get(key);
      if (!list) {
        list = [];
        buckets.set(key, list);
      }
      list.push(item);
    }

    const result: RenderBatch[] = [];
    let packedInstances = 0;
    buckets.forEach((items, key) => {
      let totalVertices = 0;
      let totalIndices = 0;
      let anyInstanced = items.length > 1;
      for (let i = 0; i < items.length; i++) {
        totalVertices += items[i].vertexCount;
        totalIndices += items[i].indexCount;
        if (items[i].instanced) anyInstanced = true;
      }
      const totalTriangles = Math.floor(totalIndices / 3);
      this.lastTotalTriangles += totalTriangles;

      const batch: RenderBatch = {
        materialKey: items[0].materialKey,
        geometryKey: items[0].geometryKey,
        items,
        totalVertices,
        totalTriangles,
        isInstanced: anyInstanced,
      };
      this.batches.set(key, batch);
      if (anyInstanced) {
        this.instancedObjects.set(key, { key, count: items.length, items });
        packedInstances += items.length;
      }
      result.push(batch);
    });

    this.batchRenderer.submitBatches(result);
    this.instancingOptimizer.recordPackedCount(packedInstances);
    this.lastBatchCount = result.length;
    return result;
  }

  public getBatchCount(): number {
    return this.lastBatchCount;
  }

  public getTotalTriangles(): number {
    return this.lastTotalTriangles;
  }

  /** درصد کاهش فراخوانی‌های رندر نسبت به حالت بدون ادغام */
  public getDrawCallReduction(): number {
    if (this.lastInputCount <= 0) return 0;
    return Math.max(0, ((this.lastInputCount - this.lastBatchCount) / this.lastInputCount) * 100);
  }

  public dispose(): void {
    this.batches.clear();
    this.instancedObjects.clear();
    this.instancingOptimizer.dispose();
  }
}
