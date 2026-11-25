import WEATHER_CONFIG from '@/config/weatherConfig';
import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import type { GameplayModifiers, WeatherConfig, WeatherType } from './types';

const DEFAULT_TEMP: Readonly<Record<WeatherType, number>> = {
  CLEAR: 12,
  CLOUDY: 10,
  RAIN_LIGHT: 8,
  RAIN_HEAVY: 6,
  STORM: 5,
  SNOW_LIGHT: -1,
  SNOW_HEAVY: -4,
  BLIZZARD: -9,
  FOG: 7,
};

const DEFAULT_HUMIDITY: Readonly<Record<WeatherType, number>> = {
  CLEAR: 0.35,
  CLOUDY: 0.55,
  RAIN_LIGHT: 0.78,
  RAIN_HEAVY: 0.92,
  STORM: 0.96,
  SNOW_LIGHT: 0.72,
  SNOW_HEAVY: 0.84,
  BLIZZARD: 0.9,
  FOG: 0.95,
};

/**
 * وضعیت لحظه‌ای آب‌وهوا با قابلیت درون‌یابی نرم بین دو حالت و استخراج ضرایب گیم‌پلی
 */
export class WeatherState {
  public type: WeatherType;
  public intensity: number;
  public windStrength: number;
  public windDirection: Vec3;
  public visibility: number;
  public temperature: number;
  public humidity: number;
  public fogDensity: number;
  public rainIntensity: number;
  public snowIntensity: number;
  public lightningActive: boolean;
  public duration: number;
  public elapsed: number;

  private readonly config: WeatherConfig;
  private transitionProgress = 1;
  private wetness = 0;

  public constructor(type: WeatherType, config: WeatherConfig = WEATHER_CONFIG) {
    this.config = config;
    this.type = type;
    const def = config.TYPES[type];

    this.rainIntensity = def.rainIntensity ?? 0;
    this.snowIntensity = def.snowIntensity ?? 0;
    this.fogDensity = def.fogDensity ?? (type === 'CLOUDY' ? 0.16 : 0.1);
    this.intensity = Math.max(this.rainIntensity, this.snowIntensity, def.fogDensity ?? 0, type === 'CLEAR' ? 0 : 0.3);
    this.windStrength = def.windStrength;
    this.windDirection = new Vec3(1, 0, 0.3).normalize();
    this.visibility = def.visibility;
    this.temperature = DEFAULT_TEMP[type];
    this.humidity = DEFAULT_HUMIDITY[type];
    this.lightningActive = def.lightning === true;
    this.duration =
      config.CYCLE.MIN_DURATION +
      Math.random() * (config.CYCLE.MAX_DURATION - config.CYCLE.MIN_DURATION);
    this.elapsed = 0;
  }

  public update(dt: number): void {
    this.elapsed += dt;
  }

  public setTransitionProgress(progress: number): void {
    this.transitionProgress = MathUtils.clamp(progress, 0, 1);
  }

  public setWetness(wetness: number): void {
    this.wetness = MathUtils.clamp(wetness, 0, 1);
  }

  public isTransitioning(): boolean {
    return this.transitionProgress < 0.999;
  }

  public getTransitionProgress(): number {
    return this.transitionProgress;
  }

  /**
   * ترکیب نرم (Smoothstep Lerp) این وضعیت با وضعیت هدف برای انتقال تدریجی ۳۰ ثانیه‌ای
   */
  public lerpTo(target: WeatherState, t: number): WeatherState {
    const s = MathUtils.clamp(t, 0, 1);
    const smooth = s * s * (3 - 2 * s);
    const blended = new WeatherState(smooth >= 0.5 ? target.type : this.type, this.config);

    blended.intensity = MathUtils.lerp(this.intensity, target.intensity, smooth);
    blended.windStrength = MathUtils.lerp(this.windStrength, target.windStrength, smooth);
    blended.windDirection = this.windDirection.clone().lerp(target.windDirection, smooth).normalize();
    blended.visibility = MathUtils.lerp(this.visibility, target.visibility, smooth);
    blended.temperature = MathUtils.lerp(this.temperature, target.temperature, smooth);
    blended.humidity = MathUtils.lerp(this.humidity, target.humidity, smooth);
    blended.fogDensity = MathUtils.lerp(this.fogDensity, target.fogDensity, smooth);
    blended.rainIntensity = MathUtils.lerp(this.rainIntensity, target.rainIntensity, smooth);
    blended.snowIntensity = MathUtils.lerp(this.snowIntensity, target.snowIntensity, smooth);
    blended.lightningActive = smooth > 0.4 ? target.lightningActive : this.lightningActive;
    blended.duration = target.duration;
    blended.elapsed = this.elapsed;
    blended.transitionProgress = s;
    blended.wetness = this.wetness;
    return blended;
  }

  public clone(): WeatherState {
    const copy = new WeatherState(this.type, this.config);
    copy.intensity = this.intensity;
    copy.windStrength = this.windStrength;
    copy.windDirection = this.windDirection.clone();
    copy.visibility = this.visibility;
    copy.temperature = this.temperature;
    copy.humidity = this.humidity;
    copy.fogDensity = this.fogDensity;
    copy.rainIntensity = this.rainIntensity;
    copy.snowIntensity = this.snowIntensity;
    copy.lightningActive = this.lightningActive;
    copy.duration = this.duration;
    copy.elapsed = this.elapsed;
    copy.transitionProgress = this.transitionProgress;
    copy.wetness = this.wetness;
    return copy;
  }

  /**
   * محاسبه ضرایب تأثیر بر گیم‌پلی: سرعت کاراکتر، دید، وزن پرچم، لغزندگی و خستگی
   */
  public getGameplayModifiers(): GameplayModifiers {
    const gp = this.config.GAMEPLAY;
    const baseSpeed = gp.SPEED_MULTIPLIER[this.type] ?? 1.0;
    const baseVis = gp.VISIBILITY_MULTIPLIER[this.type] ?? this.visibility;
    const def = this.config.TYPES[this.type];

    let flagWeight = gp.FLAG_WEIGHT_MULTIPLIER.DRY;
    if (this.wetness >= 0.72) {
      flagWeight = gp.FLAG_WEIGHT_MULTIPLIER.SOAKED;
    } else if (this.wetness >= 0.25 || this.snowIntensity > 0.35) {
      flagWeight = gp.FLAG_WEIGHT_MULTIPLIER.WET;
    }

    const slipFactor = MathUtils.clamp(this.wetness * 0.65 + this.snowIntensity * 0.45, 0, 0.85);
    const fatigueRate =
      this.type === 'STORM' || this.type === 'BLIZZARD'
        ? 1.65
        : this.rainIntensity > 0.5 || this.snowIntensity > 0.5
          ? 1.25
          : 1.0;

    return {
      speedMultiplier: baseSpeed,
      visibilityMultiplier: baseVis,
      flagWeightMultiplier: flagWeight,
      slipFactor,
      fatigueRate,
      moraleEffect: def.moraleEffect,
    };
  }
}
