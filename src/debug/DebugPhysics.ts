import type { PhysicsOptimizer } from '@/optimization/PhysicsOptimizer';

/**
 * گزارش دیباگ فیزیک: نرخ گام ثابت، وضعیت خواب اشیاء و زمان پردازش فیزیک
 */
export class DebugPhysics {
  private optimizer: PhysicsOptimizer | null = null;

  public bind(optimizer: PhysicsOptimizer): void {
    this.optimizer = optimizer;
  }

  public getSummary(physicsMs: number): string {
    const stepHz = this.optimizer ? Math.round(1 / this.optimizer.getFixedTimestep()) : 120;
    const active = this.optimizer?.getActiveBodies() ?? 1;
    const sleep = this.optimizer?.getSleepingBodies() ?? 0;
    return `فیزیک: ${physicsMs.toFixed(2)}ms | ${stepHz}Hz | فعال: ${active} | خواب: ${sleep}`;
  }

  public dispose(): void {
    this.optimizer = null;
  }
}
