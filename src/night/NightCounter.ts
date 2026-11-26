import NIGHT_CONFIG from '@/config/nightConfig';

const COUNTER_STORAGE_KEY = 'alamdar_night_counter_v1';

/**
 * شمارنده ۲۰۰ شب حماسه (NightCounter):
 * ردیابی شماره شب جاری، نقاط عطف تاریخی (۱، ۷، ۳۰، ۵۰، ۱۰۰، ۱۵۰، ۲۰۰) و ذخیره پایدار
 */
export class NightCounter {
  public currentNight = 1;
  public readonly totalNights: number;
  public displayFormat = 'شب {n}';
  public readonly milestones: Map<number, string> = new Map([
    [1, 'شب ۱ · آغاز ۲۰۰ شب حماسه'],
    [7, 'شب ۷ · یک هفته ایستادگی بی‌وقفه'],
    [30, 'شب ۳۰ · یک ماه مقاومت در میدان'],
    [50, 'شب ۵۰ · نقطه عطف اول: ریشه‌دواندن امید'],
    [100, 'شب ۱۰۰ · نیمه راه حماسه دویست‌شبه'],
    [150, 'شب ۱۵۰ · نقطه عطف دوم: طلیعه پیروزی'],
    [200, 'شب ۲۰۰ · پایان حماسه و آغاز فردا'],
  ]);

  public constructor(totalNights: number = NIGHT_CONFIG.GENERAL.TOTAL_NIGHTS) {
    this.totalNights = Math.max(1, totalNights);
  }

  /** رفتن به شب بعد تا سقف ۲۰۰ شب */
  public increment(): number {
    if (this.currentNight < this.totalNights) {
      this.currentNight += 1;
    }
    this.save();
    return this.currentNight;
  }

  public setCurrent(night: number): void {
    this.currentNight = Math.max(1, Math.min(this.totalNights, Math.round(night)));
    this.save();
  }

  public getCurrent(): number {
    return this.currentNight;
  }

  /** نمایش فارسی قالب‌بندی‌شده مانند «شب ۱۲۳» */
  public getFormatted(): string {
    const persian = this.toPersianDigits(String(this.currentNight));
    return this.displayFormat.replace('{n}', persian);
  }

  public getProgress(): number {
    return Math.min(1, Math.max(0, this.currentNight / this.totalNights));
  }

  public isMilestone(night: number = this.currentNight): boolean {
    return this.milestones.has(night);
  }

  public getMilestoneText(night: number = this.currentNight): string | null {
    return this.milestones.get(night) ?? null;
  }

  public getNightsRemaining(): number {
    return Math.max(0, this.totalNights - this.currentNight);
  }

  public reset(): void {
    this.currentNight = 1;
    this.save();
  }

  public save(): void {
    try {
      window.localStorage.setItem(
        COUNTER_STORAGE_KEY,
        JSON.stringify({ currentNight: this.currentNight, totalNights: this.totalNights })
      );
    } catch {
      // محدودیت حافظه مرورگر نادیده گرفته می‌شود
    }
  }

  public load(): void {
    try {
      const raw = window.localStorage.getItem(COUNTER_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { currentNight?: number };
      if (typeof parsed.currentNight === 'number' && Number.isFinite(parsed.currentNight)) {
        this.currentNight = Math.max(1, Math.min(this.totalNights, Math.round(parsed.currentNight)));
      }
    } catch {
      // داده خراب نادیده گرفته می‌شود
    }
  }

  private toPersianDigits(input: string): string {
    return input.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)] ?? d);
  }
}
