import type { CrowdOptimizer } from '@/optimization/CrowdOptimizer';

/**
 * گزارش دیباگ جمعیت: تعداد کل، قابل مشاهده، AI فعال، Impostorها و افراد حذف‌شده
 */
export class DebugCrowd {
  private optimizer: CrowdOptimizer | null = null;

  public bind(optimizer: CrowdOptimizer): void {
    this.optimizer = optimizer;
  }

  public getSummary(): string {
    if (!this.optimizer) return 'جمعیت: متصل نیست';
    const s = this.optimizer.getOptimizationStats();
    return `جمعیت: ${s.visibleCrowd}/${s.totalCrowd} | AI فعال: ${s.activeAI} | Impostor: ${s.impostorCount} | حذف: ${s.culledCount}`;
  }

  public dispose(): void {
    this.optimizer = null;
  }
}
