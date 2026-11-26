import { MathUtils } from '@/math/MathUtils';
import type { CityDistrict } from './CityDistrict';

/**
 * مدیریت خلق‌وخوی کلی شهر (۰ تا ۱۰۰) بر اساس روحیه مناطق، تخریب‌ها و خاطرات جمعی
 */
export class CityMood {
  public value = 56;
  public trend = 0;
  private readonly nightHistory: Map<number, number> = new Map();

  public updateFromDistricts(districts: Iterable<CityDistrict>, memoryModifier = 0): number {
    let weightedSum = 0;
    let totalWeight = 0;
    for (const d of districts) {
      weightedSum += d.morale * d.importance;
      totalWeight += d.importance;
    }
    const prev = this.value;
    const base = totalWeight > 0 ? weightedSum / totalWeight : 55;
    this.value = MathUtils.clamp(base + memoryModifier, 5, 100);
    this.trend = this.value - prev;
    return this.value;
  }

  public recordNightMood(night: number, mood: number): void {
    this.nightHistory.set(night, MathUtils.clamp(mood, 0, 100));
  }

  public getNightMood(night: number): number | null {
    return this.nightHistory.get(night) ?? null;
  }

  public getLabel(): string {
    if (this.value >= 80) return 'حماسی و پرشور';
    if (this.value >= 65) return 'امیدوار و متحد';
    if (this.value >= 45) return 'مقاوم و بیدار';
    if (this.value >= 25) return 'خسته اما استوار';
    return 'ملتهب و در فشار';
  }
}
