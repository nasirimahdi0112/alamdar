import DIALOGUE_CONFIG from '@/config/dialogueConfig';
import type { Memory, MemorySystem } from '@/narrative/MemorySystem';
import type { CharacterId, MemoryType } from '@/narrative/types';

const TYPE_LABELS: Readonly<Record<MemoryType, string>> = {
  event: 'رویداد',
  dialogue: 'دیالوگ',
  choice: 'انتخاب',
  emotion: 'احساس',
};

/**
 * ژورنال تمام‌صفحه خاطرات بازیکن با طراحی کاغذ قدیمی، فیلتر اپیزود/شخصیت/نوع، جستجو و خط زمانی
 */
export class MemoryJournal {
  private readonly memorySystem: MemorySystem;
  private readonly overlay: HTMLDivElement;
  private readonly gridEl: HTMLDivElement;
  private readonly timelineEl: HTMLDivElement;
  private readonly searchInput: HTMLInputElement;
  private readonly episodeSelect: HTMLSelectElement;
  private readonly characterSelect: HTMLSelectElement;
  private readonly typeSelect: HTMLSelectElement;

  private visible = false;
  private filterEpisode: number | null = null;
  private filterCharacter: CharacterId | null = null;
  private filterType: MemoryType | null = null;
  private searchQuery = '';

  public constructor(memorySystem: MemorySystem) {
    this.memorySystem = memorySystem;

    this.overlay = document.createElement('div');
    this.overlay.className = 'journal-overlay';

    const paper = document.createElement('div');
    paper.className = 'journal-paper';

    const header = document.createElement('div');
    header.className = 'journal-header';

    const title = document.createElement('h2');
    title.className = 'journal-title';
    title.textContent = 'دفترچه خاطرات ۲۰۰ شب';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'journal-close-btn';
    closeBtn.textContent = 'بستن (J / Esc)';
    closeBtn.addEventListener('click', () => this.hide());

    header.appendChild(title);
    header.appendChild(closeBtn);

    const controls = document.createElement('div');
    controls.className = 'journal-controls';

    this.searchInput = document.createElement('input');
    this.searchInput.type = 'search';
    this.searchInput.className = 'journal-input';
    this.searchInput.placeholder = 'جستجو در خاطرات، نام شخصیت‌ها یا برچسب‌ها...';
    this.searchInput.addEventListener('input', () => {
      this.searchQuery = this.searchInput.value.trim();
      this.update();
    });

    this.episodeSelect = document.createElement('select');
    this.episodeSelect.className = 'journal-select';
    this.episodeSelect.innerHTML = '<option value="">همه اپیزودها</option>';
    for (let ep = 1; ep <= 10; ep++) {
      const opt = document.createElement('option');
      opt.value = String(ep);
      opt.textContent = `اپیزود ${this.toPersianDigits(String(ep))}`;
      this.episodeSelect.appendChild(opt);
    }
    this.episodeSelect.addEventListener('change', () => {
      this.filterEpisode = this.episodeSelect.value ? Number(this.episodeSelect.value) : null;
      this.update();
    });

    this.characterSelect = document.createElement('select');
    this.characterSelect.className = 'journal-select';
    this.characterSelect.innerHTML = '<option value="">همه شخصیت‌ها</option>';
    const chars: CharacterId[] = ['SARA', 'HAJREZA', 'MEHDI', 'FATEMEH', 'YOUSEF', 'DRNOURI'];
    for (const c of chars) {
      const opt = document.createElement('option');
      opt.value = c;
      opt.textContent = DIALOGUE_CONFIG.CHARACTERS[c].name;
      this.characterSelect.appendChild(opt);
    }
    this.characterSelect.addEventListener('change', () => {
      this.filterCharacter = (this.characterSelect.value || null) as CharacterId | null;
      this.update();
    });

    this.typeSelect = document.createElement('select');
    this.typeSelect.className = 'journal-select';
    this.typeSelect.innerHTML =
      '<option value="">همه انواع</option>' +
      '<option value="event">رویداد</option>' +
      '<option value="choice">انتخاب</option>' +
      '<option value="dialogue">دیالوگ</option>' +
      '<option value="emotion">احساس</option>';
    this.typeSelect.addEventListener('change', () => {
      this.filterType = (this.typeSelect.value || null) as MemoryType | null;
      this.update();
    });

    controls.appendChild(this.searchInput);
    controls.appendChild(this.episodeSelect);
    controls.appendChild(this.characterSelect);
    controls.appendChild(this.typeSelect);

    this.gridEl = document.createElement('div');
    this.gridEl.className = 'journal-grid';

    this.timelineEl = document.createElement('div');
    this.timelineEl.className = 'journal-timeline';

    paper.appendChild(header);
    paper.appendChild(controls);
    paper.appendChild(this.gridEl);
    paper.appendChild(this.timelineEl);
    this.overlay.appendChild(paper);
    document.body.appendChild(this.overlay);
  }

