import NIGHT_CONFIG from '@/config/nightConfig';
import type { NightEvent } from '@/night/NightEvent';
import { EventFilter } from './EventFilter';
import { EventMarker } from './EventMarker';
import { EventSearch } from './EventSearch';
import type { CalendarMarkerData, CalendarSearchResult, TimelineNightMood } from './types';

/**
 * تقویم جامع رویدادهای ۲۰۰ شب (EventCalendar):
 * نگهداری، فیلتر، جستجو و تحلیل حال‌وهوای شب‌های سپری‌شده و پیش‌رو
 */
export class EventCalendar {
  public readonly events: Map<number, NightEvent[]> = new Map();
  public currentNight = 1;
  public readonly totalNights: number = NIGHT_CONFIG.GENERAL.TOTAL_NIGHTS;
  public readonly filter: EventFilter = new EventFilter();
  public readonly searchEngine: EventSearch = new EventSearch();
  private readonly nightMoods: Map<number, TimelineNightMood> = new Map();

  public init(): void {
    this.currentNight = 1;
  }

  public setCurrentNight(night: number): void {
    this.currentNight = Math.max(1, Math.min(this.totalNights, night));
  }

  public addEvent(night: number, event: NightEvent): void {
    const list = this.events.get(night) ?? [];
    if (!list.some((e) => e.id === event.id)) {
      list.push(event);
      this.events.set(night, list);
      this.recomputeMood(night);
    }
  }

  public getEvents(night: number): NightEvent[] {
    return [...(this.events.get(night) ?? [])];
  }

  public getMarkers(night: number): CalendarMarkerData[] {
    return this.getEvents(night).map((ev) => EventMarker.fromEvent(night, ev));
  }

  public getEventsInRange(startNight: number, endNight: number): NightEvent[] {
    const out: NightEvent[] = [];
    for (let n = Math.max(1, startNight); n <= Math.min(this.totalNights, endNight); n++) {
      const list = this.events.get(n);
      if (list) out.push(...list);
    }
    return out;
  }

  public getUpcomingEvents(count: number): NightEvent[] {
    const out: NightEvent[] = [];
    for (let n = this.currentNight; n <= this.totalNights && out.length < count; n++) {
      const list = this.events.get(n);
      if (!list) continue;
      for (const ev of list) {
        if (!ev.isCompleted) {
          out.push(ev);
          if (out.length >= count) break;
        }
      }
    }
    return out;
  }

  public getPastEvents(count: number): NightEvent[] {
    const out: NightEvent[] = [];
    for (let n = this.currentNight; n >= 1 && out.length < count; n--) {
      const list = this.events.get(n);
      if (!list) continue;
      for (let i = list.length - 1; i >= 0; i--) {
        out.push(list[i]);
        if (out.length >= count) break;
      }
    }
    return out;
  }

  public getEventsByType(type: string): NightEvent[] {
    const upper = type.toUpperCase();
    const out: NightEvent[] = [];
    for (const list of this.events.values()) {
      for (const ev of list) {
        if (ev.type === upper) out.push(ev);
      }
    }
    return out;
  }

  public search(query: string): CalendarSearchResult[] {
    return this.searchEngine.search(this.events, query);
  }

  public getNightMood(night: number): TimelineNightMood {
    if (night > this.currentNight) return 'future';
    return this.nightMoods.get(night) ?? 'normal';
  }

  public setNightMood(night: number, mood: TimelineNightMood): void {
    this.nightMoods.set(night, mood);
  }

  public getEventCount(): number {
    let total = 0;
    for (const list of this.events.values()) {
      total += list.length;
    }
    return total;
  }

  public dispose(): void {
    this.events.clear();
    this.nightMoods.clear();
  }

  private recomputeMood(night: number): void {
    const list = this.events.get(night) ?? [];
    if (list.length === 0) {
      this.nightMoods.set(night, 'normal');
      return;
    }
    let hasExplosion = false;
    let positiveScore = 0;
    for (const ev of list) {
      if (ev.type === 'EXPLOSION') hasExplosion = true;
      if (ev.type === 'GATHERING' || ev.type === 'CHANT' || ev.type === 'ARRIVAL') {
        positiveScore += ev.importance;
      }
    }
    if (positiveScore >= 8) this.nightMoods.set(night, 'epic');
    else if (hasExplosion && positiveScore < 5) this.nightMoods.set(night, 'hard');
    else if (positiveScore >= 3) this.nightMoods.set(night, 'good');
    else this.nightMoods.set(night, 'normal');
  }
}
