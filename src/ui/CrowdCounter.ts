/**
 * شمارنده زنده جمعیت در گوشه بالا-راست با فرمت فارسی «جمعیت: ۱,۲۳۴ نفر»، انیمیشن تغییر عدد و رنگ‌بندی سطحی
 */
export class CrowdCounter {
  private readonly root: HTMLDivElement;
  private readonly countEl: HTMLSpanElement;
  private readonly visibleEl: HTMLSpanElement;
  private readonly badgeEl: HTMLSpanElement;

  private displayedCount = 0;
  private targetCount = 0;
  private lastTierClass = 'tier-low';

  public constructor(parent: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'crowd-counter-card tier-low';

    const topRow = document.createElement('div');
    topRow.className = 'crowd-counter-row';

    this.countEl = document.createElement('span');
    this.countEl.className = 'crowd-counter-value';
    this.countEl.textContent = 'جمعیت: ۵۰ نفر';

    this.badgeEl = document.createElement('span');
    this.badgeEl.className = 'crowd-counter-badge hidden';
    this.badgeEl.textContent = 'نقشه حرارتی فعال';

    topRow.appendChild(this.countEl);
    topRow.appendChild(this.badgeEl);

    this.visibleEl = document.createElement('div');
    this.visibleEl.className = 'crowd-counter-sub';
    this.visibleEl.textContent = 'در دید دوربین: ۰ نفر';

    this.root.appendChild(topRow);
    this.root.appendChild(this.visibleEl);
    parent.appendChild(this.root);
  }

  /** به‌روزرسانی نرم عدد جمعیت، رنگ سطح (<۱۰۰ سفید، ۱۰۰-۱۰۰۰ سبز، ۱۰۰۰-۵۰۰۰ آبی، >۵۰۰۰ طلایی) و نشانگر نقشه حرارتی */
  public update(totalCount: number, visibleCount: number, showHeatmap: boolean): void {
    const prevTarget = this.targetCount;
    this.targetCount = Math.max(0, Math.round(totalCount));

    // انیمیشن نرم شمارش به سمت مقدار هدف
    const diff = this.targetCount - this.displayedCount;
    if (Math.abs(diff) <= 1) {
      this.displayedCount = this.targetCount;
    } else {
      this.displayedCount += diff * 0.22;
    }

    const shown = Math.round(this.displayedCount);
    this.countEl.textContent = `جمعیت: ${this.formatPersianNumber(shown)} نفر`;
    this.visibleEl.textContent = `در دید دوربین: ${this.formatPersianNumber(visibleCount)} نفر`;

    if (Math.abs(this.targetCount - prevTarget) >= 5) {
      this.root.classList.remove('pulse-up', 'pulse-down');
      void this.root.offsetWidth;
      this.root.classList.add(this.targetCount > prevTarget ? 'pulse-up' : 'pulse-down');
    }

    const nextTier =
      shown > 5000 ? 'tier-gold' : shown >= 1000 ? 'tier-blue' : shown >= 100 ? 'tier-green' : 'tier-low';
    if (nextTier !== this.lastTierClass) {
      this.root.classList.remove(this.lastTierClass);
      this.root.classList.add(nextTier);
      this.lastTierClass = nextTier;
    }

    this.badgeEl.classList.toggle('hidden', !showHeatmap);
  }

  public setVisible(visible: boolean): void {
    this.root.style.display = visible ? 'flex' : 'none';
  }

  public dispose(): void {
    this.root.remove();
  }

  private formatPersianNumber(n: number): string {
    const withCommas = n.toLocaleString('en-US');
    return withCommas.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)] ?? d);
  }
}
