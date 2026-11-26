import NIGHT_CONFIG from '@/config/nightConfig';
import { MathUtils } from '@/math/MathUtils';
import type { NightPhase } from './types';

const PHASE_LABELS: Readonly<Record<NightPhase, string>> = {
  EARLY_NIGHT: 'آغاز شب (۲۱ تا ۲۳)',
  MIDNIGHT: 'نیمه‌شب · اوج تجمع (۲۳ تا ۱)',
  LATE_NIGHT: 'پاس دوم شب · استقامت (۱ تا ۳)',
  PRE_DAWN: 'طلیعه سپیده‌دم (۳ تا ۵)',
};

/**
 * چرخه زمانی هر شب (از ساعت ۲۱ شب تا ۵ صبح در مدت ۵ دقیقه گیم‌پلی) و چهار فاز شبانه
 */
export class NightCycle {
  public currentTime: number = NIGHT_CONFIG.GENERAL.NIGHT_START_TIME;
  public readonly duration: number;
  public elapsed = 0;
  public phase: NightPhase = 'EARLY_NIGHT';

  private onPhaseChanged: ((prev: NightPhase, next: NightPhase) => void) | null = null;

  public constructor(duration: number = NIGHT_CONFIG.GENERAL.NIGHT_DURATION) {
    this.duration = Math.max(10, duration);
  }

  public setOnPhaseChanged(cb: (prev: NightPhase, next: NightPhase) => void): void {
    this.onPhaseChanged = cb;
  }

  /** پیشبرد ساعت شب و بررسی عبور بین فازهای چهارگانه */
  public update(dt: number): void {
    this.elapsed = Math.min(this.duration, this.elapsed + Math.max(0, dt));
    const progress = this.getProgress();

    // نگاشت 0..1 به بازه ۸ ساعته از ۲۱:۰۰ تا ۰۵:۰۰ (۲۹:۰۰ به پیمانه ۲۴)
    const rawHour = NIGHT_CONFIG.GENERAL.NIGHT_START_TIME + progress * 8;
    this.currentTime = rawHour >= 24 ? rawHour - 24 : rawHour;

    const nextPhase = this.resolvePhase(progress);
    if (nextPhase !== this.phase) {
      const prev = this.phase;
      this.phase = nextPhase;
      this.onPhaseChanged?.(prev, nextPhase);
    }
  }

  public getCurrentTime(): number {
    return this.currentTime;
  }

  public getFormattedClock(): string {
    const h = Math.floor(this.currentTime);
    const m = Math.floor((this.currentTime - h) * 60);
    const pad = (n: number): string => String(n).padStart(2, '0');
    return `${pad(h)}:${pad(m)}`.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)] ?? d);
  }

  public getProgress(): number {
    return MathUtils.clamp(this.elapsed / this.duration, 0, 1);
  }

  public getPhase(): NightPhase {
    return this.phase;
  }

  public getPhaseLabel(): string {
    return PHASE_LABELS[this.phase];
  }

  /** پیشرفت نسبی درون فاز فعلی (۰ تا ۱) */
  public getPhaseProgress(): number {
    const p = this.getProgress();
    return MathUtils.clamp((p * 4) % 1, 0, 1);
  }

  public isPhase(phase: NightPhase): boolean {
    return this.phase === phase;
  }

  public isComplete(): boolean {
    return this.elapsed >= this.duration;
  }

  public getRemainingTime(): number {
    return Math.max(0, this.duration - this.elapsed);
  }

  public reset(): void {
    this.elapsed = 0;
    this.currentTime = NIGHT_CONFIG.GENERAL.NIGHT_START_TIME;
    this.phase = 'EARLY_NIGHT';
  }

  private resolvePhase(progress: number): NightPhase {
    if (progress < 0.25) return 'EARLY_NIGHT';
    if (progress < 0.5) return 'MIDNIGHT';
    if (progress < 0.75) return 'LATE_NIGHT';
    return 'PRE_DAWN';
  }
}
