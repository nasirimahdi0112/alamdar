import type { PlayerStats } from '@/progression/types';

const STORAGE_KEY = 'alamdar_progression_stats_v1';

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'] as const;

/** تبدیل اعداد لاتین به ارقام فارسی */
export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

const DEFAULT_STAT_KEYS: readonly (keyof PlayerStats)[] = [
  'nightsPlayed',
  'distanceWalked',
  'flagsCarried',
  'crowdGathered',
  'chantsStarted',
  'dialoguesCompleted',
  'choicesMade',
  'missionsCompleted',
  'missionsFailed',
  'achievementsUnlocked',
  'playTimeSeconds',
  'rainCount',
  'stormCount',
  'lightningCount',
];

/**
 * ردیاب آمار جامع بازیکن در طول ۲۰۰ شب حماسه
 */
export class StatTracker {
  private readonly stats: Map<string, number> = new Map();
  private dirty = false;

  public constructor() {
    for (const key of DEFAULT_STAT_KEYS) {
      this.stats.set(key, 0);
    }
    this.stats.set('nightsPlayed', 1);
  }

  public incrementStat(stat: string, amount = 1): void {
    if (!Number.isFinite(amount) || amount === 0) return;
    const prev = this.stats.get(stat) ?? 0;
    this.stats.set(stat, Math.max(0, prev + amount));
    this.dirty = true;
  }

  public setStat(stat: string, value: number): void {
    if (!Number.isFinite(value)) return;
    const clamped = Math.max(0, value);
    if (this.stats.get(stat) === clamped) return;
    this.stats.set(stat, clamped);
    this.dirty = true;
  }

  public setMaxStat(stat: string, value: number): void {
    if (!Number.isFinite(value)) return;
    const current = this.stats.get(stat) ?? 0;
    if (value > current) {
      this.stats.set(stat, value);
      this.dirty = true;
    }
  }

  public getStat(stat: string): number {
    return this.stats.get(stat) ?? 0;
  }

  public getAllStats(): Map<string, number> {
    return new Map(this.stats);
  }

  public getSnapshot(): PlayerStats {
    return {
      nightsPlayed: this.getStat('nightsPlayed'),
      distanceWalked: this.getStat('distanceWalked'),
      flagsCarried: this.getStat('flagsCarried'),
      crowdGathered: this.getStat('crowdGathered'),
      chantsStarted: this.getStat('chantsStarted'),
      dialoguesCompleted: this.getStat('dialoguesCompleted'),
      choicesMade: this.getStat('choicesMade'),
      missionsCompleted: this.getStat('missionsCompleted'),
      missionsFailed: this.getStat('missionsFailed'),
      achievementsUnlocked: this.getStat('achievementsUnlocked'),
      playTimeSeconds: this.getStat('playTimeSeconds'),
      rainCount: this.getStat('rainCount'),
      stormCount: this.getStat('stormCount'),
      lightningCount: this.getStat('lightningCount'),
    };
  }

  /** نمایش خوانا و فارسی هر آمار با واحد مناسب */
  public getFormattedStat(stat: string): string {
    const val = this.getStat(stat);
    switch (stat) {
      case 'distanceWalked': {
        if (val >= 1000) {
          return `${toPersianDigits((val / 1000).toFixed(1))} کیلومتر`;
        }
        return `${toPersianDigits(Math.round(val))} متر`;
      }
      case 'playTimeSeconds': {
        const hrs = Math.floor(val / 3600);
        const mins = Math.floor((val % 3600) / 60);
        if (hrs > 0) {
          return `${toPersianDigits(hrs)} ساعت و ${toPersianDigits(mins)} دقیقه`;
        }
        return `${toPersianDigits(mins)} دقیقه`;
      }
      case 'nightsPlayed':
        return `${toPersianDigits(Math.round(val))} شب`;
      case 'crowdGathered':
        return `${toPersianDigits(Math.round(val))} نفر`;
      case 'flagsCarried':
        return `${toPersianDigits(Math.round(val))} بار`;
      case 'chantsStarted':
        return `${toPersianDigits(Math.round(val))} شعار`;
      case 'dialoguesCompleted':
        return `${toPersianDigits(Math.round(val))} گفتگو`;
      case 'missionsCompleted':
        return `${toPersianDigits(Math.round(val))} مأموریت`;
      default:
        return toPersianDigits(Math.round(val));
    }
  }

  public isDirty(): boolean {
    return this.dirty;
  }

  public save(): void {
    try {
      const obj: Record<string, number> = {};
      this.stats.forEach((value, key) => {
        obj[key] = Math.round(value * 100) / 100;
      });
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
      this.dirty = false;
    } catch {
      // ذخیره‌سازی ناموفق نادیده گرفته می‌شود
    }
  }

  public load(): void {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      for (const [key, value] of Object.entries(parsed)) {
        if (typeof value === 'number' && Number.isFinite(value)) {
          this.stats.set(key, Math.max(0, value));
        }
      }
      this.dirty = false;
    } catch {
      // داده‌های خراب نادیده گرفته می‌شوند
    }
  }
}
