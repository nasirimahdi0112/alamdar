import { toPersianDigits } from '@/progression/StatTracker';

const STORAGE_KEY = 'alamdar_progression_playtime_v1';

interface SavedPlayTime {
  totalSeconds: number;
  nightsCount: number;
}

/**
 * ردیاب دقیق زمان بازی (نشست فعلی و کل زمان) با قالب‌بندی فارسی
 */
export class PlayTimeTracker {
  private totalSeconds = 0;
  private sessionSeconds = 0;
  private nightsCount = 1;
  private saveTimer = 0;

  public update(dt: number): void {
    if (dt <= 0 || dt > 1) return;
    this.totalSeconds += dt;
    this.sessionSeconds += dt;
    this.saveTimer += dt;
    if (this.saveTimer >= 30) {
      this.saveTimer = 0;
      this.save();
    }
  }

  public getTotalSeconds(): number {
    return this.totalSeconds;
  }

  public getSessionSeconds(): number {
    return this.sessionSeconds;
  }

  public getNightsCount(): number {
    return this.nightsCount;
  }

  public incrementNight(): void {
    this.nightsCount += 1;
    this.save();
  }

  /** قالب‌بندی فارسی HH:MM:SS */
  public getFormattedPlayTime(): string {
    const total = Math.floor(this.totalSeconds);
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;
    const pad = (n: number): string => (n < 10 ? `0${n}` : `${n}`);
    return toPersianDigits(`${pad(hours)}:${pad(minutes)}:${pad(seconds)}`);
  }

  public save(): void {
    try {
      const payload: SavedPlayTime = {
        totalSeconds: Math.floor(this.totalSeconds),
        nightsCount: this.nightsCount,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // نادیده گرفته می‌شود
    }
  }

  public load(): void {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<SavedPlayTime>;
      if (typeof parsed.totalSeconds === 'number' && Number.isFinite(parsed.totalSeconds)) {
        this.totalSeconds = Math.max(0, parsed.totalSeconds);
      }
      if (typeof parsed.nightsCount === 'number' && Number.isFinite(parsed.nightsCount)) {
        this.nightsCount = Math.max(1, Math.floor(parsed.nightsCount));
      }
    } catch {
      // نادیده گرفته می‌شود
    }
  }
}
