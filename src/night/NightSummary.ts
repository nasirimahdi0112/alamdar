import type { WeatherType } from '@/weather/types';
import type { NightLog } from './NightLog';
import type { NightState } from './NightState';
import type { FlagStatus } from './types';

const FLAG_STATUS_LABELS: Readonly<Record<FlagStatus, string>> = {
  RAISED: 'برافراشته در میدان',
  CARRIED: 'در دستان علم‌دار',
  FALLEN: 'افتاده و در انتظار برخاستن',
  GUARDED: 'تحت محافظت جمعیت',
};

/**
 * تولید خلاصه جامع پایان شب (NightSummary) شامل آمار جمعیت، روحیه، وضعیت پرچم، رویدادهای شاخص و امتیاز
 */
export class NightSummary {
  public readonly nightNumber: number;
  public duration = 0;
  public eventsCompleted = 0;
  public eventsTotal = 0;
  public crowdPeak = 0;
  public crowdAverage = 0;
  public moraleStart = 55;
  public moraleEnd = 55;
  public moraleChange = 0;
  public flagStatus = 'برافراشته در میدان';
  public weatherHistory: WeatherType[] = [];
  public playerActions: string[] = [];
  public memoriesCreated = 0;
  public achievementsUnlocked: string[] = [];
  public missionsCompleted: string[] = [];
  public score = 0;

  private highlights: string[] = [];

  public constructor(nightNumber: number) {
    this.nightNumber = nightNumber;
  }

  /** ساخت کامل خلاصه شب از وضعیت نهایی شب و گزارش رویدادها */
  public generate(
    state: NightState,
    log: NightLog,
    extras?: {
      eventsCompleted?: number;
      eventsTotal?: number;
      weatherHistory?: WeatherType[];
      playerActions?: string[];
      memoriesCreated?: number;
      achievementsUnlocked?: string[];
      missionsCompleted?: string[];
    }
  ): void {
    this.duration = Math.round(state.getElapsedTime());
    const nightLogs = log.getEntries(this.nightNumber);
    this.eventsTotal = extras?.eventsTotal ?? nightLogs.length;
    this.eventsCompleted = extras?.eventsCompleted ?? nightLogs.length;
    this.crowdPeak = Math.max(state.crowdPeak, state.crowdSize);
    this.crowdAverage = state.getAverageCrowd();
    this.moraleStart = Math.round(state.moraleStart);
    this.moraleEnd = Math.round(state.morale);
    this.moraleChange = this.moraleEnd - this.moraleStart;
    this.flagStatus = FLAG_STATUS_LABELS[state.flagStatus] ?? 'برافراشته در میدان';
    this.weatherHistory = extras?.weatherHistory?.length ? [...extras.weatherHistory] : [state.weather.type];
    this.playerActions = extras?.playerActions ? [...extras.playerActions] : [];
    this.memoriesCreated = extras?.memoriesCreated ?? 0;
    this.achievementsUnlocked = extras?.achievementsUnlocked ? [...extras.achievementsUnlocked] : [];
    this.missionsCompleted = extras?.missionsCompleted ? [...extras.missionsCompleted] : [];

    // انتخاب ۳ رویداد مهم شب به عنوان هایلایت
    this.highlights = [...nightLogs]
      .sort((a, b) => b.importance - a.importance)
      .slice(0, 3)
      .map((e) => `${e.title} — ${e.description}`);

    if (this.highlights.length === 0) {
      this.highlights.push('شب با آرامش و ایستادگی کنار پرچم در میدان مرکزی سپری شد.');
    }

    this.score = this.computeScore();
  }

  public getScore(): number {
    return this.score;
  }

  public getHighlights(): string[] {
    return [...this.highlights];
  }

  public getStatistics(): Record<string, number> {
    return {
      nightNumber: this.nightNumber,
      durationSec: this.duration,
      eventsCompleted: this.eventsCompleted,
      eventsTotal: this.eventsTotal,
      crowdPeak: this.crowdPeak,
      crowdAverage: this.crowdAverage,
      moraleStart: this.moraleStart,
      moraleEnd: this.moraleEnd,
      moraleChange: this.moraleChange,
      memoriesCreated: this.memoriesCreated,
      score: this.score,
    };
  }

  public getFormattedSummary(): string {
    const sign = this.moraleChange >= 0 ? '+' : '';
    return `شب ${this.nightNumber} · اوج جمعیت: ${this.crowdPeak} نفر · روحیه: ${this.moraleEnd}٪ (${sign}${this.moraleChange}) · پرچم: ${this.flagStatus} · امتیاز: ${this.score}`;
  }

  public dispose(): void {
    this.highlights.length = 0;
    this.playerActions.length = 0;
    this.achievementsUnlocked.length = 0;
    this.missionsCompleted.length = 0;
  }

  private computeScore(): number {
    const crowdPts = Math.min(400, Math.round(this.crowdPeak * 0.15));
    const moralePts = Math.max(0, Math.round(this.moraleEnd * 3 + Math.max(0, this.moraleChange) * 5));
    const eventPts = this.eventsCompleted * 35;
    const memoryPts = this.memoriesCreated * 20;
    const flagBonus = this.flagStatus === FLAG_STATUS_LABELS.FALLEN ? 0 : 120;
    return crowdPts + moralePts + eventPts + memoryPts + flagBonus;
  }
}
