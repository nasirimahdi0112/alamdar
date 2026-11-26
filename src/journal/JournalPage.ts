import type { JournalEntry } from './JournalEntry';

/**
 * یک صفحه صفحه‌بندی‌شده از ژورنال شخصی بازیکن (حداکثر ۶ خاطره در هر صفحه)
 */
export class JournalPage {
  public readonly pageNumber: number;
  public readonly entries: JournalEntry[];

  public constructor(pageNumber: number, entries: JournalEntry[]) {
    this.pageNumber = pageNumber;
    this.entries = entries;
  }

  public getEntryCount(): number {
    return this.entries.length;
  }

  public getNightSpanLabel(): string {
    if (this.entries.length === 0) return 'صفحه خالی';
    const nights = this.entries.map((e) => e.night);
    const minN = Math.min(...nights);
    const maxN = Math.max(...nights);
    return minN === maxN ? `شب ${minN}` : `شب ${minN} تا ${maxN}`;
  }
}
