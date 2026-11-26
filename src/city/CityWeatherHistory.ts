import type { WeatherType } from '@/weather/types';
import type { WeatherHistoryEntry } from './types';

/**
 * ثبت و نگهداری تاریخچه کامل آب‌وهوای ۲۰۰ شب شهر برای تحلیل و نمایش در خلاصه و تقویم
 */
export class CityWeatherHistory {
  private readonly records: WeatherHistoryEntry[] = [];
  private activeWeather: WeatherType = 'CLEAR';
  private activeStartTs = Date.now();

  public record(night: number, weather: WeatherType): void {
    const now = Date.now();
    const durationSec = Math.max(0, (now - this.activeStartTs) / 1000);
    const last = this.records[this.records.length - 1];
    if (last && last.night === night && last.weather === weather) {
      return;
    }

    this.records.push({
      night,
      weather,
      timestamp: now,
      durationSec,
    });
    if (this.records.length > 600) {
      this.records.shift();
    }
    this.activeWeather = weather;
    this.activeStartTs = now;
  }

  public getForNight(night: number): WeatherType[] {
    const list = this.records.filter((r) => r.night === night).map((r) => r.weather);
    return list.length > 0 ? list : [this.activeWeather];
  }

  public getAll(): readonly WeatherHistoryEntry[] {
    return this.records;
  }

  public getTypesList(): WeatherType[] {
    return this.records.map((r) => r.weather);
  }

  public getRainyNightCount(): number {
    const nights = new Set<number>();
    for (const r of this.records) {
      if (r.weather === 'RAIN_LIGHT' || r.weather === 'RAIN_HEAVY' || r.weather === 'STORM') {
        nights.add(r.night);
      }
    }
    return nights.size;
  }

  public clear(): void {
    this.records.length = 0;
  }
}
