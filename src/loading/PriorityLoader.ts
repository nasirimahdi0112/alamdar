import type { AssetLoader } from './AssetLoader';
import type { LoadingProgress } from './LoadingProgress';
import type { PriorityLoadTask } from './types';

/**
 * صف بارگذاری ۵ سطحی اولویت‌دار: منابع حیاتی در بالاترین اولویت و منابع تزئینی در پس‌زمینه
 */
export class PriorityLoader {
  private readonly loader: AssetLoader;
  private readonly progress: LoadingProgress;
  private readonly tasks: PriorityLoadTask[] = [];
  private running = false;

  public constructor(loader: AssetLoader, progress: LoadingProgress) {
    this.loader = loader;
    this.progress = progress;
  }

  public enqueue(task: PriorityLoadTask): void {
    this.tasks.push(task);
    this.tasks.sort((a, b) => b.priority - a.priority);
    this.progress.addTotal(1);
  }

  public async flushAll(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      while (this.tasks.length > 0) {
        const batch = this.tasks.splice(0, 4);
        await Promise.all(
          batch.map(async (t) => {
            try {
              await this.loader.loadAsset(t.id, t.url, t.kind, t.priority, t.estimatedBytes, t.loader);
            } finally {
              this.progress.markLoaded(`بارگذاری ${t.id}`);
            }
          })
        );
      }
    } finally {
      this.running = false;
    }
  }

  public getPendingCount(): number {
    return this.tasks.length;
  }

  public dispose(): void {
    this.tasks.length = 0;
  }
}
