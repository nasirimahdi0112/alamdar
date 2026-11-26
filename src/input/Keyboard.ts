/**
 * مدیریت ورودی کیبورد با پشتیبانی کامل از کلیدهای انگلیسی و فارسی
 */
export class Keyboard {
  private readonly downKeys: Set<string> = new Set();
  private readonly pressedKeys: Set<string> = new Set();
  private readonly releasedKeys: Set<string> = new Set();

  private readonly boundKeyDown: (e: KeyboardEvent) => void;
  private readonly boundKeyUp: (e: KeyboardEvent) => void;
  private readonly boundBlur: () => void;

  /** نگاشت کلیدهای فارسی و عددی به شناسه یکتا */
  private static readonly PERSIAN_KEY_MAP: Readonly<Record<string, string>> = {
    '۰': '0',
    '۱': '1',
    '۲': '2',
    '۳': '3',
    '۴': '4',
    '۵': '5',
    '۶': '6',
    '۷': '7',
    '۸': '8',
    '۹': '9',
    'ص': 'w',
    'ض': 'q',
    'ش': 'a',
    'س': 's',
    'ی': 'd',
    'ث': 'e',
    'ز': 'c',
    'ف': 't',
    'ت': 'j',
    'ق': 'r',
    'ئ': 'm',
    'پ': 'm',
    'م': 'l',
    'ن': 'k',
    'ل': 'g',
    'ع': 'u',
    'خ': 'o',
    'د': 'n',
    'ا': 'h',
  };

  public constructor() {
    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundBlur = this.handleBlur.bind(this);

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);
  }

  /** نرمال‌سازی نام کلید (پشتیبانی از فارسی، انگلیسی و کد فیزیکی) */
  private normalizeKey(event: KeyboardEvent): string[] {
    const keys: string[] = [];
    const lowerKey = event.key.toLowerCase();
    keys.push(lowerKey);
    keys.push(event.code.toLowerCase());

    const mapped = Keyboard.PERSIAN_KEY_MAP[event.key];
    if (mapped) {
      keys.push(mapped);
    }

    if (event.code.startsWith('Digit') && event.code.length === 6) {
      keys.push(event.code.charAt(5));
    } else if (event.code.startsWith('Numpad') && event.code.length === 7) {
      keys.push(event.code.charAt(6));
    } else if (event.code.startsWith('Key') && event.code.length === 4) {
      keys.push(event.code.charAt(3).toLowerCase());
    } else if (event.code === 'Space') {
      keys.push('space');
    } else if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') {
      keys.push('shift');
    } else if (event.code === 'ControlLeft' || event.code === 'ControlRight') {
      keys.push('ctrl');
    } else if (event.code === 'Tab') {
      keys.push('tab');
    } else if (event.code === 'Escape') {
      keys.push('escape');
    } else if (event.code === 'Backquote') {
      keys.push('`');
    } else if (
      event.code === 'F1' ||
      event.code === 'F2' ||
      event.code === 'F3' ||
      event.code === 'F4' ||
      event.code === 'F5' ||
      event.code === 'F6' ||
      event.code === 'F7' ||
      event.code === 'F8' ||
      event.code === 'F9' ||
      event.code === 'F10'
    ) {
      keys.push(event.code.toLowerCase());
    }

    return keys;
  }

  private handleKeyDown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
      if (event.code === 'Escape') {
        this.pressedKeys.add('escape');
      } else if (event.code === 'Backquote' && target.classList.contains('dbg-console-input')) {
        event.preventDefault();
        this.pressedKeys.add('`');
        this.pressedKeys.add('backquote');
      }
      return;
    }
    if (
      event.code === 'Backquote' ||
      event.code === 'Tab' ||
      event.code === 'Space' ||
      event.code === 'F1' ||
      event.code === 'F2' ||
      event.code === 'F3' ||
      event.code === 'F4' ||
      event.code === 'F5' ||
      event.code === 'F6' ||
      event.code === 'F7' ||
      event.code === 'F8' ||
      event.code === 'F9' ||
      event.code === 'F10'
    ) {
      event.preventDefault();
    }
    const tokens = this.normalizeKey(event);
    for (const token of tokens) {
      if (!this.downKeys.has(token)) {
        this.pressedKeys.add(token);
      }
      this.downKeys.add(token);
    }
  }

  private handleKeyUp(event: KeyboardEvent): void {
    const tokens = this.normalizeKey(event);
    for (const token of tokens) {
      if (this.downKeys.has(token)) {
        this.downKeys.delete(token);
        this.releasedKeys.add(token);
      }
    }
  }

  private handleBlur(): void {
    this.downKeys.clear();
    this.pressedKeys.clear();
    this.releasedKeys.clear();
  }

  /** بررسی نگه داشته شدن کلید */
  public isKeyDown(key: string): boolean {
    return this.downKeys.has(key.toLowerCase());
  }

  /** بررسی فشرده شدن کلید در فریم جاری */
  public isKeyPressed(key: string): boolean {
    return this.pressedKeys.has(key.toLowerCase());
  }

  /** بررسی رها شدن کلید در فریم جاری */
  public isKeyReleased(key: string): boolean {
    return this.releasedKeys.has(key.toLowerCase());
  }

  /** پاک‌سازی وضعیت‌های تک‌فریمی در پایان هر فریم */
  public endFrame(): void {
    this.pressedKeys.clear();
    this.releasedKeys.clear();
  }

  /** آزادسازی شنونده‌های رویداد */
  public dispose(): void {
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('blur', this.boundBlur);
    this.handleBlur();
  }
}
