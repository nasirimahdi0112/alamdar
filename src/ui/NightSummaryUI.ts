import type { NightSummary } from '@/night/NightSummary';

/**
 * صفحه نیمه‌شفاف خلاصه پایان شب (NightSummaryUI):
 * نمایش آمار شب، مهم‌ترین رویدادها (۳ مورد)، خاطرات ایجادشده، دستاوردها و دکمه ادامه به شب بعد
 */
export class NightSummaryUI {
  private readonly backdrop: HTMLDivElement;
  private readonly titleEl: HTMLHeadingElement;
  private readonly statsGridEl: HTMLDivElement;
  private readonly highlightsListEl: HTMLUListElement;
  private readonly metaEl: HTMLDivElement;
  private readonly continueBtn: HTMLButtonElement;

  private visible = false;
  private pendingResolve: (() => void) | null = null;

  public constructor(parent: HTMLElement = document.body) {
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'night-summary-backdrop hidden';
    this.backdrop.setAttribute('dir', 'rtl');

    const card = document.createElement('div');
    card.className = 'night-summary-card';

    this.titleEl = document.createElement('h2');
    this.titleEl.className = 'night-summary-title';

    this.statsGridEl = document.createElement('div');
    this.statsGridEl.className = 'night-summary-stats';

    const hlHeading = document.createElement('h3');
    hlHeading.className = 'night-summary-section-title';
    hlHeading.textContent = '✨ مهم‌ترین رویدادهای این شب';

    this.highlightsListEl = document.createElement('ul');
    this.highlightsListEl.className = 'night-summary-highlights';

    this.metaEl = document.createElement('div');
    this.metaEl.className = 'night-summary-meta';

    this.continueBtn = document.createElement('button');
    this.continueBtn.type = 'button';
    this.continueBtn.className = 'night-summary-continue-btn';
    this.continueBtn.textContent = 'ادامه به شب بعد ←';
    this.continueBtn.onclick = () => this.resolveAndHide();

    card.append(this.titleEl, this.statsGridEl, hlHeading, this.highlightsListEl, this.metaEl, this.continueBtn);
    this.backdrop.appendChild(card);
    parent.appendChild(this.backdrop);
  }

  /** نمایش خلاصه شب و انتظار تا کلیک بازیکن روی دکمه ادامه */
  public show(summary: NightSummary, isPreview = false): Promise<void> {
    this.visible = true;
    this.titleEl.textContent = isPreview
      ? `گزارش لحظه‌ای شب ${this.toFa(summary.nightNumber)}`
      : `شب ${this.toFa(summary.nightNumber)} به پایان رسید`;
    this.continueBtn.textContent = isPreview ? 'بازگشت به شب جاری' : 'آغاز شب بعد ←';

    this.statsGridEl.textContent = '';
    const min = Math.floor(summary.duration / 60);
    const sec = summary.duration % 60;
    const moraleSign = summary.moraleChange >= 0 ? '+' : '−';
    const statItems: Array<[string, string]> = [
      ['مدت شب', `${this.toFa(min)} دقیقه و ${this.toFa(sec)} ثانیه`],
      ['رویدادها', `${this.toFa(summary.eventsCompleted)} از ${this.toFa(summary.eventsTotal)}`],
      ['اوج جمعیت', `${this.toFa(summary.crowdPeak)} نفر`],
      ['تغییر روحیه', `${this.toFa(summary.moraleEnd)}٪ (${moraleSign}${this.toFa(Math.abs(summary.moraleChange))})`],
      ['وضعیت پرچم', summary.flagStatus],
      ['امتیاز شب', this.toFa(summary.score)],
    ];

    for (const [label, value] of statItems) {
      const box = document.createElement('div');
      box.className = 'night-summary-stat-box';
      const l = document.createElement('span');
      l.className = 'night-stat-label';
      l.textContent = label;
      const v = document.createElement('strong');
      v.className = 'night-stat-value';
      v.textContent = value;
      box.append(l, v);
      this.statsGridEl.appendChild(box);
    }

    this.highlightsListEl.textContent = '';
    for (const hl of summary.getHighlights().slice(0, 3)) {
      const li = document.createElement('li');
      li.textContent = hl;
      this.highlightsListEl.appendChild(li);
    }

    const achText =
      summary.achievementsUnlocked.length > 0
        ? ` · دستاوردها: ${summary.achievementsUnlocked.join('، ')}`
        : '';
    this.metaEl.textContent = `خاطرات ثبت‌شده در این شب: ${this.toFa(summary.memoriesCreated)} مورد${achText}`;

    this.backdrop.classList.remove('hidden');

    return new Promise<void>((resolve) => {
      this.pendingResolve = resolve;
    });
  }

  public hide(): void {
    this.resolveAndHide();
  }

  public isVisible(): boolean {
    return this.visible;
  }

  public dispose(): void {
    this.resolveAndHide();
    this.backdrop.remove();
  }

  private resolveAndHide(): void {
    this.visible = false;
    this.backdrop.classList.add('hidden');
    const res = this.pendingResolve;
    this.pendingResolve = null;
    res?.();
  }

  private toFa(val: number | string): string {
    return String(val).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)] ?? d);
  }
}
