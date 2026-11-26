import type { DebugConsoleCallbacks, DebugLogEntry, DebugLogLevel } from './types';

const KNOWN_COMMANDS: readonly string[] = [
  'fps',
  'memory',
  'drawcalls',
  'triangles',
  'quality',
  'lod',
  'culling',
  'crowd',
  'particles',
  'profile',
  'benchmark',
  'stats',
  'warn',
  'clear',
  'help',
];

/**
 * کنسول دیباگ درون‌بازی (باز شدن با کلید `):
 * فونت مونواسپیس نیمه‌شفاف، تاریخچه دستورات با پیکان بالا/پایین، تکمیل خودکار با Tab و ۱۵ دستور کامل
 */
export class DebugConsole {
  private readonly root: HTMLDivElement;
  private readonly outputEl: HTMLDivElement;
  private readonly inputEl: HTMLInputElement;
  private readonly hintEl: HTMLDivElement;

  private readonly logs: DebugLogEntry[] = [];
  private readonly history: string[] = [];
  private historyCursor = -1;
  private visible = false;
  private callbacks: DebugConsoleCallbacks | null = null;

  public constructor(parent: HTMLElement = document.body) {
    this.root = document.createElement('div');
    this.root.className = 'debug-console hidden';
    this.root.setAttribute('role', 'region');
    this.root.setAttribute('aria-label', 'کنسول دیباگ عملکرد');

    const header = document.createElement('div');
    header.className = 'debug-console-header';
    const title = document.createElement('span');
    title.textContent = 'کنسول دیباگ علم‌دار (کلید ` برای بستن · Tab برای تکمیل خودکار · help برای راهنما)';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'debug-console-close';
    closeBtn.textContent = 'بستن';
    closeBtn.addEventListener('click', () => this.hide());
    header.append(title, closeBtn);

    this.outputEl = document.createElement('div');
    this.outputEl.className = 'debug-console-output';

    this.hintEl = document.createElement('div');
    this.hintEl.className = 'debug-console-hint';

    const form = document.createElement('form');
    form.className = 'debug-console-form';
    const prompt = document.createElement('span');
    prompt.className = 'debug-console-prompt';
    prompt.textContent = '>';
    this.inputEl = document.createElement('input');
    this.inputEl.type = 'text';
    this.inputEl.className = 'debug-console-input';
    this.inputEl.placeholder = 'دستور را بنویسید... (مثلاً: fps | quality high | benchmark | help)';
    this.inputEl.autocomplete = 'off';
    this.inputEl.spellcheck = false;

    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const raw = this.inputEl.value.trim();
      if (!raw) return;
      this.history.push(raw);
      if (this.history.length > 60) this.history.shift();
      this.historyCursor = this.history.length;
      this.inputEl.value = '';
      this.hintEl.textContent = '';
      this.pushLog('cmd', `> ${raw}`);
      const response = this.execute(raw);
      if (response) this.pushLog('info', response);
    });

    this.inputEl.addEventListener('keydown', (ev) => {
      if (ev.code === 'Backquote') {
        ev.preventDefault();
        this.hide();
        return;
      }
      if (ev.key === 'Escape') {
        ev.preventDefault();
        this.hide();
        return;
      }
      if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        if (this.history.length > 0) {
          this.historyCursor = Math.max(0, this.historyCursor - 1);
          this.inputEl.value = this.history[this.historyCursor] ?? '';
        }
      } else if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        if (this.history.length > 0) {
          this.historyCursor = Math.min(this.history.length, this.historyCursor + 1);
          this.inputEl.value = this.history[this.historyCursor] ?? '';
        }
      } else if (ev.key === 'Tab') {
        ev.preventDefault();
        this.autocomplete();
      }
    });

    this.inputEl.addEventListener('input', () => this.updateAutocompleteHint());
    form.append(prompt, this.inputEl);
    this.root.append(header, this.outputEl, this.hintEl, form);
    parent.appendChild(this.root);
  }

  public init(callbacks?: DebugConsoleCallbacks): void {
    if (callbacks) this.callbacks = callbacks;
    this.log('کنسول دیباگ عملکرد آماده است. دستور help را وارد کنید.');
  }

  public setCallbacks(callbacks: DebugConsoleCallbacks): void {
    this.callbacks = callbacks;
  }

  public show(): void {
    this.visible = true;
    this.root.classList.remove('hidden');
    requestAnimationFrame(() => this.inputEl.focus());
  }

  public hide(): void {
    this.visible = false;
    this.root.classList.add('hidden');
    this.inputEl.blur();
  }

  public toggle(): void {
    if (this.visible) this.hide();
    else this.show();
  }

  public isVisible(): boolean {
    return this.visible;
  }

  /** اجرای دستورات دیباگ و بازگرداندن پاسخ دقیق متنی */
  public execute(command: string): string {
    const parts = command.trim().split(/\s+/);
    const cmd = (parts[0] ?? '').toLowerCase();
    const arg = parts[1]?.toLowerCase() ?? '';
    const cb = this.callbacks;

    switch (cmd) {
      case 'fps':
        return cb?.getFPS() ?? 'آمار FPS متصل نیست.';
      case 'memory':
        return cb?.getMemory() ?? 'آمار حافظه متصل نیست.';
      case 'drawcalls':
        return cb?.getDrawCalls() ?? 'آمار Draw Calls متصل نیست.';
      case 'triangles':
        return cb?.getTriangles() ?? 'آمار مثلث‌ها متصل نیست.';
      case 'quality':
        if (!arg) return 'کاربرد: quality [ultra|high|medium|low|minimum]';
        return cb?.setQuality(arg) ?? `پریست ${arg} ثبت شد.`;
      case 'lod': {
        const val = Number(arg);
        if (!arg || Number.isNaN(val)) return 'کاربرد: lod [0.4 .. 1.5]';
        return cb?.setLODBias(val) ?? `LOD Bias روی ${val} تنظیم شد.`;
      }
      case 'culling':
        if (arg !== 'on' && arg !== 'off') return 'کاربرد: culling [on|off]';
        return cb?.setCulling(arg === 'on') ?? `Culling ${arg}`;
      case 'crowd': {
        const count = Number(arg);
        if (!arg || Number.isNaN(count)) return 'کاربرد: crowd [تعداد مثلاً 500 یا 2000]';
        return cb?.setCrowdCount(count) ?? `تعداد جمعیت: ${count}`;
      }
      case 'particles': {
        const count = Number(arg);
        if (!arg || Number.isNaN(count)) return 'کاربرد: particles [تعداد مثلاً 10000]';
        return cb?.setParticleCount(count) ?? `سقف ذرات: ${count}`;
      }
      case 'profile':
        return cb?.profileSection(arg || undefined) ?? 'پروفایلر آماده نیست.';
      case 'benchmark':
        return cb?.runBenchmark() ?? 'بنچمارک آغاز شد.';
      case 'stats':
        if (arg !== 'on' && arg !== 'off') return 'کاربرد: stats [on|off]';
        return cb?.setStatsVisible(arg === 'on') ?? `نمایش آمار: ${arg}`;
      case 'warn':
        if (arg !== 'on' && arg !== 'off') return 'کاربرد: warn [on|off]';
        return cb?.setWarningsVisible(arg === 'on') ?? `هشدارها: ${arg}`;
      case 'clear':
        this.logs.length = 0;
        this.outputEl.innerHTML = '';
        return '';
      case 'help':
        return [
          'فهرست دستورات کنسول دیباگ:',
          '  fps | memory | drawcalls | triangles',
          '  quality [ultra|high|medium|low|minimum]  — تغییر فوری پریست کیفیت',
          '  lod [0.4..1.5] | culling [on|off]        — تنظیم LOD و Culling',
          '  crowd [تعداد] | particles [تعداد]        — تنظیم جمعیت و ذرات',
          '  profile [بخش] | benchmark                — پروفایلینگ و بنچمارک',
          '  stats [on|off] | warn [on|off] | clear   — نمایش آمار، هشدار و پاک‌سازی',
        ].join('\n');
      default:
        return `دستور ناشناخته «${cmd}». برای فهرست دستورات، help را تایپ کنید.`;
    }
  }

  public log(message: string): void {
    this.pushLog('info', message);
  }

  public warn(message: string): void {
    this.pushLog('warn', message);
  }

  public error(message: string): void {
    this.pushLog('error', message);
  }

  public dispose(): void {
    this.logs.length = 0;
    this.history.length = 0;
    this.callbacks = null;
    this.root.remove();
  }

  private pushLog(level: DebugLogLevel, text: string): void {
    this.logs.push({ timestamp: Date.now(), level, text });
    if (this.logs.length > 140) this.logs.shift();

    const line = document.createElement('div');
    line.className = `debug-log-line lvl-${level}`;
    line.textContent = text;
    this.outputEl.appendChild(line);
    while (this.outputEl.childElementCount > 140) {
      this.outputEl.firstElementChild?.remove();
    }
    this.outputEl.scrollTop = this.outputEl.scrollHeight;
  }

  private autocomplete(): void {
    const val = this.inputEl.value.trim().toLowerCase();
    if (!val) return;
    const match = KNOWN_COMMANDS.find((c) => c.startsWith(val));
    if (match) {
      this.inputEl.value = `${match} `;
      this.hintEl.textContent = '';
    }
  }

  private updateAutocompleteHint(): void {
    const val = this.inputEl.value.trim().toLowerCase();
    if (!val || val.includes(' ')) {
      this.hintEl.textContent = '';
      return;
    }
    const matches = KNOWN_COMMANDS.filter((c) => c.startsWith(val));
    this.hintEl.textContent = matches.length > 0 ? `پیشنهاد (Tab): ${matches.join(' · ')}` : '';
  }
}
