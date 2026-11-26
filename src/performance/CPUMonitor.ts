import type { LongTask } from './types';

/**
 * مانیتور CPU: برآورد بار رشته اصلی، تعداد هسته‌ها و ثبت وظایف طولانی (Long Tasks بالای ۵۰ms)
 */
export class CPUMonitor {
  private cpuUsage = 20;
  private coreCount = 4;
  private readonly threadUsage: number[] = [];
  private readonly longTasks: LongTask[] = [];
  private readonly taskSamples: number[] = [];

  public init(): void {
    this.coreCount = Math.max(1, navigator.hardwareConcurrency ?? 4);
    this.threadUsage.length = 0;
    for (let i = 0; i < this.coreCount; i++) {
      this.threadUsage.push(0);
    }
    this.longTasks.length = 0;
    this.taskSamples.length = 0;
  }

  /** به‌روزرسانی برآورد مصرف CPU بر اساس زمان پردازش منطق + فیزیک در فریم جاری */
  public update(cpuFrameMs: number, frameBudgetMs = 16.67): void {
    const safeMs = Math.max(0.1, cpuFrameMs);
    const instantUsage = Math.min(100, (safeMs / Math.max(1, frameBudgetMs)) * 100);
    this.cpuUsage = this.cpuUsage * 0.88 + instantUsage * 0.12;

    this.taskSamples.push(safeMs);
    if (this.taskSamples.length > 120) this.taskSamples.shift();

    if (this.threadUsage.length > 0) {
      this.threadUsage[0] = this.cpuUsage;
      for (let i = 1; i < this.threadUsage.length; i++) {
        this.threadUsage[i] = Math.min(100, this.cpuUsage * (0.35 + (i % 3) * 0.08));
      }
    }

    if (safeMs > 50) {
      this.longTasks.push({
        timestamp: Date.now(),
        duration: Math.round(safeMs * 10) / 10,
        stackTrace: 'MainThreadFrameSpike',
      });
      if (this.longTasks.length > 20) this.longTasks.shift();
    }
  }

  public getCPUUsage(): number {
    return this.cpuUsage;
  }

  public getCoreCount(): number {
    return this.coreCount;
  }

  public getThreadUsage(): number[] {
    return this.threadUsage.slice();
  }

  public getLongTasks(): LongTask[] {
    return this.longTasks.slice();
  }

  public getAverageTaskTime(): number {
    if (this.taskSamples.length === 0) return 0;
    let sum = 0;
    for (let i = 0; i < this.taskSamples.length; i++) sum += this.taskSamples[i];
    return sum / this.taskSamples.length;
  }

  public dispose(): void {
    this.threadUsage.length = 0;
    this.longTasks.length = 0;
    this.taskSamples.length = 0;
  }
}
