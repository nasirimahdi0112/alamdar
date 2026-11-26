import type { EventCalendar } from './EventCalendar';
import { EventMarker } from './EventMarker';

/**
 * رابط کاربری خط زمانی افقی تقویم در پایین صفحه (CalendarUI):
 * نمایش نقاط رنگی رویدادها، بزرگ‌نمایی و کلیک روی هر شب برای مشاهده جزئیات
 */
export class CalendarUI {
  private readonly calendar: EventCalendar;
  private readonly root: HTMLDivElement;
  private readonly trackEl: HTMLDivElement;
  private readonly detailEl: HTMLDivElement;
  private readonly zoomBadgeEl: HTMLSpanElement;

  private visible = false;
  private zoomLevel = 1;
  private focusedNight = 1;

  public constructor(eventCalendar: EventCalendar, parent: HTMLElement = document.body) {
    this.calendar = eventCalendar;

    this.root = document.createElement('div');
    this.root.className = 'calendar-strip-modal hidden';
    this.root.setAttribute('dir', 'rtl');

    const topBar = document.createElement('div');
    topBar.className = 'calendar-strip-header';

    const title = document.createElement('span');
    title.className = 'calendar-strip-title';
    title.textContent = '📅 تقویم رویدادهای ۲۰۰ شب';

    const controls = document.createElement('div');
    controls.className = 'calendar-strip-controls';

    const zoomOutBtn = document.createElement('button');
    zoomOutBtn.type = 'button';
    zoomOutBtn.className = 'night-btn-sm';
    zoomOutBtn.textContent = '−';
    zoomOutBtn.onclick = () => this.zoomOut();

    this.zoomBadgeEl = document.createElement('span');
    this.zoomBadgeEl.className = 'calendar-zoom-badge';
    this.zoomBadgeEl.textContent = '۱×';

    const zoomInBtn = document.createElement('button');
    zoomInBtn.type = 'button';
    zoomInBtn.className = 'night-btn-sm';
    zoomInBtn.textContent = '+';
    zoomInBtn.onclick = () => this.zoomIn();

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'night-btn-sm';
    closeBtn.textContent = '✕ بستن';
    closeBtn.onclick = () => this.hide();

    controls.append(zoomOutBtn, this.zoomBadgeEl, zoomInBtn, closeBtn);
    topBar.append(title, controls);

    this.trackEl = document.createElement('div');
    this.trackEl.className = 'calendar-strip-track';

    this.detailEl = document.createElement('div');
    this.detailEl.className = 'calendar-strip-detail';

    this.root.append(topBar, this.trackEl, this.detailEl);
    parent.appendChild(this.root);
  }

  public show(): void {
    this.visible = true;
    this.focusedNight = this.calendar.currentNight;
    this.root.classList.remove('hidden');
    this.update();
    this.focusOnNight(this.focusedNight);
  }

  public hide(): void {
    this.visible = false;
    this.root.classList.add('hidden');
  }

  public isVisible(): boolean {
    return this.visible;
  }

  public update(): void {
    if (!this.visible) return;
    this.trackEl.textContent = '';
    const dotSize = Math.round(14 * this.zoomLevel);

    for (let n = 1; n <= this.calendar.totalNights; n++) {
      const events = this.calendar.getEvents(n);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'calendar-night-dot';
      btn.dataset.night = String(n);
      btn.style.minWidth = `${dotSize}px`;
      btn.style.height = `${dotSize}px`;
      btn.title = `شب ${this.toFa(n)}`;

      if (n === this.calendar.currentNight) btn.classList.add('is-current');
      if (n === this.focusedNight) btn.classList.add('is-focused');
      if (n > this.calendar.currentNight) btn.classList.add('is-future');

      if (events.length > 0) {
        btn.style.backgroundColor = EventMarker.getColor(events[0].type);
      }

      btn.onclick = () => this.focusOnNight(n);
      this.trackEl.appendChild(btn);
    }

    this.zoomBadgeEl.textContent = `${this.toFa(this.zoomLevel.toFixed(1))}×`;
    this.renderNightDetails(this.focusedNight);
  }

  public focusOnNight(night: number): void {
    this.focusedNight = Math.max(1, Math.min(this.calendar.totalNights, night));
    const dots = this.trackEl.querySelectorAll<HTMLButtonElement>('.calendar-night-dot');
    dots.forEach((dot) => {
      const isTarget = Number(dot.dataset.night) === this.focusedNight;
      dot.classList.toggle('is-focused', isTarget);
      if (isTarget) {
        dot.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    });
    this.renderNightDetails(this.focusedNight);
  }

  public zoomIn(): void {
    this.zoomLevel = Math.min(2.2, Number((this.zoomLevel + 0.3).toFixed(1)));
    this.update();
  }

  public zoomOut(): void {
    this.zoomLevel = Math.max(0.8, Number((this.zoomLevel - 0.3).toFixed(1)));
    this.update();
  }

  public dispose(): void {
    this.root.remove();
  }

  private renderNightDetails(night: number): void {
    const events = this.calendar.getEvents(night);
    this.detailEl.textContent = '';

    const heading = document.createElement('div');
    heading.className = 'calendar-detail-heading';
    heading.textContent = `شب ${this.toFa(night)} (${this.toFa(events.length)} رویداد ثبت‌شده)`;
    this.detailEl.appendChild(heading);

    if (events.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'calendar-detail-empty';
      empty.textContent = night > this.calendar.currentNight ? 'این شب هنوز فرا نرسیده است.' : 'رویداد خاصی برای این شب ثبت نشده است.';
      this.detailEl.appendChild(empty);
      return;
    }

    for (const ev of events.slice(0, 4)) {
      const item = document.createElement('div');
      item.className = 'calendar-detail-item';
      item.textContent = `${EventMarker.getIcon(ev.type)} ${ev.title} — ${ev.description}`;
      this.detailEl.appendChild(item);
    }
  }

  private toFa(val: number | string): string {
    return String(val).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)] ?? d);
  }
}
