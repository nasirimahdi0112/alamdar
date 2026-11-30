import type { EpisodeData } from '@/narrative/types';

/**
 * کارت تمام‌صفحه عنوان اپیزود با انیمیشن فید ۲ ثانیه‌ای، نمایش پرده، شماره اپیزود و نام آن
 */
export class EpisodeTitleCard {
  private readonly overlay: HTMLDivElement;
  private readonly actEl: HTMLDivElement;
  private readonly numEl: HTMLDivElement;
  private readonly titleEl: HTMLDivElement;
  private readonly hintEl: HTMLDivElement;

  private activeResolve: (() => void) | null = null;
  private activeTimers: number[] = [];

  public constructor() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'episode-card-overlay';

    this.actEl = document.createElement('div');
    this.actEl.className = 'episode-card-act';

    this.numEl = document.createElement('div');
    this.numEl.className = 'episode-card-num';

    this.titleEl = document.createElement('div');
    this.titleEl.className = 'episode-card-title';

    this.hintEl = document.createElement('div');
    this.hintEl.className = 'episode-card-hint';
    this.hintEl.textContent = 'برای ادامه کلیک کنید...';

    this.overlay.appendChild(this.actEl);
    this.overlay.appendChild(this.numEl);
    this.overlay.appendChild(this.titleEl);
    this.overlay.appendChild(this.hintEl);
    this.overlay.addEventListener('click', () => this.finishEarly());
    document.body.appendChild(this.overlay);
  }

  /** نمایش سینمایی عنوان اپیزود (۲ ثانیه فید این + ۱.۲ ثانیه مکث + ۲ ثانیه فید اوت) */
  public show(episode: EpisodeData, onChime?: () => void): Promise<void> {
    this.clearTimers();
    this.actEl.textContent = episode.actTitle;
    this.numEl.textContent = `اپیزود ${this.toPersianDigits(String(episode.number))}`;
    this.titleEl.textContent = episode.title;

    this.overlay.classList.add('mounted');
    onChime?.();

    return new Promise<void>((resolve) => {
      this.activeResolve = resolve;

      const t1 = window.setTimeout(() => {
        this.overlay.classList.add('visible');
      }, 40);

      const t2 = window.setTimeout(() => {
        this.overlay.classList.remove('visible');
      }, 3200);

      const t3 = window.setTimeout(() => {
        this.completeShow();
      }, 5200);

      this.activeTimers.push(t1, t2, t3);
    });
  }

  public isVisible(): boolean {
    return this.overlay.classList.contains('mounted');
  }

  public finishEarly(): void {
    if (!this.activeResolve) return;
    this.clearTimers();
    this.overlay.classList.remove('visible');
    const t = window.setTimeout(() => this.completeShow(), 250);
    this.activeTimers.push(t);
  }

  public hide(): void {
    this.clearTimers();
    this.overlay.classList.remove('visible');
    this.overlay.classList.remove('mounted');
    if (this.activeResolve) {
      const fn = this.activeResolve;
      this.activeResolve = null;
      fn();
    }
  }

  private completeShow(): void {
    this.overlay.classList.remove('mounted');
    this.overlay.classList.remove('visible');
    const fn = this.activeResolve;
    this.activeResolve = null;
    fn?.();
  }

  private clearTimers(): void {
    for (const id of this.activeTimers) {
      window.clearTimeout(id);
    }
    this.activeTimers = [];
  }

  private toPersianDigits(text: string): string {
    return text.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)] ?? d);
  }

  public dispose(): void {
    this.hide();
    this.overlay.remove();
  }
}
