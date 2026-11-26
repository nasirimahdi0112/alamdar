import type { JournalEntry } from './JournalEntry';
import type { JournalSystem } from './JournalSystem';
import type { JournalCategory } from './types';

const JOURNAL_TABS: readonly { readonly id: JournalCategory; readonly label: string }[] = [
  { id: 'all', label: 'همه' },
  { id: 'event', label: 'رویدادها' },
  { id: 'dialogue', label: 'دیالوگ‌ها' },
  { id: 'choice', label: 'انتخاب‌ها' },
  { id: 'emotion', label: 'احساسات' },
  { id: 'location', label: 'مکان‌ها' },
];

const CATEGORY_ICONS: Readonly<Record<string, string>> = {
  event: '⚡',
  dialogue: '💬',
  choice: '🌿',
  emotion: '❤️',
  location: '📍',
  person: '👤',
  weather: '🌧️',
};

/**
 * رابط کاربری ژورنال شخصی بازیکن (JournalUI):
 * طراحی الهام‌گرفته از دفترچه کاغذی قدیمی، دسته‌بندی تب‌ها، جستجو، نقشه مکان‌ها و صفحه‌بندی
 */
export class JournalUI {
  private readonly journal: JournalSystem;
  private readonly root: HTMLDivElement;
  private readonly listEl: HTMLDivElement;
  private readonly detailEl: HTMLDivElement;
  private readonly mapCanvas: HTMLCanvasElement;
  private readonly pageLabelEl: HTMLSpanElement;
  private readonly tabButtons: Map<JournalCategory, HTMLButtonElement> = new Map();

  private visible = false;
  private selectedEntryId: string | null = null;

  public constructor(journalSystem: JournalSystem, parent: HTMLElement = document.body) {
    this.journal = journalSystem;

    this.root = document.createElement('div');
    this.root.className = 'parchment-journal-backdrop hidden';
    this.root.setAttribute('dir', 'rtl');
    this.root.addEventListener('click', (ev) => {
      if (ev.target === this.root) this.hide();
    });

    const book = document.createElement('div');
    book.className = 'parchment-journal-book';

    const header = document.createElement('div');
    header.className = 'parchment-header';
    const title = document.createElement('h2');
    title.textContent = '📖 دفترچه خاطرات ۲۰۰ شب';

    const searchInput = document.createElement('input');
    searchInput.type = 'search';
    searchInput.className = 'parchment-search';
    searchInput.placeholder = 'جستجو در خاطرات، شخصیت‌ها یا شماره شب...';
    searchInput.oninput = () => this.search(searchInput.value);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'parchment-close-btn';
    closeBtn.textContent = '✕ بستن (Esc)';
    closeBtn.onclick = () => this.hide();

    header.append(title, searchInput, closeBtn);

    const tabs = document.createElement('div');
    tabs.className = 'parchment-tabs';
    for (const tab of JOURNAL_TABS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'parchment-tab';
      btn.textContent = tab.label;
      btn.onclick = () => this.filterByCategory(tab.id);
      this.tabButtons.set(tab.id, btn);
      tabs.appendChild(btn);
    }

    const content = document.createElement('div');
    content.className = 'parchment-grid';

    this.listEl = document.createElement('div');
    this.listEl.className = 'parchment-list';

    const sideCol = document.createElement('div');
    sideCol.className = 'parchment-side';
    this.detailEl = document.createElement('div');
    this.detailEl.className = 'parchment-detail';

    this.mapCanvas = document.createElement('canvas');
    this.mapCanvas.className = 'parchment-map-canvas';
    this.mapCanvas.width = 240;
    this.mapCanvas.height = 150;
    sideCol.append(this.detailEl, this.mapCanvas);

    content.append(this.listEl, sideCol);

    const pager = document.createElement('div');
    pager.className = 'parchment-pager';
    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'parchment-page-btn';
    prevBtn.textContent = '→ صفحه قبل';
    prevBtn.onclick = () => this.setPage(this.journal.getCurrentPage() - 1);

    this.pageLabelEl = document.createElement('span');
    this.pageLabelEl.className = 'parchment-page-info';

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'parchment-page-btn';
    nextBtn.textContent = 'صفحه بعد ←';
    nextBtn.onclick = () => this.setPage(this.journal.getCurrentPage() + 1);

    pager.append(prevBtn, this.pageLabelEl, nextBtn);

    book.append(header, tabs, content, pager);
    this.root.appendChild(book);
    parent.appendChild(this.root);
    this.syncTabHighlight('all');
  }

