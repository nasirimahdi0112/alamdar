import type { AudioOptimizer } from '@/optimization/AudioOptimizer';

/**
 * گزارش دیباگ صدا: تعداد کانال‌های فعال، صداهای حذف‌شده در فاصله و آمار Voice Stealing
 */
export class DebugAudio {
  private optimizer: AudioOptimizer | null = null;

  public bind(optimizer: AudioOptimizer): void {
    this.optimizer = optimizer;
  }

  public getSummary(): string {
    if (!this.optimizer) return 'صدا: متصل نیست';
    const s = this.optimizer.getStats();
    return `صدا: کانال ${s.active}/${s.max} | حذف فاصله: ${s.culled} | جایگزینی اولویت: ${s.stolen}`;
  }

  public dispose(): void {
    this.optimizer = null;
  }
}
