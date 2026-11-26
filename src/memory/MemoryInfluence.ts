import { MathUtils } from '@/math/MathUtils';
import type { MemoryEntry } from './MemoryEntry';
import type { MemoryInfluenceReport } from './types';

/**
 * تحلیل تأثیر تجمعی خاطرات شهر بر روحیه جمعی، اعتماد شخصیت‌ها و تاب‌آوری میدان
 */
export class MemoryInfluence {
  /** محاسبه گزارش نفوذ خاطرات فعال و اخیر شهر */
  public analyze(entries: readonly MemoryEntry[], currentNight: number): MemoryInfluenceReport {
    let moraleScore = 0;
    let trustScore = 0;
    let resilience = 0;
    const tagCounts = new Map<string, number>();

    for (const entry of entries) {
      if (entry.isForgotten) continue;
      const recency = MathUtils.clamp(1 - (currentNight - entry.night) / 60, 0.25, 1);
      const weight = entry.importance * recency;

      if (entry.category === 'CHOICE' || entry.category === 'DIALOGUE') {
        trustScore += weight * 0.45;
      }
      if (entry.tags.includes('explosion') || entry.tags.includes('loss') || entry.tags.includes('fear')) {
        moraleScore -= weight * 0.4;
        resilience += weight * 0.5;
      } else if (
        entry.tags.includes('chant') ||
        entry.tags.includes('flag') ||
        entry.tags.includes('gathering') ||
        entry.tags.includes('hope')
      ) {
        moraleScore += weight * 0.55;
        resilience += weight * 0.65;
      }

      for (const tag of entry.tags) {
        tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
      }
    }

    const activeThemes = Array.from(tagCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([tag]) => tag);

    const dominantEmotion =
      moraleScore > 8 ? 'امید و غرور' : moraleScore < -6 ? 'اندوه و استقامت' : 'عزم آرام';

    return {
      moraleModifier: MathUtils.clamp(moraleScore * 0.35, -12, 18),
      trustModifier: MathUtils.clamp(trustScore * 0.25, 0, 20),
      resilienceScore: Math.min(100, Math.round(resilience * 2.5)),
      dominantEmotion,
      activeThemes,
    };
  }
}
