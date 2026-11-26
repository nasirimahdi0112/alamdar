import type { PriorityLoader } from './PriorityLoader';
import type { PriorityLoadTask } from './types';

/**
 * پیش‌بارگذار هوشمند منابع ضروری پیش از ورود به صحنه و منابع آینده در زمان‌های بیکاری
 */
export class Preloader {
  private readonly priorityLoader: PriorityLoader;
  private readonly preloadedIds: Set<string> = new Set();

  public constructor(priorityLoader: PriorityLoader) {
    this.priorityLoader = priorityLoader;
  }

  public async preloadBatch(tasks: readonly PriorityLoadTask[]): Promise<void> {
    for (let i = 0; i < tasks.length; i++) {
      const t = tasks[i];
      if (this.preloadedIds.has(t.id)) continue;
      this.preloadedIds.add(t.id);
      this.priorityLoader.enqueue(t);
    }
    await this.priorityLoader.flushAll();
  }

  public isPreloaded(id: string): boolean {
    return this.preloadedIds.has(id);
  }

  public dispose(): void {
    this.preloadedIds.clear();
  }
}
