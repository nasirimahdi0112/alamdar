import WEATHER_CONFIG from '@/config/weatherConfig';
import { MathUtils } from '@/math/MathUtils';
import type { WeatherType } from './types';

interface WeightedOption {
  readonly type: WeatherType;
  readonly weight: number;
}

/** جدول احتمال‌های انتقال طبیعی بین حالات آب‌وهوایی (مطابق الگوریتم طراحی) */
const TRANSITION_TABLE: Readonly<Record<WeatherType, readonly WeightedOption[]>> = {
  CLEAR: [
    { type: 'CLEAR', weight: 40 },
    { type: 'CLOUDY', weight: 30 },
    { type: 'RAIN_LIGHT', weight: 20 },
    { type: 'FOG', weight: 10 },
  ],
  CLOUDY: [
    { type: 'RAIN_LIGHT', weight: 35 },
    { type: 'CLEAR', weight: 25 },
    { type: 'FOG', weight: 20 },
    { type: 'SNOW_LIGHT', weight: 12 },
    { type: 'CLOUDY', weight: 8 },
  ],
  RAIN_LIGHT: [
    { type: 'RAIN_LIGHT', weight: 30 },
    { type: 'RAIN_HEAVY', weight: 30 },
    { type: 'CLEAR', weight: 20 },
    { type: 'STORM', weight: 10 },
    { type: 'CLOUDY', weight: 10 },
  ],
  RAIN_HEAVY: [
    { type: 'STORM', weight: 35 },
    { type: 'RAIN_LIGHT', weight: 35 },
    { type: 'RAIN_HEAVY', weight: 20 },
    { type: 'CLOUDY', weight: 10 },
  ],
  STORM: [
    { type: 'RAIN_HEAVY', weight: 40 },
    { type: 'RAIN_LIGHT', weight: 30 },
    { type: 'CLEAR', weight: 20 },
    { type: 'STORM', weight: 10 },
  ],
  SNOW_LIGHT: [
    { type: 'SNOW_HEAVY', weight: 35 },
    { type: 'SNOW_LIGHT', weight: 25 },
    { type: 'CLOUDY', weight: 20 },
    { type: 'CLEAR', weight: 12 },
    { type: 'BLIZZARD', weight: 8 },
  ],
  SNOW_HEAVY: [
    { type: 'SNOW_LIGHT', weight: 35 },
    { type: 'BLIZZARD', weight: 25 },
    { type: 'FOG', weight: 20 },
    { type: 'CLOUDY', weight: 20 },
  ],
  BLIZZARD: [
    { type: 'SNOW_HEAVY', weight: 45 },
    { type: 'SNOW_LIGHT', weight: 30 },
    { type: 'FOG', weight: 15 },
    { type: 'CLEAR', weight: 10 },
  ],
  FOG: [
    { type: 'CLEAR', weight: 35 },
    { type: 'CLOUDY', weight: 30 },
    { type: 'RAIN_LIGHT', weight: 25 },
    { type: 'FOG', weight: 10 },
  ],
};

/**
 * مدیریت چرخه خودکار و طبیعی آب‌وهوا با مدت تصادفی (۲ تا ۱۰ دقیقه)، انتقال نرم ۳۰ ثانیه‌ای و گرایش شبانه به باران
 */
export class WeatherCycle {
  public currentType: WeatherType = 'CLEAR';
  public nextType: WeatherType = 'CLEAR';
  public duration: number = WEATHER_CONFIG.CYCLE.MIN_DURATION;
  public elapsed = 0;
  public transitionProgress = 1;
  public readonly history: WeatherType[] = [];

  private transitioning = false;
  private stageLocked = false;
  private transitionDuration: number = WEATHER_CONFIG.CYCLE.TRANSITION_TIME;
  private transitionElapsed = 0;
  private onTransitionStart: ((from: WeatherType, to: WeatherType) => void) | null = null;
  private onTransitionComplete: ((current: WeatherType) => void) | null = null;

  public setCallbacks(
    onStart: (from: WeatherType, to: WeatherType) => void,
    onComplete: (current: WeatherType) => void
  ): void {
    this.onTransitionStart = onStart;
    this.onTransitionComplete = onComplete;
  }

  /** شروع بازی با آب‌وهوای صاف و مدت تصادفی برای اولین تغییر طبیعی */
  public init(): void {
    this.currentType = 'CLEAR';
    this.nextType = 'CLEAR';
    this.duration = this.pickRandomDuration();
    this.elapsed = 0;
    this.transitionProgress = 1;
    this.transitioning = false;
    this.history.length = 0;
    this.history.push('CLEAR');
  }

