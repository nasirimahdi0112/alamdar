import NIGHT_CONFIG from '@/config/nightConfig';
import type { NightEvent } from '@/night/NightEvent';
import type { NightEventType } from '@/night/types';
import type { CalendarFilterCriteria } from './types';

const MILESTONE_NIGHTS = new Set([1, 7, 30, 50, 100, 150, 200]);

/**
 * فیلتر رویدادهای تقویم بر اساس نوع، اهمیت، بازه شب‌ها و نقاط عطف
 */
export class EventFilter {
  public criteria: CalendarFilterCriteria;

  public constructor() {
    this.criteria = {
      types: [],
      minImportance: 1,
      startNight: 1,
      endNight: NIGHT_CONFIG.GENERAL.TOTAL_NIGHTS,
      onlyMilestones: false,
    };
  }

  public setTypes(types: NightEventType[]): void {
    this.criteria.types = [...types];
  }

  public setMinImportance(level: number): void {
    this.criteria.minImportance = Math.max(1, Math.min(5, Math.round(level)));
  }

  public setRange(startNight: number, endNight: number): void {
    this.criteria.startNight = Math.max(1, startNight);
    this.criteria.endNight = Math.max(this.criteria.startNight, endNight);
  }

  public setOnlyMilestones(only: boolean): void {
    this.criteria.onlyMilestones = only;
  }

  public reset(): void {
    this.criteria = {
      types: [],
      minImportance: 1,
      startNight: 1,
      endNight: NIGHT_CONFIG.GENERAL.TOTAL_NIGHTS,
      onlyMilestones: false,
    };
  }

  public matches(night: number, event: NightEvent): boolean {
    if (night < this.criteria.startNight || night > this.criteria.endNight) return false;
    if (this.criteria.onlyMilestones && !MILESTONE_NIGHTS.has(night)) return false;
    if (event.importance < this.criteria.minImportance) return false;
    if (this.criteria.types.length > 0 && !this.criteria.types.includes(event.type)) return false;
    return true;
  }

  public apply(eventsByNight: ReadonlyMap<number, NightEvent[]>): Array<{ night: number; event: NightEvent }> {
    const out: Array<{ night: number; event: NightEvent }> = [];
    for (const [night, list] of eventsByNight.entries()) {
      for (const ev of list) {
        if (this.matches(night, ev)) {
          out.push({ night, event: ev });
        }
      }
    }
    return out.sort((a, b) => a.night - b.night || a.event.time - b.event.time);
  }
}
