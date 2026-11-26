import type { JournalSystem } from '@/journal/JournalSystem';
import type { CityMemory } from '@/memory/CityMemory';
import { MemoryCategory } from '@/memory/MemoryCategory';
import type { MemoryCategoryId } from '@/memory/types';

/**
 * رابط یکپارچه مرور خاطرات شهر، گراف ارتباطی حافظه و ژورنال شخصی (MemoryJournalUI — کلید J)
 */
export class MemoryJournalUI {
  private readonly cityMemory: CityMemory;
  private readonly journal: JournalSystem;
  private readonly backdrop: HTMLDivElement;
  private readonly listEl: HTMLDivElement;
  private readonly graphCanvas: HTMLCanvasElement;
  private readonly infoEl: HTMLDivElement;
  private readonly influenceEl: HTMLDivElement;
  private readonly filterBar: HTMLDivElement;

  private visible = false;
  private activeCategory: 'ALL' | MemoryCategoryId = 'ALL';
  private searchQuery = '';
  private selectedMemoryId: string | null = null;

  public constructor(cityMemory: CityMemory, journal: JournalSystem, parent: HTMLElement = document.body) {
    this.cityMemory = cityMemory;
    this.journal = journal;

    this.backdrop = document.createElement('div');
    this.backdrop.className = 'night-modal-backdrop hidden';
    this.backdrop.setAttribute('dir', 'rtl');
    this.backdrop.addEventListener('click', (ev) => {
      if (ev.target === this.backdrop) this.hide();
    });

    const modal = document.createElement('div');
    modal.className = 'night-modal-shell memory-journal-shell';

    const header = document.createElement('div');
    header.className = 'night-modal-header';
    const title = document.createElement('h2');
    title.textContent = '📓 ژورنال خاطرات و حافظه شهر';

    const search = document.createElement('input');
    search.type = 'search';
    search.className = 'night-search-input';
    search.placeholder = 'جستجو در خاطرات، مکان‌ها یا شخصیت‌ها...';
    search.oninput = () => {
      this.searchQuery = search.value;
      this.render();
    };

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'night-btn-sm';
    closeBtn.textContent = '✕ بستن (Esc)';
    closeBtn.onclick = () => this.hide();
    header.append(title, search, closeBtn);

    this.filterBar = document.createElement('div');
    this.filterBar.className = 'memory-filter-bar';
    this.buildFilterButtons();

    this.influenceEl = document.createElement('div');
    this.influenceEl.className = 'memory-influence-strip';

    const grid = document.createElement('div');
    grid.className = 'memory-journal-grid';

    this.listEl = document.createElement('div');
    this.listEl.className = 'memory-entries-list';

    const rightPanel = document.createElement('div');
    rightPanel.className = 'memory-graph-panel';

    const graphLabel = document.createElement('div');
    graphLabel.className = 'memory-graph-title';
    graphLabel.textContent = '🕸️ گراف ارتباط خاطرات شهر (روی گره‌ها کلیک کنید)';

    this.graphCanvas = document.createElement('canvas');
    this.graphCanvas.className = 'memory-graph-canvas';
    this.graphCanvas.width = 320;
    this.graphCanvas.height = 240;
    this.graphCanvas.onclick = (ev) => {
      const hit = this.cityMemory.visualization.hitTest(this.graphCanvas, ev.clientX, ev.clientY);
      if (hit) {
        this.selectedMemoryId = hit.id;
        this.render();
      }
    };

    this.infoEl = document.createElement('div');
    this.infoEl.className = 'memory-chain-box';

    rightPanel.append(graphLabel, this.graphCanvas, this.infoEl);
    grid.append(this.listEl, rightPanel);

    modal.append(header, this.filterBar, this.influenceEl, grid);
    this.backdrop.appendChild(modal);
    parent.appendChild(this.backdrop);
  }

  public show(): void {
    this.visible = true;
    this.backdrop.classList.remove('hidden');
    this.render();
  }

  public hide(): void {
    this.visible = false;
    this.backdrop.classList.add('hidden');
  }

  public toggle(): void {
    if (this.visible) this.hide();
    else this.show();
  }

  public isVisible(): boolean {
    return this.visible;
  }

