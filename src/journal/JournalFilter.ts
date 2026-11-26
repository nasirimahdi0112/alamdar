import type { JournalEntry } from './JournalEntry';
import type { JournalCategory, JournalFilterCriteria } from './types';

/**
 * فیلتر و جستجوی چندمعیاره در ورودی‌های ژورنال شخصی
 */
export class JournalFilter {
  public criteria: JournalFilterCriteria;

  public constructor() {
    this.criteria = {
      category: 'all',
      night: null,
      character: null,
      unreadOnly: false,
      query: '',
    };
  }

  public setCategory(category: JournalCategory): void {
    this.criteria.category = category;
  }

  public setNight(night: number | null): void {
    this.criteria.night = night;
  }

  public setQuery(query: string): void {
    this.criteria.query = query.trim();
  }

  public reset(): void {
    this.criteria = {
      category: 'all',
      night: null,
      character: null,
      unreadOnly: false,
      query: '',
    };
  }

  public apply(entries: readonly JournalEntry[]): JournalEntry[] {
    const q = this.criteria.query.toLowerCase();
    return entries.filter((entry) => {
      if (this.criteria.category !== 'all' && entry.category !== this.criteria.category) return false;
      if (this.criteria.night !== null && entry.night !== this.criteria.night) return false;
      if (this.criteria.unreadOnly && entry.isRead) return false;
      if (
        this.criteria.character &&
        !entry.characters.some((c) => c.toLowerCase().includes(this.criteria.character!.toLowerCase()))
      ) {
        return false;
      }
      if (q) {
        const hit =
          entry.title.toLowerCase().includes(q) ||
          entry.content.toLowerCase().includes(q) ||
          entry.characters.some((c) => c.toLowerCase().includes(q)) ||
          `شب ${entry.night}`.includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }
}
