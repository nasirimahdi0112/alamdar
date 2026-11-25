import type { Character } from '@/character/Character';
import { CHARACTER_PROFILES } from '@/config/characterConfig';

/**
 * منوی انتخاب کاراکتر تمام‌صفحه با چرخ‌فلک ۶ شخصیت، نمایش زنده مدل سه‌بعدی در پس‌زمینه،
 * آمار (استقامت، قدرت، سرعت، کاریزما)، داستان کوتاه و دکمه انتخاب (کلیک یا Enter)
 */
export class CharacterSelectMenu {
  private readonly characters: Character[];
  private readonly root: HTMLDivElement;
  private readonly nameEl: HTMLHeadingElement;
  private readonly metaEl: HTMLDivElement;
  private readonly storyEl: HTMLParagraphElement;
  private readonly abilityEl: HTMLDivElement;
  private readonly limitEl: HTMLDivElement;
  private readonly statBars: Record<'stamina' | 'strength' | 'speed' | 'charisma', HTMLDivElement>;
  private readonly statVals: Record<'stamina' | 'strength' | 'speed' | 'charisma', HTMLSpanElement>;
  private readonly carouselItems: HTMLButtonElement[] = [];

  private selectedIndex = 0;
  private visible = false;
  private resolveSelection: ((char: Character) => void) | null = null;
  private onPreviewChange: ((char: Character) => void) | null = null;
  private readonly boundKeyDown: (e: KeyboardEvent) => void;

  public constructor(characters: Character[], onPreviewChange?: (char: Character) => void) {
    this.characters = characters;
    this.onPreviewChange = onPreviewChange ?? null;

    this.root = document.createElement('div');
    this.root.className = 'char-select-overlay hidden';

    // نوار عنوان بالا
    const header = document.createElement('div');
    header.className = 'char-select-header';
    const title = document.createElement('h1');
    title.className = 'char-select-title';
    title.textContent = 'انتخاب شخصیت · علم‌دار';
    const sub = document.createElement('div');
    sub.className = 'char-select-sub';
    sub.textContent = 'با کلیدهای جهت‌دار چپ و راست جابجا شوید و با Enter یا کلیک «انتخاب» وارد شهر شوید';
    header.appendChild(title);
    header.appendChild(sub);

    // پنل مشخصات و آمار کاراکتر در سمت راست (مرکز صفحه برای نمایش مدل سه‌بعدی باز است)
    const infoCard = document.createElement('div');
    infoCard.className = 'char-info-card';

    this.nameEl = document.createElement('h2');
    this.nameEl.className = 'char-info-name';
    this.metaEl = document.createElement('div');
    this.metaEl.className = 'char-info-meta';
    this.storyEl = document.createElement('p');
    this.storyEl.className = 'char-info-story';

    const statsWrap = document.createElement('div');
    statsWrap.className = 'char-stats-list';
    const statDefs: ReadonlyArray<{ key: 'stamina' | 'strength' | 'speed' | 'charisma'; label: string }> = [
      { key: 'stamina', label: 'استقامت' },
      { key: 'strength', label: 'قدرت' },
      { key: 'speed', label: 'سرعت' },
      { key: 'charisma', label: 'کاریزما' },
    ];

    const bars = {} as Record<'stamina' | 'strength' | 'speed' | 'charisma', HTMLDivElement>;
    const vals = {} as Record<'stamina' | 'strength' | 'speed' | 'charisma', HTMLSpanElement>;

    for (const def of statDefs) {
      const row = document.createElement('div');
      row.className = 'char-stat-row';

      const head = document.createElement('div');
      head.className = 'char-stat-head';
      const lbl = document.createElement('span');
      lbl.textContent = def.label;
      const val = document.createElement('span');
      val.className = 'char-stat-val';
      head.appendChild(lbl);
      head.appendChild(val);

      const track = document.createElement('div');
      track.className = 'char-stat-track';
      const fill = document.createElement('div');
      fill.className = 'char-stat-fill';
      track.appendChild(fill);

      row.appendChild(head);
      row.appendChild(track);
      statsWrap.appendChild(row);

      bars[def.key] = fill;
      vals[def.key] = val;
    }
    this.statBars = bars;
    this.statVals = vals;

    this.abilityEl = document.createElement('div');
    this.abilityEl.className = 'char-ability-box';
    this.limitEl = document.createElement('div');
    this.limitEl.className = 'char-limit-box';

    infoCard.appendChild(this.nameEl);
    infoCard.appendChild(this.metaEl);
    infoCard.appendChild(this.storyEl);
    infoCard.appendChild(statsWrap);
    infoCard.appendChild(this.abilityEl);
    infoCard.appendChild(this.limitEl);

    // کنترل‌های چرخ‌فلک (چپ و راست) + نوار کارت‌های ۶ شخصیت + دکمه مرکزی انتخاب
    const footer = document.createElement('div');
    footer.className = 'char-select-footer';

    const carouselRow = document.createElement('div');
    carouselRow.className = 'char-carousel-row';

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'char-nav-btn';
    prevBtn.textContent = '❯';
    prevBtn.setAttribute('aria-label', 'شخصیت قبلی');
    prevBtn.addEventListener('click', () => this.step(-1));

    const strip = document.createElement('div');
    strip.className = 'char-carousel-strip';

    for (let i = 0; i < this.characters.length; i++) {
      const ch = this.characters[i];
      const prof = CHARACTER_PROFILES[ch.type];
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'char-carousel-item';
      item.innerHTML = `<span class="char-item-dot" style="background:${prof.accentColor}"></span><span class="char-item-name">${prof.displayName}</span><span class="char-item-role">${prof.occupation}</span>`;
      item.addEventListener('click', () => this.selectIndex(i));
      strip.appendChild(item);
      this.carouselItems.push(item);
    }

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'char-nav-btn';
    nextBtn.textContent = '❮';
    nextBtn.setAttribute('aria-label', 'شخصیت بعدی');
    nextBtn.addEventListener('click', () => this.step(1));

    carouselRow.appendChild(prevBtn);
    carouselRow.appendChild(strip);
    carouselRow.appendChild(nextBtn);

    const confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.className = 'char-confirm-btn';
    confirmBtn.textContent = 'انتخاب و ورود به شب اول';
    confirmBtn.addEventListener('click', () => this.confirm());

    footer.appendChild(carouselRow);
    footer.appendChild(confirmBtn);

    this.root.appendChild(header);
    this.root.appendChild(infoCard);
    this.root.appendChild(footer);
    document.body.appendChild(this.root);

    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.refreshView();
  }

