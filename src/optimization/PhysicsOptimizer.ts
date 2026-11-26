/**
 * بهینه‌ساز فیزیک: گام زمانی ثابت (Fixed Timestep)، محدودسازی Sub-step و مدیریت خواب اشیاء بی‌حرکت
 */
export class PhysicsOptimizer {
  private fixedTimestep: number;
  private maxSubSteps: number;
  private sleepThreshold: number;
  private accumulator = 0;
  private activeBodies = 1;
  private sleepingBodies = 0;
  private lowMotionTimer = 0;
  private isSleeping = false;

  public constructor(fixedTimestep = 1 / 120, maxSubSteps = 4, sleepThreshold = 0.012) {
    this.fixedTimestep = fixedTimestep;
    this.maxSubSteps = maxSubSteps;
    this.sleepThreshold = sleepThreshold;
  }

  public init(): void {
    this.accumulator = 0;
    this.lowMotionTimer = 0;
    this.isSleeping = false;
  }

  /**
   * محاسبه تعداد گام‌های ایمن فیزیک برای جلوگیری از مارپیچ مرگ (Spiral of Death)
   * و بررسی وضعیت خواب هنگام سکون کامل
   */
  public update(dt: number, averageVelocity = 1.0): number {
    const clampedDt = Math.min(Math.max(dt, 0), 0.05);
    if (averageVelocity < this.sleepThreshold) {
      this.lowMotionTimer += clampedDt;
      if (this.lowMotionTimer > 1.5) {
        this.isSleeping = true;
        this.activeBodies = 0;
        this.sleepingBodies = 1;
        return 0;
      }
    } else {
      this.lowMotionTimer = 0;
      this.isSleeping = false;
      this.activeBodies = 1;
      this.sleepingBodies = 0;
    }

    this.accumulator += clampedDt;
    let steps = 0;
    while (this.accumulator >= this.fixedTimestep && steps < this.maxSubSteps) {
      this.accumulator -= this.fixedTimestep;
      steps++;
    }
    if (steps === this.maxSubSteps && this.accumulator > this.fixedTimestep) {
      this.accumulator = 0;
    }
    return steps;
  }

  public wake(): void {
    this.isSleeping = false;
    this.lowMotionTimer = 0;
    this.activeBodies = 1;
    this.sleepingBodies = 0;
  }

  public isBodySleeping(): boolean {
    return this.isSleeping;
  }

  public setSleepThreshold(threshold: number): void {
    this.sleepThreshold = Math.max(0.001, threshold);
  }

  public setFixedTimestep(timestep: number): void {
    this.fixedTimestep = Math.max(1 / 240, Math.min(1 / 30, timestep));
  }

  public getFixedTimestep(): number {
    return this.fixedTimestep;
  }

  public getActiveBodies(): number {
    return this.activeBodies;
  }

  public getSleepingBodies(): number {
    return this.sleepingBodies;
  }

  public dispose(): void {
    this.accumulator = 0;
  }
}