  public update(dt: number): void {
    if (this.transitioning) {
      this.transitionElapsed += dt;
      this.transitionProgress = MathUtils.clamp(
        this.transitionElapsed / Math.max(0.05, this.transitionDuration),
        0,
        1
      );
      if (this.transitionProgress >= 1) {
        this.currentType = this.nextType;
        this.transitioning = false;
        this.elapsed = 0;
        this.duration = this.pickRandomDuration();
        this.history.push(this.currentType);
        if (this.history.length > 30) {
          this.history.shift();
        }
        this.onTransitionComplete?.(this.currentType);
      }
      return;
    }

    if (this.stageLocked) {
      return;
    }

    this.elapsed += dt;
    if (this.elapsed >= this.duration) {
      const target = this.getNextWeather();
      if (target === this.currentType) {
        this.elapsed = 0;
        this.duration = this.pickRandomDuration();
      } else {
        this.beginTransition(target, WEATHER_CONFIG.CYCLE.TRANSITION_TIME);
      }
    }
  }

  /** انتخاب تصادفی وزن‌دار حالت بعدی با اعمال ضریب NIGHT_BIAS برای باران شبانه */
  public getNextWeather(): WeatherType {
    const options = TRANSITION_TABLE[this.currentType] ?? TRANSITION_TABLE.CLEAR;
    const nightBias = WEATHER_CONFIG.CYCLE.NIGHT_BIAS;

    let totalWeight = 0;
    const adjusted: Array<{ type: WeatherType; weight: number }> = [];
    for (let i = 0; i < options.length; i++) {
      const opt = options[i];
      const isRainy = opt.type === 'RAIN_LIGHT' || opt.type === 'RAIN_HEAVY' || opt.type === 'STORM';
      const w = isRainy ? opt.weight * (1 + nightBias * 0.35) : opt.weight;
      adjusted.push({ type: opt.type, weight: w });
      totalWeight += w;
    }

    let r = Math.random() * totalWeight;
    for (let i = 0; i < adjusted.length; i++) {
      r -= adjusted[i].weight;
      if (r <= 0) {
        return adjusted[i].type;
      }
    }
    return adjusted[0]?.type ?? 'CLEAR';
  }

  public getTransitionProgress(): number {
    return this.transitionProgress;
  }

  public isTransitioning(): boolean {
    return this.transitioning;
  }

  public getCurrentType(): WeatherType {
    return this.currentType;
  }

  public getTargetType(): WeatherType {
    return this.nextType;
  }

  public getRemainingTime(): number {
    return Math.max(0, this.duration - this.elapsed);
  }

  /** قفل کردن چرخه خودکار روی آب‌وهوای تعیین‌شده توسط مرحله فعلی */
  public setStageLocked(locked: boolean): void {
    this.stageLocked = locked;
  }

  /** تغییر اجباری آب‌وهوا (توسط مرحله یا رویدادهای داستانی) */
  public forceWeather(type: WeatherType, immediate = false): void {
    if (immediate) {
      this.currentType = type;
      this.nextType = type;
      this.transitioning = false;
      this.transitionProgress = 1;
      this.elapsed = 0;
      this.duration = this.pickRandomDuration();
      this.history.push(type);
      this.onTransitionComplete?.(type);
      return;
    }
    this.beginTransition(type, 3.2);
  }

  /** بازیابی وضعیت چرخه از Save Game */
  public restoreState(
    currentType: WeatherType,
    nextType: WeatherType,
    elapsed: number,
    duration: number,
    transitionProgress: number
  ): void {
    this.currentType = currentType;
    this.nextType = nextType;
    this.elapsed = Math.max(0, elapsed);
    this.duration = Math.max(30, duration);
    this.transitionProgress = MathUtils.clamp(transitionProgress, 0, 1);
    this.transitioning = currentType !== nextType && this.transitionProgress < 1;
    this.transitionElapsed = this.transitionProgress * WEATHER_CONFIG.CYCLE.TRANSITION_TIME;
  }

  private beginTransition(target: WeatherType, durationSec: number): void {
    const from = this.currentType;
    this.nextType = target;
    this.transitionDuration = Math.max(0.5, durationSec);
    this.transitionElapsed = 0;
    this.transitionProgress = 0;
    this.transitioning = true;
    this.onTransitionStart?.(from, target);
  }

  private pickRandomDuration(): number {
    return (
      WEATHER_CONFIG.CYCLE.MIN_DURATION +
      Math.random() * (WEATHER_CONFIG.CYCLE.MAX_DURATION - WEATHER_CONFIG.CYCLE.MIN_DURATION)
    );
  }

  public dispose(): void {
    this.history.length = 0;
    this.onTransitionStart = null;
    this.onTransitionComplete = null;
  }
}
