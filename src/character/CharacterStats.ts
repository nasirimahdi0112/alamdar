import { MathUtils } from '@/math/MathUtils';
import type { StatsConfig } from './types';

/**
 * کلاس آمار و ویژگی‌های فیزیکی و اجتماعی هر کاراکتر (استقامت، قدرت، سرعت و کاریزما)
 */
export class CharacterStats {
  public readonly maxStamina: number;
  public stamina: number;
  public readonly strength: number;
  public readonly speed: number;
  public readonly charisma: number;

  public constructor(stats: StatsConfig) {
    this.maxStamina = 100;
    this.stamina = MathUtils.clamp(stats.stamina, 20, 100);
    this.strength = MathUtils.clamp(stats.strength, 0, 100);
    this.speed = MathUtils.clamp(stats.speed, 0, 100);
    this.charisma = MathUtils.clamp(stats.charisma, 0, 100);
  }

  /** دریافت مقدار فعلی استامینا (۰ تا ۱۰۰) */
  public getStamina(): number {
    return this.stamina;
  }

  /**
   * مصرف استامینا (مثلاً در حالت دو سرعت یا حمل پرچم).
   * اگر استامینا به صفر برسد false برمی‌گرداند.
   */
  public useStamina(amount: number): boolean {
    if (amount <= 0) {
      return this.stamina > 0;
    }
    // کاراکترهای با استقامت پایه بیشتر، مصرف بهینه‌تری دارند
    this.stamina = Math.max(0, this.stamina - amount);
    return this.stamina > 0.5;
  }

  /** بازیابی تدریجی استامینا هنگام ایستادن یا راه رفتن */
  public recoverStamina(amount: number): void {
    if (amount <= 0) return;
    this.stamina = Math.min(this.maxStamina, this.stamina + amount);
  }

  /** تعدیل سرعت حرکت بر اساس آمار سرعت شخصیت (۰.۷۲ برابر تا ۱.۳۰ برابر) */
  public getMovementSpeed(baseSpeed: number): number {
    const multiplier = 0.72 + (this.speed / 100) * 0.58;
    return baseSpeed * multiplier;
  }

  /** شعاع جذب جمعیت در خیابان بر اساس آمار کاریزما (متر) */
  public getCharismaRadius(): number {
    return 6.0 + (this.charisma / 100) * 18.0;
  }

  /** توانایی فیزیکی حمل پرچم‌های بزرگ و مقاومت مقابل وزش باد (۰.۵۵ تا ۱.۴۵) */
  public getFlagCarryStrength(): number {
    return 0.55 + (this.strength / 100) * 0.9;
  }
}
