import type { NightEvent } from '@/night/NightEvent';
import type { CalendarSearchResult } from './types';

/**
 * جستجوی سریع در میان تمام رویدادهای ثبت‌شده ۲۰۰ شب تقویم
 */
export class EventSearch {
  public search(
    eventsByNight: ReadonlyMap<number, NightEvent[]>,
    query: string
  ): CalendarSearchResult[] {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const results: CalendarSearchResult[] = [];
    for (const [night, list] of eventsByNight.entries()) {
      for (const ev of list) {
        const titleLower = ev.title.toLowerCase();
        const descLower = ev.description.toLowerCase();
        let score = 0;
        if (titleLower.includes(q)) score += 3;
        if (descLower.includes(q)) score += 1.5;
        if (String(night) === q) score += 4;
        if (score > 0) {
          results.push({
            night,
            eventId: ev.id,
            title: ev.title,
            description: ev.description,
            type: ev.type,
            score: score + ev.importance * 0.25,
          });
        }
      }
    }

    return results.sort((a, b) => b.score - a.score || a.night - b.night);
  }
}
