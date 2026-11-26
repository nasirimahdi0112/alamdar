import type { EventCalendar } from './EventCalendar';
import { EventMarker } from './EventMarker';

const MILESTONES = new Set([1, 7, 30, 50, 100, 150, 200]);

/**
 * نمایشگر خط زمانی کامل ۲۰۰ شب (TimelineView):
 * ۲۰۰ نقطه رنگ‌بندی‌شده بر اساس خلق‌وخوی شب (سخت، خوب، حماسی، معمولی) همراه با ستاره نقاط عطف و جزئیات کلیک‌شونده
 */
export class TimelineView {
  private readonly calendar: EventCalendar;
  private readonly container: HTMLDivElement;
  private readonly stripEl: HTMLDivElement;
  private readonly detailBox: HTMLDivElement;

  private visible = false;
  private selectedNight = 1;
  private visibleStart = 1;
  private visibleEnd = 40;
  private onSelectNight: ((night: number) => void) | null = null;

  public constructor(eventCalendar: EventCalendar, parent: HTMLElement) {
    this.calendar = eventCalendar;

    this.container = document.createElement('div');
    this.container.className = 'timeline-view-wrap';

    const legend = document.createElement('div');
    legend.className = 'timeline-legend';
    legend.innerHTML =
      '<span><i class="tl-swatch mood-epic"></i> حماسی</span>' +
      '<span><i class="tl-swatch mood-good"></i> خوب</span>' +
      '<span><i class="tl-swatch mood-hard"></i> شب سخت</span>' +
      '<span><i class="tl-swatch mood-normal"></i> معمولی</span>' +
      '<span>⭐ نقطه عطف · 🚩 پرچمی · 💥 انفجار</span>';

    this.stripEl = document.createElement('div');
    this.stripEl.className = 'timeline-200-strip';
    this.stripEl.addEventListener('scroll', () => this.recomputeVisibleRange());

    this.detailBox = document.createElement('div');
    this.detailBox.className = 'timeline-detail-box';

    this.container.append(legend, this.stripEl, this.detailBox);
    parent.appendChild(this.container);
  }

  public setOnSelectNight(cb: (night: number) => void): void {
    this.onSelectNight = cb;
  }

  public show(): void {
    this.visible = true;
    this.selectedNight = this.calendar.currentNight;
    this.container.classList.remove('hidden');
    this.update();
    this.scrollToNight(this.selectedNight);
  }

  public hide(): void {
    this.visible = false;
    this.container.classList.add('hidden');
  }

  public update(): void {
    if (!this.visible) return;
    this.stripEl.textContent = '';

    for (let n = 1; n <= this.calendar.totalNights; n++) {
      const mood = this.calendar.getNightMood(n);
      const events = this.calendar.getEvents(n);
      const isMilestone = MILESTONES.has(n);
      const hasExplosion = events.some((e) => e.type === 'EXPLOSION');
      const hasFlagHighlight = n === 1 || n === 50 || n === 100 || n === 200 || events.some((e) => e.type === 'GATHERING');

      const node = document.createElement('button');
      node.type = 'button';
      node.className = `timeline-night-node mood-${mood}`;
      node.dataset.night = String(n);
      if (n === this.calendar.currentNight) node.classList.add('is-current');
      if (n === this.selectedNight) node.classList.add('is-selected');
      if (isMilestone) node.classList.add('is-milestone');

      const badge = document.createElement('span');
      badge.className = 'timeline-node-badge';
      badge.textContent = isMilestone ? '⭐' : hasExplosion ? '💥' : hasFlagHighlight ? '🚩' : '';

      const num = document.createElement('span');
      num.className = 'timeline-node-num';
      num.textContent = this.toFa(n);

      node.append(badge, num);
      node.onclick = () => {
        this.selectedNight = n;
        this.updateSelectionHighlight();
        this.renderDetails(n);
        this.onSelectNight?.(n);
      };
      this.stripEl.appendChild(node);
    }

    this.renderDetails(this.selectedNight);
    this.recomputeVisibleRange();
  }

  public scrollToNight(night: number): void {
    this.selectedNight = Math.max(1, Math.min(this.calendar.totalNights, night));
    const target = this.stripEl.querySelector<HTMLButtonElement>(`[data-night="${this.selectedNight}"]`);
    target?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    this.updateSelectionHighlight();
    this.renderDetails(this.selectedNight);
  }

  public getVisibleRange(): [number, number] {
    return [this.visibleStart, this.visibleEnd];
  }

  public dispose(): void {
    this.container.remove();
  }

  private updateSelectionHighlight(): void {
    const nodes = this.stripEl.querySelectorAll<HTMLButtonElement>('.timeline-night-node');
    nodes.forEach((n) => n.classList.toggle('is-selected', Number(n.dataset.night) === this.selectedNight));
  }

  private recomputeVisibleRange(): void {
    const itemWidth = 44;
    const start = Math.max(1, Math.floor(Math.abs(this.stripEl.scrollLeft) / itemWidth) + 1);
    const span = Math.max(8, Math.ceil(this.stripEl.clientWidth / itemWidth));
    this.visibleStart = start;
    this.visibleEnd = Math.min(this.calendar.totalNights, start + span);
  }

  private renderDetails(night: number): void {
    this.detailBox.textContent = '';
    const events = this.calendar.getEvents(night);
    const header = document.createElement('div');
    header.className = 'timeline-detail-header';
    header.textContent = `جزئیات شب ${this.toFa(night)} ${MILESTONES.has(night) ? '· ⭐ نقطه عطف تاریخی' : ''}`;
    this.detailBox.appendChild(header);

    if (events.length === 0) {
      const p = document.createElement('p');
      p.className = 'timeline-detail-empty';
      p.textContent =
        night > this.calendar.currentNight
          ? 'شب آینده — در انتظار رقم خوردن داستان شما.'
          : 'در این شب رویداد اضطراری ثبت نشده است؛ میدان در آرامش شبانه بود.';
      this.detailBox.appendChild(p);
      return;
    }

    for (const ev of events) {
      const row = document.createElement('div');
      row.className = 'timeline-event-row';
      row.style.borderRightColor = EventMarker.getColor(ev.type);
      const title = document.createElement('strong');
      title.textContent = `${EventMarker.getIcon(ev.type)} ${ev.title}`;
      const desc = document.createElement('span');
      desc.textContent = ev.description;
      row.append(title, desc);
      this.detailBox.appendChild(row);
    }
  }

  private toFa(val: number | string): string {
    return String(val).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)] ?? d);
  }
}
