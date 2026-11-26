import NIGHT_CONFIG from '@/config/nightConfig';
import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import { WeatherState } from '@/weather/WeatherState';
import type { WeatherType } from '@/weather/types';
import type { NightEvent } from './NightEvent';
import type { AtmosphereState, FlagStatus } from './types';

/**
 * نگهداری وضعیت لحظه‌ای شب جاری برای هماهنگ‌سازی بین چرخه، جو، خلاصه و ذخیره‌سازی
 */
export class NightState {
  public nightNumber: number;
  public elapsedTime = 0;
  public weather: WeatherState;
  public crowdSize = 0;
  public crowdPeak = 0;
  public morale = 55;
  public moraleStart = 55;
  public flagStatus: FlagStatus = 'RAISED';
  public activeEvents: NightEvent[] = [];
  public playerPosition: Vec3 = new Vec3(0, 0, 5);
  public playerState = 'idle';
  public atmosphere: AtmosphereState;

  private crowdSamples = 0;
  private crowdAccumulator = 0;

  public constructor(nightNumber: number) {
    this.nightNumber = Math.max(1, Math.round(nightNumber));
    this.weather = new WeatherState('CLEAR');
    this.atmosphere = {
      moonPhase: 0,
      starDensity: NIGHT_CONFIG.ATMOSPHERE.STAR_DENSITY,
      ambientLight: NIGHT_CONFIG.ATMOSPHERE.AMBIENT_LIGHT_BASE,
      cityLights: NIGHT_CONFIG.ATMOSPHERE.CITY_LIGHT_INTENSITY,
      fogDensity: 0.008,
      colorTemperature: 4400,
      skyDarkness: 0.92,
      phase: 'EARLY_NIGHT',
    };
  }

  public update(dt: number): void {
    this.elapsedTime += Math.max(0, dt);
    if (this.crowdSize > this.crowdPeak) {
      this.crowdPeak = this.crowdSize;
    }
    this.crowdAccumulator += this.crowdSize;
    this.crowdSamples += 1;
  }

  public getAverageCrowd(): number {
    return this.crowdSamples > 0 ? Math.round(this.crowdAccumulator / this.crowdSamples) : this.crowdSize;
  }

  public getElapsedTime(): number {
    return this.elapsedTime;
  }

  public getProgress(): number {
    return MathUtils.clamp(this.elapsedTime / NIGHT_CONFIG.GENERAL.NIGHT_DURATION, 0, 1);
  }

  public getWeather(): WeatherState {
    return this.weather;
  }

  public getCrowdSize(): number {
    return this.crowdSize;
  }

  public getMorale(): number {
    return this.morale;
  }

  public getFlagStatus(): FlagStatus {
    return this.flagStatus;
  }

  public getAtmosphere(): AtmosphereState {
    return { ...this.atmosphere };
  }

  public clone(): NightState {
    const copy = new NightState(this.nightNumber);
    copy.elapsedTime = this.elapsedTime;
    copy.weather = this.weather.clone();
    copy.crowdSize = this.crowdSize;
    copy.crowdPeak = this.crowdPeak;
    copy.morale = this.morale;
    copy.moraleStart = this.moraleStart;
    copy.flagStatus = this.flagStatus;
    copy.activeEvents = [...this.activeEvents];
    copy.playerPosition = this.playerPosition.clone();
    copy.playerState = this.playerState;
    copy.atmosphere = { ...this.atmosphere };
    copy.crowdSamples = this.crowdSamples;
    copy.crowdAccumulator = this.crowdAccumulator;
    return copy;
  }

  public serialize(): string {
    return JSON.stringify({
      nightNumber: this.nightNumber,
      elapsedTime: this.elapsedTime,
      weatherType: this.weather.type,
      crowdSize: this.crowdSize,
      crowdPeak: this.crowdPeak,
      morale: this.morale,
      moraleStart: this.moraleStart,
      flagStatus: this.flagStatus,
      playerPosition: [this.playerPosition.x, this.playerPosition.y, this.playerPosition.z],
      playerState: this.playerState,
    });
  }

  public deserialize(data: string): void {
    try {
      const parsed = JSON.parse(data) as {
        nightNumber?: number;
        elapsedTime?: number;
        weatherType?: WeatherType;
        crowdSize?: number;
        crowdPeak?: number;
        morale?: number;
        moraleStart?: number;
        flagStatus?: FlagStatus;
        playerPosition?: [number, number, number];
        playerState?: string;
      };
      if (typeof parsed.nightNumber === 'number') this.nightNumber = parsed.nightNumber;
      if (typeof parsed.elapsedTime === 'number') this.elapsedTime = parsed.elapsedTime;
      if (parsed.weatherType) this.weather = new WeatherState(parsed.weatherType);
      if (typeof parsed.crowdSize === 'number') this.crowdSize = parsed.crowdSize;
      if (typeof parsed.crowdPeak === 'number') this.crowdPeak = parsed.crowdPeak;
      if (typeof parsed.morale === 'number') this.morale = parsed.morale;
      if (typeof parsed.moraleStart === 'number') this.moraleStart = parsed.moraleStart;
      if (parsed.flagStatus) this.flagStatus = parsed.flagStatus;
      if (Array.isArray(parsed.playerPosition)) {
        this.playerPosition.set(parsed.playerPosition[0], parsed.playerPosition[1], parsed.playerPosition[2]);
      }
      if (typeof parsed.playerState === 'string') this.playerState = parsed.playerState;
    } catch {
      // داده نامعتبر نادیده گرفته می‌شود
    }
  }
}
