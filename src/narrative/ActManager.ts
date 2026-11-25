import type { ActData } from './types';

/**
 * مدیر ۷ پرده حماسی روایت «علم‌دار: ۲۰۰ شب حماسه»
 */
export class ActManager {
  private readonly acts: ActData[];
  private currentActNumber = 1;

  public constructor() {
    this.acts = [
      { number: 1, title: 'پرده اول', subtitle: 'بیداری در شب اول', episodes: [1, 2, 3, 4, 5] },
      { number: 2, title: 'پرده دوم', subtitle: 'همبستگی کوچه‌ها و محله‌ها', episodes: [6, 7, 8, 9, 10] },
      { number: 3, title: 'پرده سوم', subtitle: 'طوفان و ایستادگی', episodes: [11, 12, 13, 14, 15] },
      { number: 4, title: 'پرده چهارم', subtitle: 'شب‌های بلند زمستان', episodes: [16, 17, 18, 19, 20] },
      { number: 5, title: 'پرده پنجم', subtitle: 'صدای چهارصد شهر', episodes: [21, 22, 23, 24, 25] },
      { number: 6, title: 'پرده ششم', subtitle: 'آزمون ناامیدی و برخاستن', episodes: [26, 27, 28, 29, 30] },
      { number: 7, title: 'پرده هفتم', subtitle: 'شب دویستم و فردا', episodes: [31, 32, 33, 34, 35, 36, 37, 38, 39, 40] },
    ];
  }

  public getAct(actNumber: number): ActData {
    return this.acts.find((a) => a.number === actNumber) ?? this.acts[0];
  }

  public getActForEpisode(episodeNumber: number): ActData {
    const found = this.acts.find((a) => a.episodes.includes(episodeNumber));
    return found ?? this.acts[Math.min(this.acts.length - 1, Math.floor((episodeNumber - 1) / 5))];
  }

  public setCurrentAct(actNumber: number): void {
    this.currentActNumber = Math.max(1, Math.min(this.acts.length, actNumber));
  }

  public getCurrentAct(): ActData {
    return this.getAct(this.currentActNumber);
  }

  public getAllActs(): readonly ActData[] {
    return this.acts;
  }
}
