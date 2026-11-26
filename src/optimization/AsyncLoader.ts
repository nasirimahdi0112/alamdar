import PERFORMANCE_CONFIG from '@/config/performanceConfig';
import type { LoadRequest } from './types';

/**
 * بارگذار ناهمزمان با صف اولویت‌دار و سقف بارگذاری همزمان (حداکثر ۴ مورد همزمان)
 */
export class AsyncLoader {
  private readonly queue: LoadRequest<unknown>[] = [];
  private activeLoads = 0;
  private readonly maxConcurrent: number;
  private readonly priorityLevels = PERFORMANCE_CONFIG.LOADING.PRIORITY_LEVELS;
  private totalEnqueued = 0;
  private totalCompleted = 0;

  public constructor(maxConcurrent: number = PERFORMANCE_CONFIG.LOADING.MAX_CONCURRENT_LOADS) {
    this.maxConcurrent = Math.max(1, Math.min(16, Math.round(maxConcurrent)));
  }

  public init(): void {
    this.queue.length = 0;
    this.activeLoads = 0;
    this.totalEnqueued = 0;
    this.totalCompleted = 0;
  }

  /** افزودن یک منبع به صف بارگذاری با اولویت ۱ (کم) تا ۵ (فوری) */
  public load<T = unknown>(url: string, priority = 3, loader?: () => Promise<T>): Promise<T> {
    const clampedPriority = Math.max(1, Math.min(this.priorityLevels, Math.round(priority)));
    this.totalEnqueued++;

    return new Promise<T>((resolve, reject) => {
      const req: LoadRequest<T> = {
        url,
        priority: clampedPriority,
        loader,
        resolve,
        reject,
        cancelled: false,
      };
      this.queue.push(req as LoadRequest<unknown>);
      this.queue.sort((a, b) => b.priority - a.priority);
      this.update();
    });
  }

  /** پردازش صف اولویت و شروع بارگذاری‌های جدید تا سقف maxConcurrent */
  public update(): void {
    while (this.activeLoads < this.maxConcurrent && this.queue.length > 0) {
      const next = this.queue.shift()!;
      if (next.cancelled) {
        this.totalCompleted++;
        continue;
      }
      this.activeLoads++;
      const runTask = next.loader
        ? next.loader()
        : fetch(next.url).then(async (res) => {
            if (!res.ok) throw new Error(`خطای بارگذاری ${next.url}: ${res.status}`);
            return res.arrayBuffer();
          });

      void runTask
        .then((result) => {
          if (!next.cancelled) next.resolve(result);
        })
        .catch((err: unknown) => {
          if (!next.cancelled) next.reject(err);
        })
        .finally(() => {
          this.activeLoads = Math.max(0, this.activeLoads - 1);
          this.totalCompleted++;
          this.update();
        });
    }
  }

  public getProgress(): number {
    if (this.totalEnqueued === 0) return 1;
    return Math.min(1, this.totalCompleted / this.totalEnqueued);
  }

  public getActiveLoads(): number {
    return this.activeLoads;
  }

  public getQueueSize(): number {
    return this.queue.length;
  }

  public cancel(url: string): void {
    for (let i = 0; i < this.queue.length; i++) {
      if (this.queue[i].url === url) {
        this.queue[i].cancelled = true;
      }
    }
  }

  public dispose(): void {
    for (let i = 0; i < this.queue.length; i++) {
      this.queue[i].cancelled = true;
    }
    this.queue.length = 0;
    this.activeLoads = 0;
  }
}
