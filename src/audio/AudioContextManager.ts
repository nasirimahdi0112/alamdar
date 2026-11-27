import { SAMPLE_RATE } from '@/config/audioConfig';

/** نوع کمکی برای پشتیبانی از webkitAudioContext در مرورگرهای قدیمی سافاری */
interface WindowWithWebkitAudio extends Window {
  webkitAudioContext?: typeof AudioContext;
}

export type AudioUnlockCallback = (ctx: AudioContext) => void;

/**
 * مدیریت چرخه حیات AudioContext، باز کردن قفل صدا با تعامل کاربر و بازیابی خودکار
 */
export class AudioContextManager {
  private context: AudioContext | null = null;
  private unlocked = false;
  private supported = true;
  private readonly unlockListeners: Set<AudioUnlockCallback> = new Set();

  private readonly boundUnlockHandler: () => void;
  private readonly boundStateChange: () => void;

  public constructor() {
    this.supported = this.resolveConstructor() !== null;
    this.boundUnlockHandler = () => {
      void this.handleUserInteraction();
    };
    this.boundStateChange = () => {
      if (this.context && this.context.state === 'running' && !this.unlocked) {
        this.unlocked = true;
        this.detachInteractionListeners();
        this.notifyUnlocked(this.context);
      }
    };
  }

  /** بررسی پشتیبانی مرورگر از Web Audio API */
  public isSupported(): boolean {
    return this.supported;
  }

  /** بررسی باز شدن قفل صدا توسط تعامل کاربر */
  public isUnlocked(): boolean {
    return this.unlocked && this.context !== null && this.context.state === 'running';
  }

  /** دریافت وضعیت فعلی AudioContext */
  public getState(): AudioContextState | 'unavailable' {
    if (!this.supported) {
      return 'unavailable';
    }
    return this.context ? this.context.state : 'suspended';
  }

  /** دریافت یا ساخت نمونه AudioContext با سازگاری مرورگرها */
  public getContext(): AudioContext | null {
    if (!this.supported) {
      return null;
    }

    if (!this.context || this.context.state === 'closed') {
      const AudioCtxCtor = this.resolveConstructor();
      if (!AudioCtxCtor) {
        this.supported = false;
        return null;
      }
      try {
        this.context = new AudioCtxCtor({ sampleRate: SAMPLE_RATE });
      } catch {
        // در صورت عدم پذیرش sampleRate دلخواه توسط سیستم‌عامل، با نرخ پیش‌فرض ساخته می‌شود
        try {
          this.context = new AudioCtxCtor();
        } catch {
          this.supported = false;
          return null;
        }
      }
      this.context.addEventListener('statechange', this.boundStateChange);
    }

    return this.context;
  }

  /** ثبت شنونده برای اطلاع از فعال‌سازی صدا پس از اولین کلیک یا لمس */
  public onUnlock(callback: AudioUnlockCallback): void {
    if (this.isUnlocked() && this.context) {
      callback(this.context);
      return;
    }
    this.unlockListeners.add(callback);
    this.attachInteractionListeners();
  }

  /** اطمینان از فعال بودن AudioContext و بازیابی خودکار در صورت توقف یا بسته شدن */
  public async ensureRunning(): Promise<AudioContext | null> {
    if (!this.supported) {
      return null;
    }

    const ctx = this.getContext();
    if (!ctx) {
      return null;
    }

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // اگر قبل از تعامل کاربر فراخوانی شود، منتظر اولین کلیک می‌مانیم
        return ctx;
      }
    }

    if (ctx.state === 'running' && !this.unlocked) {
      this.unlocked = true;
      this.detachInteractionListeners();
      this.notifyUnlocked(ctx);
    }

    return ctx;
  }

  /** تعلیق موقت موتور صوتی */
  public async suspend(): Promise<void> {
    if (this.context && this.context.state === 'running') {
      try {
        await this.context.suspend();
      } catch {
        // خطای تعلیق در برخی مرورگرها بی‌اثر است
      }
    }
  }

  /** ادامه پخش پس از تعلیق */
  public async resume(): Promise<void> {
    await this.ensureRunning();
  }

  /** بستن کامل AudioContext و آزادسازی شنونده‌ها */
  public async close(): Promise<void> {
    this.detachInteractionListeners();
    this.unlockListeners.clear();

    if (this.context) {
      this.context.removeEventListener('statechange', this.boundStateChange);
      if (this.context.state !== 'closed') {
        try {
          await this.context.close();
        } catch {
          // نادیده گرفتن خطا در صورت بسته شدن همزمان
        }
      }
      this.context = null;
    }
    this.unlocked = false;
  }

  private resolveConstructor(): typeof AudioContext | null {
    if (typeof window === 'undefined') {
      return null;
    }
    const win = window as WindowWithWebkitAudio;
    return window.AudioContext ?? win.webkitAudioContext ?? null;
  }

  private attachInteractionListeners(): void {
    window.addEventListener('pointerdown', this.boundUnlockHandler, { passive: true });
    window.addEventListener('keydown', this.boundUnlockHandler, { passive: true });
    window.addEventListener('touchstart', this.boundUnlockHandler, { passive: true });
  }

  private detachInteractionListeners(): void {
    window.removeEventListener('pointerdown', this.boundUnlockHandler);
    window.removeEventListener('keydown', this.boundUnlockHandler);
    window.removeEventListener('touchstart', this.boundUnlockHandler);
  }

  private async handleUserInteraction(): Promise<void> {
    await this.ensureRunning();
  }

  private notifyUnlocked(ctx: AudioContext): void {
    for (const cb of Array.from(this.unlockListeners)) {
      cb(ctx);
    }
    this.unlockListeners.clear();
  }
}