  public show(): void {
    this.visible = true;
    this.overlay.classList.add('visible');
    this.update();
  }

  public hide(): void {
    this.visible = false;
    this.overlay.classList.remove('visible');
  }

  public toggle(): boolean {
    if (this.visible) {
      this.hide();
      return false;
    }
    this.show();
    return true;
  }

  public isVisible(): boolean {
    return this.visible;
  }

  public filterByEpisode(episode: number): void {
    this.filterEpisode = episode;
    this.episodeSelect.value = String(episode);
    this.update();
  }

  public filterByCharacter(characterId: CharacterId): void {
    this.filterCharacter = characterId;
    this.characterSelect.value = characterId;
    this.update();
  }

  public search(query: string): Memory[] {
    const q = query.trim().toLowerCase();
    const all = this.memorySystem.getMemories();
    if (!q) return all;
    return all.filter(
      (m) =>
        m.description.toLowerCase().includes(q) ||
        m.tags.some((t) => t.toLowerCase().includes(q)) ||
        m.characters.some((c) => DIALOGUE_CONFIG.CHARACTERS[c].name.includes(q))
    );
  }

  public update(): void {
    let items = this.searchQuery ? this.search(this.searchQuery) : this.memorySystem.getMemories();
    if (this.filterEpisode !== null) {
      items = items.filter((m) => m.episode === this.filterEpisode);
    }
    if (this.filterCharacter !== null) {
      items = items.filter((m) => m.characters.includes(this.filterCharacter!));
    }
    if (this.filterType !== null) {
      items = items.filter((m) => m.type === this.filterType);
    }

    this.gridEl.innerHTML = '';
    if (items.length === 0) {
      const empty = document.createElement('div');
      empty.style.padding = '24px';
      empty.style.color = '#6b4b25';
      empty.textContent = 'هنوز خاطره‌ای با این فیلتر ثبت نشده است. با مردم گفتگو کن و انتخاب‌هایت را رقم بزن.';
      this.gridEl.appendChild(empty);
    } else {
      for (let i = items.length - 1; i >= 0; i--) {
        const m = items[i];
        const card = document.createElement('div');
        card.className = 'memory-card';

        const top = document.createElement('div');
        top.className = 'memory-card-top';
        const nightNum = document.createElement('span');
        nightNum.textContent = `شب ${this.toPersianDigits(String(m.episode))} · ${TYPE_LABELS[m.type]}`;
        const stars = document.createElement('span');
        stars.className = 'memory-stars';
        stars.textContent = '★'.repeat(m.importance);
        top.appendChild(nightNum);
        top.appendChild(stars);

        const desc = document.createElement('div');
        desc.className = 'memory-desc';
        desc.textContent = m.description;

        const tags = document.createElement('div');
        tags.className = 'memory-tags';
        for (const ch of m.characters) {
          const span = document.createElement('span');
          span.className = 'memory-tag';
          span.textContent = DIALOGUE_CONFIG.CHARACTERS[ch].name;
          tags.appendChild(span);
        }
        for (const tg of m.tags) {
          const span = document.createElement('span');
          span.className = 'memory-tag';
          span.textContent = `#${tg}`;
          tags.appendChild(span);
        }

        card.appendChild(top);
        card.appendChild(desc);
        card.appendChild(tags);
        this.gridEl.appendChild(card);
      }
    }

    this.renderTimeline();
  }

  private renderTimeline(): void {
    this.timelineEl.innerHTML = '';
    const allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = `timeline-node${this.filterEpisode === null ? ' active' : ''}`;
    allBtn.textContent = 'کل خط زمانی';
    allBtn.addEventListener('click', () => {
      this.filterEpisode = null;
      this.episodeSelect.value = '';
      this.update();
    });
    this.timelineEl.appendChild(allBtn);

    for (let ep = 1; ep <= 10; ep++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `timeline-node${this.filterEpisode === ep ? ' active' : ''}`;
      btn.textContent = `شب ${this.toPersianDigits(String(ep))}`;
      btn.addEventListener('click', () => this.filterByEpisode(ep));
      this.timelineEl.appendChild(btn);
    }
  }

  private toPersianDigits(text: string): string {
    return text.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)] ?? d);
  }

  public dispose(): void {
    this.overlay.remove();
  }
}
