import NIGHT_CONFIG from '@/config/nightConfig';
import type { MemoryEntry } from './MemoryEntry';

/**
 * مدیریت اختیاری فراموشی تدریجی خاطرات کم‌اهمیت (به‌طور پیش‌فرض در بازی علم‌دار غیرفعال است تا هیچ خاطره‌ای فراموش نشود)
 */
export class MemoryDecay {
  public enabled: boolean = NIGHT_CONFIG.MEMORY.DECAY_ENABLED;
  private readonly forgetThresholdNights = 45;

  public constructor(enabled: boolean = NIGHT_CONFIG.MEMORY.DECAY_ENABLED) {
    this.enabled = enabled;
  }

  /** بررسی و علامت‌گذاری خاطرات بی‌اهمیت بسیار قدیمی تنها در صورت فعال بودن Decay */
  public evaluate(entries: readonly MemoryEntry[], currentNight: number): number {
    if (!this.enabled) return 0;
    let forgottenCount = 0;
    for (const entry of entries) {
      if (entry.isForgotten || entry.importance >= 3) continue;
      const age = currentNight - entry.night;
      if (age >= this.forgetThresholdNights * entry.importance) {
        entry.isForgotten = true;
        forgottenCount++;
      }
    }
    return forgottenCount;
  }

  /** بازیابی یک خاطره فراموش‌شده هنگام یادآوری در دیالوگ یا ژورنال */
  public recall(entry: MemoryEntry): void {
    entry.isForgotten = false;
  }
}
