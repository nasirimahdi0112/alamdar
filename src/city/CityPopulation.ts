import { MathUtils } from '@/math/MathUtils';
import type { CityDistrict } from './CityDistrict';

/**
 * ردیابی جمعیت کل شهر و توزیع آن بین مناطق هشت‌گانه در طول ۲۰۰ شب
 */
export class CityPopulation {
  public total = 0;
  public activeNightCrowd = 0;
  public peakCrowd = 0;
  private readonly history: Array<{ night: number; count: number }> = [];

  public recalculate(districts: Iterable<CityDistrict>): number {
    let sum = 0;
    for (const d of districts) {
      sum += Math.max(0, d.population);
    }
    this.total = Math.round(sum);
    return this.total;
  }

  public setActiveCrowd(count: number, night: number): void {
    this.activeNightCrowd = Math.max(0, Math.round(count));
    if (this.activeNightCrowd > this.peakCrowd) {
      this.peakCrowd = this.activeNightCrowd;
    }
    const existing = this.history.find((h) => h.night === night);
    if (existing) {
      existing.count = Math.max(existing.count, this.activeNightCrowd);
    } else {
      this.history.push({ night, count: this.activeNightCrowd });
      if (this.history.length > 220) this.history.shift();
    }
  }

  public scaleDistrictPopulations(districts: Iterable<CityDistrict>, multiplier: number): void {
    for (const d of districts) {
      d.population = MathUtils.clamp(d.population * multiplier, 40, d.capacity);
    }
    this.recalculate(districts);
  }

  public getHistory(): ReadonlyArray<{ night: number; count: number }> {
    return this.history;
  }
}
