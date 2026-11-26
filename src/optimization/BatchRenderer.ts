import type { RenderBatch } from './types';

/**
 * اجراکننده دسته‌های رندر ادغام‌شده با آمار دقیق فراخوانی‌ها و مثلث‌ها در هر فریم
 */
export class BatchRenderer {
  private lastDrawCalls = 0;
  private lastTriangles = 0;
  private lastVertices = 0;

  /** ثبت اجرای دسته‌های رندر و محاسبه هزینه هندسی فریم */
  public submitBatches(
    batches: readonly RenderBatch[],
    executeBatch?: (batch: RenderBatch) => void
  ): { drawCalls: number; triangles: number; vertices: number } {
    this.lastDrawCalls = batches.length;
    let tris = 0;
    let verts = 0;
    for (let i = 0; i < batches.length; i++) {
      const b = batches[i];
      tris += b.totalTriangles;
      verts += b.totalVertices;
      executeBatch?.(b);
    }
    this.lastTriangles = tris;
    this.lastVertices = verts;
    return { drawCalls: this.lastDrawCalls, triangles: this.lastTriangles, vertices: this.lastVertices };
  }

  public getLastMetrics(): { drawCalls: number; triangles: number; vertices: number } {
    return { drawCalls: this.lastDrawCalls, triangles: this.lastTriangles, vertices: this.lastVertices };
  }
}
