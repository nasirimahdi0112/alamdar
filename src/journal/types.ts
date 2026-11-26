import type { Vec3 } from '@/math/Vec3';

/** دسته‌بندی ورودی‌های ژورنال شخصی بازیکن */
export type JournalCategory = 'all' | 'event' | 'dialogue' | 'choice' | 'emotion' | 'location' | 'person' | 'weather';

/** داده‌های ساخت یک ورودی ژورنال */
export interface JournalEntryInit {
  readonly id?: string;
  readonly night: number;
  readonly timestamp?: number;
  readonly category: Exclude<JournalCategory, 'all'>;
  readonly title: string;
  readonly content: string;
  readonly location?: Vec3 | null;
  readonly characters?: string[];
  readonly mood?: string;
  readonly isRead?: boolean;
}

/** نسخه سریالایزشده یک ورودی ژورنال */
export interface SerializedJournalEntry {
  readonly id: string;
  readonly night: number;
  readonly timestamp: number;
  readonly category: Exclude<JournalCategory, 'all'>;
  readonly title: string;
  readonly content: string;
  readonly location: readonly [number, number, number] | null;
  readonly characters: string[];
  readonly mood: string;
  readonly isRead: boolean;
}

/** معیار فیلتر ژورنال */
export interface JournalFilterCriteria {
  category: JournalCategory;
  night: number | null;
  character: string | null;
  unreadOnly: boolean;
  query: string;
}

/** نشانگر مکان خاطره‌انگیز روی نقشه ژورنال */
export interface JournalMapPin {
  readonly entryId: string;
  readonly night: number;
  readonly title: string;
  readonly category: Exclude<JournalCategory, 'all'>;
  readonly location: Vec3;
}
