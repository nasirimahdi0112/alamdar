import WEATHER_CONFIG from '@/config/weatherConfig';
import { MathUtils } from '@/math/MathUtils';
import type { WeatherType } from './types';
import { WeatherState } from './WeatherState';

/**
 * هسته محاسباتی سیستم آب‌وهوا: ترکیب نرم وضعیت فعلی و هدف، دما، دید و چگالی مه
 */
export class WeatherSystem {
  public activeState: WeatherState;
  public fromState: WeatherState;
  public targetState: WeatherState;
  public transitionProgress = 1;

  public constructor() {
    this.activeState = new WeatherState('CLEAR', WEATHER_CONFIG);
    this.fromState = this.activeState.clone();
    this.targetState = this.activeState.clone();
  }

  public init(initialType: WeatherType = 'CLEAR'): void {
    this.activeState = new WeatherState(initialType, WEATHER_CONFIG);
    this.fromState = this.activeState.clone();
    this.targetState = this.activeState.clone();
    this.transitionProgress = 1;
  }

  /** آغاز انتقال نرم از وضعیت جاری به نوع جدید */
  public beginTransition(nextType: WeatherType): void {
    this.fromState = this.activeState.clone();
    this.targetState = new WeatherState(nextType, WEATHER_CONFIG);
    this.transitionProgress = 0;
  }

  /** تغییر فوری بدون انتقال */
  public setImmediate(type: WeatherType): void {
    this.activeState = new WeatherState(type, WEATHER_CONFIG);
    this.fromState = this.activeState.clone();
    this.targetState = this.activeState.clone();
    this.transitionProgress = 1;
  }

  /** به‌روزرسانی درون‌یابی نرم بین حالت مبدأ و مقصد */
  public update(dt: number, progress: number, wetness: number): WeatherState {
    this.transitionProgress = MathUtils.clamp(progress, 0, 1);
    if (this.transitionProgress < 1) {
      this.activeState = this.fromState.lerpTo(this.targetState, this.transitionProgress);
    } else {
      this.activeState.update(dt);
    }
    this.activeState.setTransitionProgress(this.transitionProgress);
    this.activeState.setWetness(wetness);
    return this.activeState;
  }

  public getEffectiveFogDensity(): number {
    // تبدیل چگالی نرمال (۰.۱ تا ۰.۹) به ضریب مه نمایی شیدرها
    const base = this.activeState.fogDensity;
    const rainBoost = this.activeState.rainIntensity * 0.16;
    const snowBoost = this.activeState.snowIntensity * 0.22;
    const combined = MathUtils.clamp(base + rainBoost + snowBoost, 0.08, 0.96);
    return MathUtils.lerp(0.011, 0.068, combined);
  }

  public dispose(): void {
    this.setImmediate('CLEAR');
  }
}
