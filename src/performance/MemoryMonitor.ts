import PERFORMANCE_CONFIG from '@/config/performanceConfig';
import type { MemoryLeak } from './types';

interface PerformanceWithMemory extends Performance {
  readonly memory?: {
    readonly jsHeapSizeLimit: number;
    readonly totalJSHeapSize: number;
    readonly usedJSHeapSize: number;
  };
}

/**
 * مانیتور حافظه: پایش Heap مرورگر، تفکیک تخصیص زیرسیستم‌ها و تشخیص روند صعودی مشکوک به نشت حافظه
 */
export class MemoryMonitor {
  private totalMemoryMB = 512;
  private usedMemoryMB = 64;
  private readonly memoryHistory: number[] = [];
  private readonly allocations: Map<string, number> = new Map();
  private readonly leaks: MemoryLeak[] = [];
  private lastSampleTime = 0;
  private leakCounter = 0;

  public init(): void {
    this.memoryHistory.length = 0;
    this.allocations.clear();
    this.leaks.length = 0;
    this.update(true);
  }

  public setSubsystemAllocation(name: string, megabytes: number): void {
    this.allocations.set(name, Math.max(0, megabytes));
  }

  /** به‌روزرسانی آمار حافظه (حداکثر هر ۵۰۰ میلی‌ثانیه برای جلوگیری از سربار) */
  public update(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastSampleTime < 500) return;
    this.lastSampleTime = now;

    const perf = performance as PerformanceWithMemory;
    if (perf.memory && perf.memory.jsHeapSizeLimit > 0) {
      this.usedMemoryMB = perf.memory.usedJSHeapSize / (1024 * 1024);
      this.totalMemoryMB = Math.min(
        PERFORMANCE_CONFIG.MEMORY.MAX_TEXTURE_MEMORY_MB +
          PERFORMANCE_CONFIG.MEMORY.MAX_GEOMETRY_MEMORY_MB +
          PERFORMANCE_CONFIG.MEMORY.MAX_AUDIO_MEMORY_MB,
        perf.memory.jsHeapSizeLimit / (1024 * 1024)
      );
    } else {
      let sum = 48;
      this.allocations.forEach((mb) => {
        sum += mb;
      });
      this.usedMemoryMB = sum;
      this.totalMemoryMB = 512;
    }

    this.memoryHistory.push(this.usedMemoryMB);
    if (this.memoryHistory.length > 180) {
      this.memoryHistory.shift();
    }
  }

  public getTotalMemory(): number {
    return this.totalMemoryMB;
  }

  public getUsedMemory(): number {
    return this.usedMemoryMB;
  }

  public getFreeMemory(): number {
    return Math.max(0, this.totalMemoryMB - this.usedMemoryMB);
  }

  public getMemoryUsagePercent(): number {
    if (this.totalMemoryMB <= 0) return 0;
    return Math.min(100, (this.usedMemoryMB / this.totalMemoryMB) * 100);
  }

  public getAllocationBreakdown(): Map<string, number> {
    return new Map(this.allocations);
  }

  /** تشخیص افزایش پیوسته و نامتعارف حافظه در ۳۰ نمونه متوالی به عنوان هشدار احتمالی نشت */
  public detectLeaks(): MemoryLeak[] {
    if (this.memoryHistory.length < 30) return this.leaks.slice();
    const recent = this.memoryHistory.slice(-30);
    const startVal = recent[0];
    const endVal = recent[recent.length - 1];
    let rises = 0;
    for (let i = 1; i < recent.length; i++) {
      if (recent[i] > recent[i - 1] + 0.15) rises++;
    }

    if (rises >= 22 && endVal - startVal > 28) {
      const topEntry = this.findLargestAllocation();
      this.leakCounter++;
      this.leaks.push({
        id: `leak_${this.leakCounter}`,
        location: topEntry.name,
        size: Math.round((endVal - startVal) * 10) / 10,
        timestamp: Date.now(),
        stackTrace: `رشد مداوم حافظه (+${(endVal - startVal).toFixed(1)}MB در ۱۵ ثانیه)`,
      });
      if (this.leaks.length > 10) this.leaks.shift();
    }
    return this.leaks.slice();
  }

  public getMemoryHistory(): number[] {
    return this.memoryHistory.slice();
  }

  public dispose(): void {
    this.memoryHistory.length = 0;
    this.allocations.clear();
    this.leaks.length = 0;
  }

  private findLargestAllocation(): { name: string; mb: number } {
    let bestName = 'JS Heap';
    let bestMb = 0;
    this.allocations.forEach((mb, name) => {
      if (mb > bestMb) {
        bestMb = mb;
        bestName = name;
      }
    });
    return { name: bestName, mb: bestMb };
  }
}