  public render(): void {
    if (!this.visible) return;
    const inf = this.cityMemory.getInfluenceReport();
    this.influenceEl.textContent =
      `کل خاطرات: ${this.toFa(this.cityMemory.getTotalMemories())} · یادداشت‌های ژورنال: ${this.toFa(this.journal.getTotalEntries())} · ` +
      `احساس غالب شهر: ${inf.dominantEmotion} · تاب‌آوری: ${this.toFa(inf.resilienceScore)}٪`;

    let list =
      this.activeCategory === 'ALL'
        ? this.cityMemory.getMemories()
        : this.cityMemory.getMemories(this.activeCategory);

    if (this.searchQuery.trim()) {
      const q = this.searchQuery.trim().toLowerCase();
      list = list.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.description.toLowerCase().includes(q) ||
          m.tags.some((t) => t.toLowerCase().includes(q)) ||
          m.characters.some((c) => c.toLowerCase().includes(q))
      );
    }

    list.sort((a, b) => b.night - a.night || b.timestamp - a.timestamp);
    this.listEl.textContent = '';

    if (list.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'memory-empty-state';
      empty.textContent = 'خاطره‌ای با این معیار یافت نشد.';
      this.listEl.appendChild(empty);
    } else {
      for (const mem of list.slice(0, 60)) {
        const info = MemoryCategory.getInfo(mem.category);
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'memory-card';
        card.style.borderRightColor = info.color;
        if (mem.id === this.selectedMemoryId) card.classList.add('selected');

        const top = document.createElement('div');
        top.className = 'memory-card-top';
        top.textContent = `${info.emoji} شب ${this.toFa(mem.night)} · ${mem.title}`;

        const stars = document.createElement('span');
        stars.className = 'memory-card-stars';
        stars.textContent = '★'.repeat(mem.importance);
        top.appendChild(stars);

        const desc = document.createElement('div');
        desc.className = 'memory-card-desc';
        desc.textContent = mem.description;

        card.append(top, desc);
        card.onclick = () => {
          this.selectedMemoryId = mem.id;
          this.render();
        };
        this.listEl.appendChild(card);
      }
    }

    this.cityMemory.visualization.renderToCanvas(this.graphCanvas, this.cityMemory.graph, this.selectedMemoryId);
    this.renderChainInfo();
  }

  public dispose(): void {
    this.backdrop.remove();
  }

  private buildFilterButtons(): void {
    const items: Array<{ id: 'ALL' | MemoryCategoryId; label: string }> = [
      { id: 'ALL', label: 'همه' },
      ...MemoryCategory.getAll().map((c) => ({ id: c.id, label: `${c.emoji} ${c.name}` })),
    ];

    for (const item of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = item.id === 'ALL' ? 'memory-filter-btn active' : 'memory-filter-btn';
      btn.textContent = item.label;
      btn.onclick = () => {
        this.activeCategory = item.id;
        this.filterBar.querySelectorAll('.memory-filter-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.render();
      };
      this.filterBar.appendChild(btn);
    }
  }

  private renderChainInfo(): void {
    this.infoEl.textContent = '';
    if (!this.selectedMemoryId) {
      const most = this.cityMemory.graph.getMostConnected(3);
      this.infoEl.textContent =
        most.length > 0
          ? `محوری‌ترین خاطرات: ${most.map((m) => m.title).join(' · ')}`
          : 'با پیشروی در شب‌ها، شبکه ارتباطی خاطرات شهر شکل می‌گیرد.';
      return;
    }

    const chain = this.cityMemory.graph.getMemoryChain(this.selectedMemoryId, 2);
    const heading = document.createElement('strong');
    heading.textContent = `زنجیره خاطرات مرتبط (${this.toFa(chain.length)} پیوند):`;
    this.infoEl.appendChild(heading);

    for (const m of chain.slice(0, 5)) {
      const line = document.createElement('div');
      line.className = 'memory-chain-item';
      line.textContent = `• شب ${this.toFa(m.night)}: ${m.title}`;
      this.infoEl.appendChild(line);
    }
  }

  private toFa(val: number | string): string {
    return String(val).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)] ?? d);
  }
}
