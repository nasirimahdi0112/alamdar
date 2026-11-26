import CITY_CONFIG from '@/config/cityConfig';
import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import type { Resources } from './types';

let taskSeq = 1;

/**
 * وظیفه بازسازی یک بخش آسیب‌دیده از شهر
 */
export class ReconstructionTask {
  public readonly id: string;
  public readonly location: Vec3;
  public readonly type: string;
  public readonly requiredResources: Resources;
  public readonly duration: number;
  public progress = 0;
  public isComplete = false;

  public constructor(location: Vec3, type: string, duration = 90) {
    this.id = `recon_${String(taskSeq++).padStart(4, '0')}`;
    this.location = location.clone();
    this.type = type;
    this.duration = Math.max(15, duration);
    this.requiredResources = {
      materials: 20,
      workers: 5,
      time: this.duration,
    };
  }
}

/**
 * سیستم بازسازی تدریجی شهر (ReconstructionSystem) با مدیریت صف، منابع و پیشرفت لحظه‌ای
 */
export class ReconstructionSystem {
  public readonly reconstructionQueue: ReconstructionTask[] = [];
  public readonly activeTasks: ReconstructionTask[] = [];
  public readonly completedTasks: ReconstructionTask[] = [];
  public readonly resources: Resources = { materials: 120, workers: 30, time: 0 };

  private onTaskCompleted: ((task: ReconstructionTask) => void) | null = null;
  private readonly maxConcurrentTasks = 3;

  public init(): void {
    this.resources.materials = 120;
    this.resources.workers = 30;
  }

  public setOnTaskCompleted(cb: (task: ReconstructionTask) => void): void {
    this.onTaskCompleted = cb;
  }

  /** افزودن پروژه بازسازی جدید به صف یا شروع فوری در صورت وجود ظرفیت و منابع */
  public addTask(location: Vec3, type: string): ReconstructionTask {
    const task = new ReconstructionTask(location, type);
    this.reconstructionQueue.push(task);
    this.promoteQueuedTasks();
    return task;
  }

  /** پیشبرد وظایف بازسازی فعال و تولید منابع مردمی در گذر شب‌ها */
  public update(dt: number): void {
    if (!CITY_CONFIG.RECONSTRUCTION.ENABLED) return;

    this.resources.materials = Math.min(500, this.resources.materials + dt * 0.25);
    this.resources.time += dt;
    this.promoteQueuedTasks();

    for (let i = this.activeTasks.length - 1; i >= 0; i--) {
      const task = this.activeTasks[i];
      const step = (dt / task.duration) * (1 + CITY_CONFIG.RECONSTRUCTION.RATE * 20);
      task.progress = MathUtils.clamp(task.progress + step, 0, 1);
      if (task.progress >= 1) {
        task.isComplete = true;
        this.activeTasks.splice(i, 1);
        this.completedTasks.push(task);
        this.resources.workers += task.requiredResources.workers;
        this.onTaskCompleted?.(task);
      }
    }
  }

  public getActiveTasks(): ReconstructionTask[] {
    return [...this.activeTasks];
  }

  public getCompletedTasks(): ReconstructionTask[] {
    return [...this.completedTasks];
  }

  public getProgress(): number {
    const total = this.activeTasks.length + this.completedTasks.length + this.reconstructionQueue.length;
    if (total === 0) return 1;
    let sum = this.completedTasks.length;
    for (const task of this.activeTasks) {
      sum += task.progress;
    }
    return MathUtils.clamp(sum / total, 0, 1);
  }

  public dispose(): void {
    this.reconstructionQueue.length = 0;
    this.activeTasks.length = 0;
    this.completedTasks.length = 0;
    this.onTaskCompleted = null;
  }

  private promoteQueuedTasks(): void {
    while (this.activeTasks.length < this.maxConcurrentTasks && this.reconstructionQueue.length > 0) {
      const next = this.reconstructionQueue[0];
      if (
        this.resources.materials < next.requiredResources.materials ||
        this.resources.workers < next.requiredResources.workers
      ) {
        break;
      }
      this.reconstructionQueue.shift();
      this.resources.materials -= next.requiredResources.materials;
      this.resources.workers -= next.requiredResources.workers;
      this.activeTasks.push(next);
    }
  }
}
