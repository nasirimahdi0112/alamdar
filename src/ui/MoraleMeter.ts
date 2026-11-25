import type { MoraleLevel } from '@/crowd/types';

const LEVEL_LABELS: Readonly<Record<MoraleLevel, string>> = {
  low: 'پایین',
  medium: 'متوسط',
  high: 'بالا',
  epic: 'حماسی',
};

/**
 * نوار افقی روحیه ملی در گوشه بالا-چپ با رنگ‌بندی ۴ سطحی (قرمز/زرد/سبز/طلایی درخشان)،
 * انیمیشن ضربان حالت حماسی و بنر زنده شعار و رویدادهای جمعیت
 */
export class MoraleMeter {
  private readonly root: HTMLDivElement;
  private readonly valueEl: HTMLSpanElement;
  private readonly levelEl: HTMLSpanElement;
  private readonly fillEl: HTMLDivElement;
  private readonly chantBannerEl: HTMLDivElement;
  private readonly chantTextEl: HTMLSpanElement;
  private readonly chantMetaEl: HTMLSpanElement;
  private readonly eventBadgeEl: HTMLDivElement;

  private lastLevel: MoraleLevel = 'medium';

  public constructor(parent: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'morale-meter-wrap morale-medium';

    const header = document.createElement('div');
    header.className = 'morale-meter-header';

    const title = document.createElement('span');
    title.className = 'morale-meter-title';
    title.textContent = 'روحیه ملی';

    const rightMeta = document.createElement('div');
    rightMeta.className = 'morale-meter-meta';

    this.levelEl = document.createElement('span');
    this.levelEl.className = 'morale-meter-level';
    this.levelEl.textContent = 'متوسط';

    this.valueEl = document.createElement('span');
    this.valueEl.className = 'morale-meter-value';
    this.valueEl.textContent = '۵۰٪';

    rightMeta.appendChild(this.levelEl);
    rightMeta.appendChild(this.valueEl);
    header.appendChild(title);
    header.appendChild(rightMeta);

    const track = document.createElement('div');
    track.className = 'morale-meter-track';

    this.fillEl = document.createElement('div');
    this.fillEl.className = 'morale-meter-fill';
    this.fillEl.style.width = '50%';
    track.appendChild(this.fillEl);

    // نشانگر شعار فعال جمعی
    this.chantBannerEl = document.createElement('div');
    this.chantBannerEl.className = 'crowd-chant-banner hidden';

    this.chantTextEl = document.createElement('span');
    this.chantTextEl.className = 'crowd-chant-text';

    this.chantMetaEl = document.createElement('span');
    this.chantMetaEl.className = 'crowd-chant-meta';

    this.chantBannerEl.appendChild(this.chantTextEl);
    this.chantBannerEl.appendChild(this.chantMetaEl);

    // نشانگر رویداد فعال (انفجار، باران، خبر خوش و ...)
    this.eventBadgeEl = document.createElement('div');
    this.eventBadgeEl.className = 'crowd-event-badge hidden';

    this.root.appendChild(header);
    this.root.appendChild(track);
    this.root.appendChild(this.chantBannerEl);
    this.root.appendChild(this.eventBadgeEl);
    parent.appendChild(this.root);
  }

  public update(
    morale: number,
    level: MoraleLevel,
    isChanting: boolean,
    chantText: string | null,
    chanterCount: number,
    activeEventLabel: string | null
  ): void {
    const pct = Math.max(0, Math.min(100, Math.round(morale)));
    this.fillEl.style.width = `${pct}%`;
    this.valueEl.textContent = `${this.toFa(String(pct))}٪`;
    this.levelEl.textContent = LEVEL_LABELS[level];

    if (level !== this.lastLevel) {
      this.root.classList.remove(`morale-${this.lastLevel}`);
      this.root.classList.add(`morale-${level}`);
      this.lastLevel = level;
    }

    if (isChanting && chantText) {
      this.chantBannerEl.classList.remove('hidden');
      this.chantTextEl.textContent = `«${chantText}»`;
      this.chantMetaEl.textContent = `${this.toFa(String(chanterCount))} هم‌صدا`;
    } else {
      this.chantBannerEl.classList.add('hidden');
    }

    if (activeEventLabel) {
      this.eventBadgeEl.classList.remove('hidden');
      this.eventBadgeEl.textContent = activeEventLabel;
    } else {
      this.eventBadgeEl.classList.add('hidden');
    }
  }

  public setVisible(visible: boolean): void {
    this.root.style.display = visible ? 'flex' : 'none';
  }

  public dispose(): void {
    this.root.remove();
  }

  private toFa(s: string): string {
    return s.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)] ?? d);
  }
}
