import { JournalEntry } from './JournalEntry';
import { JournalFilter } from './JournalFilter';
import { JournalMap } from './JournalMap';
import { JournalPage } from './JournalPage';
import type { JournalCategory, JournalEntryInit, SerializedJournalEntry } from './types';

const JOURNAL_STORAGE_KEY = 'alamdar_personal_journal_v1';
const ENTRIES_PER_PAGE = 6;

/**
 * سیستم مدیریت ژورنال شخصی بازیکن (JournalSystem):
 * نگهداری خاطرات، صفحه‌بندی، فیلتر، جستجو، نقشه مکان‌ها و ذخیره در localStorage
 */
export class JournalSystem {
  public readonly entries: JournalEntry[] = [];
  public readonly pages: JournalPage[] = [];
  public currentPage = 1;
  public readonly filters: JournalFilter[] = [];
  public readonly activeFilter: JournalFilter;
  public readonly journalMap: JournalMap = new JournalMap();

  private initialized = false;

  public constructor() {
    this.activeFilter = new JournalFilter();
    this.filters.push(this.activeFilter);
  }

  public async init(): Promise<void> {
    if (this.initialized) return;
    this.load();
    this.rebuildPages();
    this.initialized = true;
  }

  /** افزودن ورودی جدید و مرتب‌سازی نزولی بر اساس زمان ثبت */
  public addEntry(entryOrInit: JournalEntry | JournalEntryInit): JournalEntry {
    const entry = entryOrInit instanceof JournalEntry ? entryOrInit : new JournalEntry(entryOrInit);
    this.entries.push(entry);
    this.entries.sort((a, b) => b.night - a.night || b.timestamp - a.timestamp);
    if (this.entries.length > 1000) {
      this.entries.length = 1000;
    }
    this.rebuildPages();
    this.save();
    return entry;
  }

  public getEntries(page?: number): JournalEntry[] {
    if (page === undefined) return this.activeFilter.apply(this.entries);
    const idx = Math.max(0, Math.min(this.pages.length - 1, page - 1));
    return this.pages[idx] ? [...this.pages[idx].entries] : [];
  }

  public getEntriesByCategory(category: string): JournalEntry[] {
    const lower = category.toLowerCase() as JournalCategory;
    if (lower === 'all') return [...this.entries];
    return this.entries.filter((e) => e.category === lower);
  }

  public getEntriesByNight(night: number): JournalEntry[] {
    return this.entries.filter((e) => e.night === night);
  }

  public searchEntries(query: string): JournalEntry[] {
    this.activeFilter.setQuery(query);
    this.rebuildPages();
    return this.activeFilter.apply(this.entries);
  }

  public setCategoryFilter(category: JournalCategory): void {
    this.activeFilter.setCategory(category);
    this.currentPage = 1;
    this.rebuildPages();
  }

  public getTotalEntries(): number {
    return this.entries.length;
  }

  public getTotalPages(): number {
    return Math.max(1, this.pages.length);
  }

  public getCurrentPage(): number {
    return this.currentPage;
  }

  public setPage(page: number): void {
    this.currentPage = Math.max(1, Math.min(this.getTotalPages(), Math.round(page)));
  }

  public save(): void {
    try {
      const payload = this.entries.slice(0, 600).map((e) => e.serialize());
      window.localStorage.setItem(JOURNAL_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // محدودیت فضای مرورگر نادیده گرفته می‌شود
    }
  }

  public load(): void {
    try {
      const raw = window.localStorage.getItem(JOURNAL_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as SerializedJournalEntry[];
      if (!Array.isArray(parsed)) return;
      this.entries.length = 0;
      for (const item of parsed) {
        if (item && typeof item.id === 'string') {
          this.entries.push(JournalEntry.deserialize(item));
        }
      }
      this.entries.sort((a, b) => b.night - a.night || b.timestamp - a.timestamp);
    } catch {
      // خطای خواندن نادیده گرفته می‌شود
    }
  }

  public dispose(): void {
    this.save();
    this.entries.length = 0;
    this.pages.length = 0;
    this.initialized = false;
  }

  private rebuildPages(): void {
    const filtered = this.activeFilter.apply(this.entries);
    this.pages.length = 0;
    for (let i = 0; i < filtered.length; i += ENTRIES_PER_PAGE) {
      const pageNum = Math.floor(i / ENTRIES_PER_PAGE) + 1;
      this.pages.push(new JournalPage(pageNum, filtered.slice(i, i + ENTRIES_PER_PAGE)));
    }
    if (this.pages.length === 0) {
      this.pages.push(new JournalPage(1, []));
    }
    this.currentPage = Math.max(1, Math.min(this.pages.length, this.currentPage));
  }
}
