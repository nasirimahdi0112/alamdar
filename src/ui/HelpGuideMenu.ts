/**
 * پنجره راهنمای جامع کلیدها و کنترل‌های بازی «علم‌دار: ۲۰۰ شب حماسه»
 * قابل دسترسی با کلید H یا دکمه راهنما در HUD، همراه با دسته‌بندی و جستجوی فوری
 */

type HelpCategoryId = 'all' | 'movement' | 'camera' | 'world' | 'crowd' | 'system';

interface ControlGuideItem {
  readonly category: Exclude<HelpCategoryId, 'all'>;
  readonly keys: readonly string[];
  readonly persianHint?: string;
  readonly title: string;
  readonly effect: string;
}

const HELP_CATEGORIES: ReadonlyArray<{ id: HelpCategoryId; label: string }> = [
  { id: 'all', label: 'همه کلیدها' },
  { id: 'movement', label: 'حرکت و پرچم' },
  { id: 'camera', label: 'دوربین و شخصیت' },
  { id: 'world', label: '۲۰۰ شب و شهر' },
  { id: 'crowd', label: 'جمعیت و دیالوگ' },
  { id: 'system', label: 'سیستم و تنظیمات' },
];

const CONTROL_ITEMS: readonly ControlGuideItem[] = [
  // حرکت، فیزیک و پرچم
  {
    category: 'movement',
    keys: ['W', 'A', 'S', 'D'],
    persianHint: 'ص · ش · س · ی',
    title: 'حرکت کاراکتر و جابه‌جایی',
    effect: 'حرکت شخصیت فعال در چهار جهت خیابان‌ها و میدان؛ در حالت پرواز آزاد دوربین را جابه‌جا می‌کند.',
  },
  {
    category: 'movement',
    keys: ['Shift'],
    title: 'دویدن سریع (نگه‌داشتن)',
    effect: 'سرعت حرکت شخصیت را افزایش می‌دهد (با مصرف متعادل استامینا) و در پرواز آزاد سرعت دوربین را بیشتر می‌کند.',
  },
  {
    category: 'movement',
    keys: ['Ctrl'],
    title: 'اسپرینت / دویدن حداکثری',
    effect: 'حداکثر سرعت دویدن برای عبور سریع از میان جمعیت و خیابان‌ها با مصرف بالاتر استامینا.',
  },
  {
    category: 'movement',
    keys: ['Space'],
    title: 'پرش · ادامه دیالوگ · رد کات‌سین',
    effect: 'پرش شخصیت در حالت گیم‌پلی، بالا رفتن در پرواز آزاد، ادامه متن دیالوگ و رد کردن کات‌سین سینمایی.',
  },
  {
    category: 'movement',
    keys: ['Q'],
    persianHint: 'ض',
    title: 'برداشتن یا کاشتن پرچم ایران',
    effect: 'پرچم را برای حمل در میان مردم برمی‌دارد یا در زمین می‌کارد؛ در پرواز آزاد ارتفاع دوربین را کم می‌کند.',
  },
  {
    category: 'movement',
    keys: ['E'],
    persianHint: 'ث',
    title: 'تعامل و آغاز گفتگو',
    effect: 'هنگام نزدیک شدن به شخصیت‌های داستان یا شهروندان میدان، گفتگو و تعامل مستقیم را آغاز می‌کند.',
  },

  // دوربین و شخصیت‌ها
  {
    category: 'camera',
    keys: ['کشیدن ماوس'],
    title: 'چرخش زاویه دوربین',
    effect: 'با نگه‌داشتن کلیک چپ یا راست ماوس و حرکت آن، دوربین نرم به دور شخصیت می‌چرخد.',
  },
  {
    category: 'camera',
    keys: ['اسکرول ماوس'],
    title: 'زوم دوربین',
    effect: 'فاصله دوربین را به شخصیت نزدیک‌تر یا دورتر می‌کند تا نمای دلخواه از میدان و جمعیت داشته باشید.',
  },
  {
    category: 'camera',
    keys: ['C'],
    persianHint: 'ز',
    title: 'تغییر نمای اول‌شخص / سوم‌شخص',
    effect: 'دوربین را میان دید سوم‌شخص سینمایی و نمای اول‌شخص چشم شخصیت جابه‌جا می‌کند.',
  },
  {
    category: 'camera',
    keys: ['G'],
    persianHint: 'ل',
    title: 'حالت دوربین پرواز آزاد',
    effect: 'دوربین را از شخصیت جدا می‌کند تا آزادانه بر فراز شهر، ساختمان‌ها و جمعیت شب پرواز کنید.',
  },
  {
    category: 'camera',
    keys: ['T'],
    persianHint: 'ف',
    title: 'تعویض شخصیت قابل بازی',
    effect: 'کنترل را میان ۶ شخصیت اصلی (سارا، حاج‌رضا، مهدی، فاطمه، یوسف و دکتر نوری) جابه‌جا می‌کند.',
  },

  // ۲۰۰ شب، شهر و مأموریت‌ها
  {
    category: 'world',
    keys: ['N'],
    persianHint: 'د',
    title: 'تقویم و خط زمانی ۲۰۰ شب',
    effect: 'تقویم کامل ۲۰۰ شب، نقطه عطف‌ها، رویدادهای ثبت‌شده و جستجو در تاریخچه شب‌ها را باز می‌کند.',
  },
  {
    category: 'world',
    keys: ['Tab', '+', 'N'],
    title: 'خلاصه لحظه‌ای شب جاری',
    effect: 'گزارش آماری شب فعلی (جمعیت، روحیه، رویدادها و خاطرات) را بدون پایان دادن به شب نمایش می‌دهد.',
  },
  {
    category: 'world',
    keys: ['J'],
    persianHint: 'ت',
    title: 'ژورنال شخصی و حافظه شهر',
    effect: 'دفترچه خاطرات شبانه، شبکه ارتباطی خاطرات شهر (گراف حافظه) و ثبت یادداشت‌های شخصی را باز می‌کند.',
  },
  {
    category: 'world',
    keys: ['M'],
    persianHint: 'ئ / پ',
    title: 'نقشه وضعیت و تکامل شهر',
    effect: 'وضعیت ۸ محله و ۵ مکان شاخص شهر، میزان تخریب و بازسازی، روحیه عمومی و دوره تاریخی را نمایش می‌دهد.',
  },
  {
    category: 'world',
    keys: ['L'],
    persianHint: 'م',
    title: 'فهرست مأموریت‌ها',
    effect: 'پنجره مأموریت‌های اصلی، فرعی، جمعیتی و پیشرفت کلی اپیزودها را باز و بسته می‌کند.',
  },
  {
    category: 'world',
    keys: ['K'],
    persianHint: 'ن',
    title: 'نقشه تعاملی مأموریت‌ها',
    effect: 'موقعیت اهداف فعال مأموریت‌ها و نقاط کلیدی تعامل روی نقشه شهر را نشان می‌دهد.',
  },
  {
    category: 'world',
    keys: ['R'],
    persianHint: 'ق',
    title: 'ردیاب روابط شخصیت‌ها',
    effect: 'میزان اعتماد، پیوند عاطفی و وضعیت رابطه شما با شخصیت‌های کلیدی داستان را نمایش می‌دهد.',
  },
  {
    category: 'world',
    keys: ['Tab'],
    title: 'نمایش یا پنهان کردن ردیاب اهداف',
    effect: 'کادر کوچک اهداف فعلی مأموریت در گوشه صفحه را برای دید بازتر پنهان یا ظاهر می‌کند.',
  },

  // جمعیت، دیالوگ و سینماتیک
  {
    category: 'crowd',
    keys: ['F6'],
    title: 'نقشه حرارتی تراکم جمعیت',
    effect: 'لایه رنگی تراکم جمعیت را روی مینی‌مپ گوشه صفحه روشن یا خاموش می‌کند.',
  },
  {
    category: 'crowd',
    keys: ['F7'],
    title: 'آغاز یا توقف شعار جمعی',
    effect: 'موج همسرایی و شعار جمعی را در میان مردم میدان آغاز می‌کند و روحیه ملی را تقویت می‌نماید.',
  },
  {
    category: 'crowd',
    keys: ['1', '2', '3', '4'],
    persianHint: '۱ تا ۴',
    title: 'انتخاب سریع در دیالوگ',
    effect: 'در هنگام گفتگوهای شاخه‌ای، گزینه اول تا چهارم را بی‌درنگ انتخاب و در حافظه شهر ثبت می‌کند.',
  },
  {
    category: 'crowd',
    keys: ['F10'],
    title: 'تالار کات‌سین و ابزار سینمایی',
    effect: 'بازپخش کات‌سین‌های بازشده و پیش‌نمایش صحنه‌های سینمایی بازی را در دسترس قرار می‌دهد.',
  },

  // سیستم، عملکرد، دیباگ و پنجره‌ها
  {
    category: 'system',
    keys: ['H'],
    persianHint: 'ا',
    title: 'راهنمای کلیدها و کنترل‌ها',
    effect: 'همین پنجره راهنمای کامل کلیدها و کارکرد هر دکمه را باز و بسته می‌کند.',
  },
  {
    category: 'system',
    keys: ['O'],
    persianHint: 'خ',
    title: 'منوی تنظیمات بازی',
    effect: 'تنظیمات صدا، حساسیت ماوس، زاویه دید دوربین، کیفیت پارچه، زیرنویس و نمایشگرهای HUD را باز می‌کند.',
  },
  {
    category: 'system',
    keys: ['U'],
    persianHint: 'ع',
    title: 'قطع و وصل سریع صدا',
    effect: 'کل خروجی صوتی بازی (موسیقی، باد، پرچم و جمعیت) را با یک کلید بی‌صدا یا فعال می‌کند.',
  },
  {
    category: 'system',
    keys: ['F1'],
    title: 'آمار عملکرد زنده و پروفایلر (حالت دیباگ)',
    effect: 'نمایشگر FPS، زمان فریم، Draw Calls، مصرف حافظه و نمودارهای زنده CPU/GPU را روشن یا خاموش می‌کند.',
  },
  {
    category: 'system',
    keys: ['F2'],
    title: 'تغییر سریع پریست کیفیت گرافیکی',
    effect: 'کیفیت گرافیک را به‌صورت چرخشی بین ۵ سطح Ultra، High، Medium، Low و Minimum جابه‌جا می‌کند.',
  },
  {
    category: 'system',
    keys: ['F3'],
    title: 'اجرای آزمون بنچمارک سیستم',
    effect: 'پنجره بنچمارک را باز کرده و با سنجش زنده فریم‌ریت، بهترین پریست کیفیت را برای سخت‌افزار شما پیشنهاد می‌دهد.',
  },
  {
    category: 'system',
    keys: ['F4'],
    title: 'بهینه‌سازی خودکار هوشمند',
    effect: 'تنظیمات گرافیکی و رزولوشن پویا را بر اساس وضعیت لحظه‌ای فریم‌ریت و سخت‌افزار به‌طور خودکار بهینه می‌کند.',
  },
  {
    category: 'system',
    keys: ['F5'],
    title: 'پنل پیشرفته تنظیمات کیفیت و بهینه‌سازی',
    effect: 'تنظیمات دقیق سایه، مقیاس رزولوشن، رزولوشن پویا، محدودیت فریم، سقف جمعیت و ذرات را باز می‌کند.',
  },
  {
    category: 'system',
    keys: ['`'],
    title: 'کنسول دیباگ و فرمان‌های عملکرد',
    effect: 'کنسول دستورات (fps، memory، quality، lod، culling، crowd، profile، benchmark و...) را با تکمیل خودکار باز می‌کند.',
  },
  {
    category: 'system',
    keys: ['Esc'],
    title: 'بستن پنجره‌ها / مکث کات‌سین',
    effect: 'تمام پنجره‌های باز را می‌بندد، در حین کات‌سین آن را متوقف یا ادامه می‌دهد و در دیالوگ تأیید خروج می‌آورد.',
  },
];

