import type { EventCalendar } from '@/calendar/EventCalendar';
import { TimelineView } from '@/calendar/TimelineView';

/**
 * پنجره کامل تقویم و خط زمانی ۲۰۰ شب (TimelineUI — کلید N):
 * میزبانی TimelineView، جستجوی رویدادها، فیلتر سریع و پرش به شب جاری
 */
export class TimelineUI {
  private readonly calendar: EventCalendar;
  private readonly backdrop: HTMLDivElement;
  private readonly timelineView: TimelineView;
  private readonly searchResultEl: HTMLDivElement;
  private visible = false;

  public constructor(eventCalendar: EventCalendar, parent: HTMLElement = document.body) {
    this.calendar = eventCalendar;

    this.backdrop = document.createElement('div');
    this.backdrop.className = 'night-modal-backdrop hidden';
    this.backdrop.setAttribute('dir', 'rtl');
    this.backdrop.addEventListener('click', (ev) => {
      if (ev.target === this.backdrop) this.hide();
    });

    const modal = document.createElement('div');
    modal.className = 'night-modal-shell timeline-modal-shell';

    const header = document.createElement('div');
    header.className = 'night-modal-header';

    const title = document.createElement('h2');
    title.textContent = '📅 تقویم و خط زمانی ۲۰۰ شب حماسه';

    const searchInput = document.createElement('input');
    searchInput.type = 'search';
    searchInput.className = 'night-search-input';
    searchInput.placeholder = 'جستجوی رویداد یا شماره شب...';
    searchInput.oninput = () => this.renderSearch(searchInput.value);

    const todayBtn = document.createElement('button');
    todayBtn.type = 'button';
    todayBtn.className = 'night-btn-sm';
    todayBtn.textContent = '🌙 شب جاری';
    todayBtn.onclick = () => this.timelineView.scrollToNight(this.calendar.currentNight);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'night-btn-sm';
    closeBtn.textContent = '✕ بستن (Esc)';
    closeBtn.onclick = () => this.hide();

    header.append(title, searchInput, todayBtn, closeBtn);

    const body = document.createElement('div');
    body.className = 'timeline-modal-body';

    this.searchResultEl = document.createElement('div');
    this.searchResultEl.className = 'timeline-search-results hidden';

    this.timelineView = new TimelineView(this.calendar, body);
    body.appendChild(this.searchResultEl);

    modal.append(header, body);
    this.backdrop.appendChild(modal);
    parent.appendChild(this.backdrop);
  }

  public show(): void {
    this.visible = true;
    this.backdrop.classList.remove('hidden');
    this.timelineView.show();
  }

  public hide(): void {
    this.visible = false;
    this.backdrop.classList.add('hidden');
    this.timelineView.hide();
  }

  public toggle(): void {
    if (this.visible) this.hide();
    else this.show();
  }

  public isVisible(): boolean {
    return this.visible;
  }

  public refresh(): void {
    if (this.visible) this.timelineView.update();
  }

  public dispose(): void {
    this.timelineView.dispose();
    this.backdrop.remove();
  }

  private renderSearch(query: string): void {
    const q = query.trim();
    if (!q) {
      this.searchResultEl.classList.add('hidden');
      this.searchResultEl.textContent = '';
      return;
    }

    const hits = this.calendar.search(q).slice(0, 6);
    this.searchResultEl.textContent = '';
    this.searchResultEl.classList.remove('hidden');

    if (hits.length === 0) {
      this.searchResultEl.textContent = 'نتیجه‌ای در تقویم ۲۰۰ شب پیدا نشد.';
      return;
    }

    for (const hit of hits) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'timeline-search-hit';
      btn.textContent = `شب ${this.toFa(hit.night)}: ${hit.title}`;
      btn.onclick = () => {
        this.timelineView.scrollToNight(hit.night);
        this.searchResultEl.classList.add('hidden');
      };
      this.searchResultEl.appendChild(btn);
    }
  }

  private toFa(val: number | string): string {
    return String(val).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)] ?? d);
  }
}
