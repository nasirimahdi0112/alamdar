import type { PerformanceStats } from '@/performance/PerformanceStats';

/**
 * گزارش دیباگ رندرر: تعداد Draw Callها، مثلث‌ها، رئوس، تکسچرها و بافرهای فعال
 */
export class DebugRenderer {
  public wireframeHint = false;

  public getSummary(stats: PerformanceStats): string {
    const triK = (stats.triangles / 1000).toFixed(1);
    return `DrawCalls: ${stats.drawCalls} | Tris: ${triK}K | Verts: ${stats.vertices} | Tex: ${stats.textures} | Buf: ${stats.buffers}`;
  }

  public toggleWireframeHint(): boolean {
    this.wireframeHint = !this.wireframeHint;
    return this.wireframeHint;
  }

  public dispose(): void {
    this.wireframeHint = false;
  }
}
