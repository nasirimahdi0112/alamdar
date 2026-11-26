/**
 * محدودکننده فریم‌ریت برای کنترل مصرف انرژی و پایداری زمان فریم
 */
export class FrameLimiter {
  private targetFPS: number;
  private enabled = false;
  private frameInterval: number;
  private lastFrameTime = 0;

  public constructor(targetFPS = 60) {
    this.targetFPS = Math.max(0, targetFPS);
    this.frameInterval = this.targetFPS > 0 ? 1000 / this.targetFPS : 0;
  }

  public init(): void {
    this.lastFrameTime = performance.now();
  }

  /** بررسی اینکه آیا زمان رندر فریم بعدی فرا رسیده است */
  public update(timestamp: number): boolean {
    if (!this.enabled || this.targetFPS <= 0) {
      this.lastFrameTime = timestamp;
      return true;
    }
    const elapsed = timestamp - this.lastFrameTime;
    if (elapsed + 0.5 >= this.frameInterval) {
      this.lastFrameTime = timestamp - (elapsed % this.frameInterval);
      return true;
    }
    return false;
  }

  public setTargetFPS(fps: number): void {
    this.targetFPS = Math.max(0, Math.min(240, Math.round(fps)));
    this.frameInterval = this.targetFPS > 0 ? 1000 / this.targetFPS : 0;
    this.enabled = this.targetFPS > 0 && this.targetFPS < 144;
  }

  public getTargetFPS(): number {
    return this.targetFPS;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public dispose(): void {
    this.enabled = false;
  }
}
