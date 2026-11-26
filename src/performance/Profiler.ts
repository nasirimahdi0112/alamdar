import PERFORMANCE_CONFIG from '@/config/performanceConfig';

/**
 * اطلاعات اندازه‌گیری زمانی یک بخش پروفایل‌شده (update، physics، ai، render و...)
 */
export class ProfileSection {
  public readonly name: string;
  public startTime = 0;
  public endTime = 0;
  public duration = 0;
  public calls = 0;
  public totalDuration = 0;
  public avgDuration = 0;
  public maxDuration = 0;
  public minDuration = Number.POSITIVE_INFINITY;
  public readonly children: ProfileSection[] = [];

  public constructor(name: string) {
    this.name = name;
  }

  public record(elapsed: number): void {
    this.duration = elapsed;
    this.calls++;
    this.totalDuration += elapsed;
    this.avgDuration = this.totalDuration / this.calls;
    if (elapsed > this.maxDuration) this.maxDuration = elapsed;
    if (elapsed < this.minDuration) this.minDuration = elapsed;
  }

  public reset(): void {
    this.startTime = 0;
    this.endTime = 0;
    this.duration = 0;
    this.calls = 0;
    this.totalDuration = 0;
    this.avgDuration = 0;
    this.maxDuration = 0;
    this.minDuration = Number.POSITIVE_INFINITY;
  }
}

/**
 * پروفایلر سبک (< ۰.۲ میلی‌ثانیه سربار) برای اندازه‌گیری زمان فریم و تفکیک بخش‌های موتور بازی
 */
export class Profiler {
  public readonly sections: Map<string, ProfileSection> = new Map();
  private readonly frameHistory: number[] = [];
  private readonly maxHistorySize: number;
  private enabled: boolean = PERFORMANCE_CONFIG.PROFILING.ENABLED;

  private frameStartTime = 0;
  private lastFrameEndTime = 0;
  private lastFrameTime = 16.67;
  private lastWorkTime = 2.0;
  private smoothedFPS = 60;
  private readonly activeStack: ProfileSection[] = [];

  public constructor(maxHistorySize = PERFORMANCE_CONFIG.PROFILING.HISTORY_SIZE) {
    this.maxHistorySize = Math.max(30, maxHistorySize);
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public beginFrame(): void {
    this.frameStartTime = performance.now();
    this.activeStack.length = 0;
  }

  public endFrame(): void {
    const now = performance.now();
    this.lastWorkTime = Math.max(0.1, now - this.frameStartTime);
    const intervalMs = this.lastFrameEndTime > 0 ? Math.min(250, Math.max(4, now - this.lastFrameEndTime)) : 16.67;
    this.lastFrameEndTime = now;

    this.lastFrameTime = intervalMs;
    const instantFps = Math.min(240, 1000 / intervalMs);
    this.smoothedFPS = this.smoothedFPS * 0.9 + instantFps * 0.1;

    this.frameHistory.push(intervalMs);
    if (this.frameHistory.length > this.maxHistorySize) {
      this.frameHistory.shift();
    }
  }

  public getWorkTime(): number {
    return this.lastWorkTime;
  }

  /** شروع اندازه‌گیری یک بخش مشخص (در حالت غیردیباگ تقریباً صفر هزینه دارد) */
  public beginSection(name: string): void {
    if (!this.enabled) return;
    let sec = this.sections.get(name);
    if (!sec) {
      sec = new ProfileSection(name);
      this.sections.set(name, sec);
    }
    const parent = this.activeStack.length > 0 ? this.activeStack[this.activeStack.length - 1] : null;
    if (parent && !parent.children.includes(sec)) {
      parent.children.push(sec);
    }
    sec.startTime = performance.now();
    this.activeStack.push(sec);
  }

  /** پایان اندازه‌گیری بخش جاری */
  public endSection(name: string): void {
    if (!this.enabled) return;
    const sec = this.sections.get(name);
    if (!sec) return;
    sec.endTime = performance.now();
    sec.record(Math.max(0, sec.endTime - sec.startTime));
    if (this.activeStack.length > 0 && this.activeStack[this.activeStack.length - 1] === sec) {
      this.activeStack.pop();
    }
  }

  public getSection(name: string): ProfileSection | null {
    return this.sections.get(name) ?? null;
  }

  public getFrameTime(): number {
    return this.lastFrameTime;
  }

  public getFPS(): number {
    return this.smoothedFPS;
  }

  public getAverageFrameTime(): number {
    if (this.frameHistory.length === 0) return this.lastFrameTime;
    let sum = 0;
    for (let i = 0; i < this.frameHistory.length; i++) sum += this.frameHistory[i];
    return sum / this.frameHistory.length;
  }

  public getWorstFrameTime(): number {
    let worst = 0;
    for (let i = 0; i < this.frameHistory.length; i++) {
      if (this.frameHistory[i] > worst) worst = this.frameHistory[i];
    }
    return worst;
  }

  public getHistory(): number[] {
    return this.frameHistory.slice();
  }

  public reset(): void {
    this.frameHistory.length = 0;
    this.sections.forEach((s) => s.reset());
  }

  public dispose(): void {
    this.sections.clear();
    this.frameHistory.length = 0;
    this.activeStack.length = 0;
  }
}