  public show(): void {
    this.visible = true;
    this.root.classList.remove('hidden');
    this.update();
  }

  public hide(): void {
    this.visible = false;
    this.root.classList.add('hidden');
  }

  public toggle(): void {
    if (this.visible) this.hide();
    else this.show();
  }

  public isVisible(): boolean {
    return this.visible;
  }

  public update(): void {
    if (!this.visible) return;
    const entries = this.journal.getEntries(this.journal.getCurrentPage());
    this.listEl.textContent = '';

    if (entries.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'parchment-empty';
      empty.textContent = 'هنوز خاطره‌ای با این فیلتر ثبت نشده است.';
      this.listEl.appendChild(empty);
      this.renderDetail(null);
    } else {
      let activeEntry: JournalEntry | null = null;
      for (const entry of entries) {
        if (entry.id === this.selectedEntryId) activeEntry = entry;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'parchment-entry-card';
        if (entry.id === this.selectedEntryId) card.classList.add('selected');

        const top = document.createElement('div');
        top.className = 'parchment-entry-top';
        top.textContent = `${CATEGORY_ICONS[entry.category] ?? '✦'} شب ${this.toFa(entry.night)} · ${entry.title}`;

        const snippet = document.createElement('div');
        snippet.className = 'parchment-entry-snippet';
        snippet.textContent = entry.content;

        card.append(top, snippet);
        card.onclick = () => {
          entry.markRead();
          this.selectedEntryId = entry.id;
          this.update();
        };
        this.listEl.appendChild(card);
      }
      this.renderDetail(activeEntry ?? entries[0]);
    }

    this.pageLabelEl.textContent = `صفحه ${this.toFa(this.journal.getCurrentPage())} از ${this.toFa(this.journal.getTotalPages())} (${this.toFa(this.journal.getTotalEntries())} خاطره)`;
    this.journal.journalMap.renderToCanvas(this.mapCanvas, this.journal.getEntries());
  }

  public setPage(page: number): void {
    this.journal.setPage(page);
    this.update();
  }

  public filterByCategory(category: string): void {
    const cat = category as JournalCategory;
    this.journal.setCategoryFilter(cat);
    this.syncTabHighlight(cat);
    this.update();
  }

  public search(query: string): void {
    this.journal.searchEntries(query);
    this.update();
  }

  public dispose(): void {
    this.root.remove();
  }

  private syncTabHighlight(active: JournalCategory): void {
    for (const [id, btn] of this.tabButtons.entries()) {
      btn.classList.toggle('active', id === active);
    }
  }

  private renderDetail(entry: JournalEntry | null): void {
    this.detailEl.textContent = '';
    if (!entry) {
      this.detailEl.textContent = 'روی یکی از خاطرات کلیک کنید تا جزئیات کامل آن نمایش داده شود.';
      return;
    }
    const h3 = document.createElement('h3');
    h3.textContent = entry.title;
    const meta = document.createElement('div');
    meta.className = 'parchment-detail-meta';
    meta.textContent = `شب ${this.toFa(entry.night)} · حال‌وهوا: ${entry.mood}${entry.characters.length ? ` · افراد: ${entry.characters.join('، ')}` : ''}`;
    const body = document.createElement('p');
    body.textContent = entry.content;
    this.detailEl.append(h3, meta, body);
  }

  private toFa(val: number | string): string {
    return String(val).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)] ?? d);
  }
}