  /** نمایش منو و انتظار تا انتخاب نهایی بازیکن */
  public show(): Promise<Character> {
    this.visible = true;
    this.root.classList.remove('hidden');
    window.addEventListener('keydown', this.boundKeyDown);
    this.refreshView();

    return new Promise<Character>((resolve) => {
      this.resolveSelection = resolve;
    });
  }

  /** پنهان کردن منو و قطع شنونده کلیدها */
  public hide(): void {
    this.visible = false;
    this.root.classList.add('hidden');
    window.removeEventListener('keydown', this.boundKeyDown);
  }

  /** به‌روزرسانی فریم‌به‌فریم منو در صورت باز بودن */
  public update(_dt: number): void {
    // انیمیشن چرخش و Idle مدل سه‌بعدی در CharacterManager (حالت Showcase) به‌صورت زنده اجرا می‌شود
  }

  public isVisible(): boolean {
    return this.visible;
  }

  private step(delta: number): void {
    if (this.characters.length === 0) return;
    const next = (this.selectedIndex + delta + this.characters.length) % this.characters.length;
    this.selectIndex(next);
  }

  private selectIndex(index: number): void {
    this.selectedIndex = index;
    this.refreshView();
  }

  private confirm(): void {
    const chosen = this.characters[this.selectedIndex];
    if (!chosen) return;
    this.hide();
    if (this.resolveSelection) {
      const res = this.resolveSelection;
      this.resolveSelection = null;
      res(chosen);
    }
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (!this.visible) return;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      e.preventDefault();
      this.step(-1);
    } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      e.preventDefault();
      this.step(1);
    } else if (e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      this.confirm();
    }
  }

  private refreshView(): void {
    const char = this.characters[this.selectedIndex];
    if (!char) return;
    const p = CHARACTER_PROFILES[char.type];

    this.nameEl.textContent = p.displayName;
    this.nameEl.style.color = p.accentColor;
    this.metaEl.textContent = `${this.toFa(String(p.age))} ساله · ${p.occupation} · قد ${this.toFa(String(Math.round(p.heightMeters * 100)))} سانتی‌متر`;
    this.storyEl.textContent = p.story;
    this.abilityEl.textContent = `توانایی ویژه: ${p.specialAbility}`;
    this.limitEl.textContent = `چالش: ${p.limitation}`;

    const stats = p.stats;
    for (const key of ['stamina', 'strength', 'speed', 'charisma'] as const) {
      const val = stats[key];
      this.statBars[key].style.width = `${val}%`;
      this.statBars[key].style.backgroundColor = p.accentColor;
      this.statVals[key].textContent = `${this.toFa(String(val))}٪`;
    }

    for (let i = 0; i < this.carouselItems.length; i++) {
      this.carouselItems[i].classList.toggle('active', i === this.selectedIndex);
    }

    if (this.onPreviewChange) {
      this.onPreviewChange(char);
    }
  }

  private toFa(s: string): string {
    return s.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)] ?? d);
  }

  public dispose(): void {
    this.hide();
    this.root.remove();
  }
}
