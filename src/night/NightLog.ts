import NIGHT_CONFIG from '@/config/nightConfig';
import { Vec3 } from '@/math/Vec3';
import type { LogEntryData } from './types';

const LOG_STORAGE_KEY = 'alamdar_night_log_v1';

/**
 * یک ورودی ثبت‌شده در گزارش شب (NightLog)
 */
export class LogEntry implements LogEntryData {
  public readonly timestamp: number;
  public readonly night: number;
  public readonly type: string;
  public readonly title: string;
  public readonly description: string;
  public readonly location: Vec3 | null;
  public readonly importance: number;
  public readonly tags: string[];

  public constructor(data: LogEntryData) {
    this.timestamp = data.timestamp;
    this.night = data.night;
    this.type = data.type;
    this.title = data.title;
    this.description = data.description;
    this.location = data.location ? data.location.clone() : null;
    this.importance = data.importance;
    this.tags = [...data.tags];
  }
}

/**
 * ثبت‌کننده تمام رویدادها و اتفاقات شبانه با پشتیبانی از کش بر اساس شماره شب و ذخیره پایدار
 */
export class NightLog {
  public readonly entries: LogEntry[] = [];
  public currentNight = 1;
  public readonly maxEntriesPerNight: number;
  private readonly nightIndex: Map<number, LogEntry[]> = new Map();

  public constructor(maxEntriesPerNight: number = NIGHT_CONFIG.MEMORY.MAX_ENTRIES_PER_NIGHT) {
    this.maxEntriesPerNight = Math.max(10, maxEntriesPerNight);
  }

  public addEntry(entryOrData: LogEntry | LogEntryData): void {
    const entry = entryOrData instanceof LogEntry ? entryOrData : new LogEntry(entryOrData);
    this.currentNight = entry.night;

    const bucket = this.nightIndex.get(entry.night) ?? [];
    if (bucket.length >= this.maxEntriesPerNight) {
      const oldest = bucket.shift();
      if (oldest) {
        const idx = this.entries.indexOf(oldest);
        if (idx !== -1) this.entries.splice(idx, 1);
      }
    }
    bucket.push(entry);
    this.nightIndex.set(entry.night, bucket);
    this.entries.push(entry);
  }

  public getEntries(night?: number): LogEntry[] {
    if (night === undefined) return [...this.entries];
    return [...(this.nightIndex.get(night) ?? [])];
  }

  public getEntriesByType(type: string): LogEntry[] {
    return this.entries.filter((e) => e.type === type);
  }

  public getEntriesByImportance(minImportance: number): LogEntry[] {
    return this.entries.filter((e) => e.importance >= minImportance);
  }

  public getRecentEntries(count: number): LogEntry[] {
    return this.entries.slice(-Math.max(1, count));
  }

  public clear(): void {
    this.entries.length = 0;
    this.nightIndex.clear();
  }

  public save(): void {
    try {
      const compact = this.entries.slice(-600).map((e) => ({
        timestamp: e.timestamp,
        night: e.night,
        type: e.type,
        title: e.title,
        description: e.description,
        location: e.location ? [e.location.x, e.location.y, e.location.z] : null,
        importance: e.importance,
        tags: e.tags,
      }));
      window.localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // محدودیت حافظه نادیده گرفته می‌شود
    }
  }

  public load(): void {
    try {
      const raw = window.localStorage.getItem(LOG_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Array<{
        timestamp: number;
        night: number;
        type: string;
        title: string;
        description: string;
        location: [number, number, number] | null;
        importance: number;
        tags: string[];
      }>;
      if (!Array.isArray(parsed)) return;
      this.clear();
      for (const item of parsed) {
        if (!item || typeof item.title !== 'string') continue;
        this.addEntry({
          timestamp: item.timestamp,
          night: item.night,
          type: item.type,
          title: item.title,
          description: item.description,
          location: item.location ? new Vec3(item.location[0], item.location[1], item.location[2]) : null,
          importance: item.importance,
          tags: Array.isArray(item.tags) ? item.tags : [],
        });
      }
    } catch {
      // خطای خواندن نادیده گرفته می‌شود
    }
  }
}
