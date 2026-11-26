import { LoopState } from '@/config/types';
import { Time } from './Time';

export type FixedUpdateCallback = (fixedDt: number) => void;
export type RenderCallback = (alpha: number, time: Time) => void;

/**
 * حلقه اصلی موتور با گام ثابت ۱۲۰ هرتز برای فیزیک و گام متغیر برای رندر
 */
export class GameLoop {
  private readonly updateFn: FixedUpdateCallback;
  private readonly renderFn: RenderCallback;
  private readonly time: Time;
  private readonly maxSubSteps = 8;

  private state: LoopState = LoopState.STOPPED;
  private rafId: number | null = null;
  private accumulator = 0;
  private pausedByVisibility = false;
  private frameLimiter: ((timestamp: number) => boolean) | null = null;

  private readonly boundTick: (timestamp: number) => void;
  private readonly boundVisibilityChange: () => void;

  public constructor(updateFn: FixedUpdateCallback, renderFn: RenderCallback, time?: Time) {
    this.updateFn = updateFn;
    this.renderFn = renderFn;
    this.time = time ?? new Time();

    this.boundTick = this.tick.bind(this);
    this.boundVisibilityChange = this.handleVisibilityChange.bind(this);
  }

  /** دریافت وضعیت فعلی حلقه */
  public getState(): LoopState {
    return this.state;
  }

  /** دریافت آبجکت زمان موتور */
  public getTime(): Time {
    return this.time;
  }

  /** اتصال محدودکننده فریم‌ریت (FrameLimiter) به حلقه اصلی رندر */
  public setFrameLimiter(limiter: ((timestamp: number) => boolean) | null): void {
    this.frameLimiter = limiter;
  }

  /** آغاز حلقه اصلی بازی */
  public start(): void {
    if (this.state === LoopState.RUNNING) {
      return;
    }

    this.state = LoopState.RUNNING;
    this.accumulator = 0;
    this.time.resetLastTimestamp();
    document.addEventListener('visibilitychange', this.boundVisibilityChange);
    this.rafId = window.requestAnimationFrame(this.boundTick);
  }

  /** توقف کامل حلقه و آزادسازی شنونده‌ها */
  public stop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    document.removeEventListener('visibilitychange', this.boundVisibilityChange);
    this.state = LoopState.STOPPED;
    this.pausedByVisibility = false;
    this.accumulator = 0;
  }

  /** معلق کردن موقت حلقه */
  public pause(): void {
    if (this.state !== LoopState.RUNNING) {
      return;
    }
    this.state = LoopState.PAUSED;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  /** ادامه حلقه پس از حالت معلق */
  public resume(): void {
    if (this.state !== LoopState.PAUSED) {
      return;
    }
    this.state = LoopState.RUNNING;
    this.time.resetLastTimestamp();
    this.accumulator = 0;
    this.rafId = window.requestAnimationFrame(this.boundTick);
  }

  /** مدیریت خودکار پنهان شدن یا بازگشت تب مرورگر */
  private handleVisibilityChange(): void {
    if (document.hidden) {
      if (this.state === LoopState.RUNNING) {
        this.pausedByVisibility = true;
        this.pause();
      }
    } else if (this.pausedByVisibility) {
      this.pausedByVisibility = false;
      this.resume();
    }
  }

  /** تیک فریم در requestAnimationFrame */
  private tick(timestamp: number): void {
    if (this.state !== LoopState.RUNNING) {
      return;
    }

    if (this.frameLimiter && !this.frameLimiter(timestamp)) {
      this.rafId = window.requestAnimationFrame(this.boundTick);
      return;
    }

    this.time.update(timestamp);
    this.accumulator += this.time.deltaTime;

    let steps = 0;
    while (this.accumulator >= Time.FIXED_TIMESTEP && steps < this.maxSubSteps) {
      this.updateFn(Time.FIXED_TIMESTEP);
      this.accumulator -= Time.FIXED_TIMESTEP;
      steps += 1;
    }

    if (steps === this.maxSubSteps) {
      this.accumulator = 0;
    }

    const alpha = this.accumulator / Time.FIXED_TIMESTEP;
    this.renderFn(alpha, this.time);

    this.rafId = window.requestAnimationFrame(this.boundTick);
  }
}
