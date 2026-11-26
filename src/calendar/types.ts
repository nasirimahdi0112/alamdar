import type { NightEventType } from '@/night/types';

/** حال‌وهوای کلی یک شب روی خط زمانی ۲۰۰ شب */
export type TimelineNightMood = 'hard' | 'good' | 'epic' | 'normal' | 'future';

/** نشانگر رنگی رویداد روی تقویم */
export interface CalendarMarkerData {
  readonly night: number;
  readonly eventId: string;
  readonly type: NightEventType;
  readonly color: string;
  readonly icon: string;
  readonly title: string;
  readonly importance: number;
}

/** معیارهای فیلتر رویدادها در تقویم */
export interface CalendarFilterCriteria {
  types: NightEventType[];
  minImportance: number;
  startNight: number;
  endNight: number;
  onlyMilestones: boolean;
}

/** نتیجه جستجو در تقویم رویدادها */
export interface CalendarSearchResult {
  readonly night: number;
  readonly eventId: string;
  readonly title: string;
  readonly description: string;
  readonly type: NightEventType;
  readonly score: number;
}