export class HelpGuideMenu {
  private readonly backdrop: HTMLDivElement;
  private readonly tabsEl: HTMLDivElement;
  private readonly searchInput: HTMLInputElement;
  private readonly listEl: HTMLDivElement;
  private readonly countEl: HTMLSpanElement;

  private activeCategory: HelpCategoryId = 'all';
  private searchQuery = '';
  private visible = false;

  public constructor(parent: HTMLElement = document.body) {
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'help-backdrop hidden';
    this.backdrop.setAttribute('role', 'dialog');
    this.backdrop.setAttribute('aria-modal', 'true');
    this.backdrop.setAttribute('aria-label', 'راهنمای کلیدها و کنترل‌های بازی');

    const modal = document.createElement('div');
    modal.className = 'help-modal';

    const header = document.createElement('div');
    header.className = 'help-header';
    const titleWrap = document.createElement('div');
    titleWrap.className = 'help-title-wrap';
    const title = document.createElement('h2');
    title.className = 'help-title';
    title.textContent = 'راهنمای کلیدها و کنترل‌های بازی';
    const subtitle = document.createElement('span');
    subtitle.className = 'help-subtitle';
    subtitle.textContent = 'پشتیبانی کامل از کیبورد انگلیسی و فارسی · کلید میانبر H';
    titleWrap.append(title, subtitle);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'help-close-btn';
    closeBtn.textContent = 'بستن (Esc)';
    closeBtn.addEventListener('click', () => this.hide());
    header.append(titleWrap, closeBtn);

    const toolbar = document.createElement('div');
    toolbar.className = 'help-toolbar';
    this.tabsEl = document.createElement('div');
    this.tabsEl.className = 'help-tabs';

    const searchWrap = document.createElement('div');
    searchWrap.className = 'help-search-wrap';
    this.searchInput = document.createElement('input');
    this.searchInput.type = 'search';
    this.searchInput.className = 'help-search-input';
    this.searchInput.placeholder = 'جستجوی کلید یا عملکرد (مثلاً پرچم، نقشه، دوربین)...';
    this.searchInput.addEventListener('input', () => {
      this.searchQuery = this.searchInput.value.trim().toLowerCase();
      this.renderList();
    });
    searchWrap.appendChild(this.searchInput);
    toolbar.append(this.tabsEl, searchWrap);

    this.listEl = document.createElement('div');
    this.listEl.className = 'help-list';

    const footer = document.createElement('div');
    footer.className = 'help-footer';
    this.countEl = document.createElement('span');
    this.countEl.className = 'help-footer-meta';
    const doneBtn = document.createElement('button');
    doneBtn.type = 'button';
    doneBtn.className = 'help-done-btn';
    doneBtn.textContent = 'بازگشت به بازی';
    doneBtn.addEventListener('click', () => this.hide());
    footer.append(this.countEl, doneBtn);

    modal.append(header, toolbar, this.listEl, footer);
    this.backdrop.appendChild(modal);
    this.backdrop.addEventListener('click', (ev) => {
      if (ev.target === this.backdrop) this.hide();
    });
    parent.appendChild(this.backdrop);

    this.renderTabs();
    this.renderList();
  }

  public show(): void {
    this.visible = true;
    this.backdrop.classList.remove('hidden');
  }

  public hide(): void {
    this.visible = false;
    this.backdrop.classList.add('hidden');
    this.searchInput.blur();
  }

  public toggle(): void {
    if (this.visible) this.hide();
    else this.show();
  }

  public isVisible(): boolean {
    return this.visible;
  }

  private renderTabs(): void {
    this.tabsEl.innerHTML = '';
    for (const cat of HELP_CATEGORIES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `help-tab-btn${cat.id === this.activeCategory ? ' active' : ''}`;
      btn.textContent = cat.label;
      btn.addEventListener('click', () => {
        this.activeCategory = cat.id;
        this.renderTabs();
        this.renderList();
      });
      this.tabsEl.appendChild(btn);
    }
  }

  private renderList(): void {
    this.listEl.innerHTML = '';
    const q = this.searchQuery;
    const filtered = CONTROL_ITEMS.filter((item) => {
      if (this.activeCategory !== 'all' && item.category !== this.activeCategory) return false;
      if (!q) return true;
      const haystack = `${item.title} ${item.effect} ${item.keys.join(' ')} ${item.persianHint ?? ''}`.toLowerCase();
      return haystack.includes(q);
    });

    const toFa = (n: number): string => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)] ?? d);
    this.countEl.textContent = `نمایش ${toFa(filtered.length)} از ${toFa(CONTROL_ITEMS.length)} میانبر فعال بازی`;

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'help-empty';
      empty.textContent = 'موردی مطابق جستجوی شما یافت نشد. عبارت دیگری را امتحان کنید.';
      this.listEl.appendChild(empty);
      return;
    }

    for (const item of filtered) {
      const row = document.createElement('div');
      row.className = 'help-row';

      const info = document.createElement('div');
      info.className = 'help-row-info';
      const titleEl = document.createElement('div');
      titleEl.className = 'help-row-title';
      titleEl.textContent = item.title;
      const descEl = document.createElement('div');
      descEl.className = 'help-row-effect';
      descEl.textContent = item.effect;
      info.append(titleEl, descEl);

      const keysCol = document.createElement('div');
      keysCol.className = 'help-keys-col';
      const keyRow = document.createElement('div');
      keyRow.className = 'help-keycaps';
      for (const key of item.keys) {
        if (key === '+') {
          const plus = document.createElement('span');
          plus.className = 'help-key-sep';
          plus.textContent = '+';
          keyRow.appendChild(plus);
        } else {
          const kbd = document.createElement('kbd');
          kbd.className = 'help-kbd';
          kbd.textContent = key;
          keyRow.appendChild(kbd);
        }
      }
      keysCol.appendChild(keyRow);
      if (item.persianHint) {
        const fa = document.createElement('span');
        fa.className = 'help-persian-hint';
        fa.textContent = `فارسی: ${item.persianHint}`;
        keysCol.appendChild(fa);
      }

      row.append(info, keysCol);
      this.listEl.appendChild(row);
    }
  }

  public dispose(): void {
    this.backdrop.remove();
  }
}
