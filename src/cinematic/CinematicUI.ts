import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import { Letterbox } from './Letterbox';

/** نگاشت رنگ اختصاصی گویندگان در زیرنویس فارسی */
const SPEAKER_COLORS: Record<string, string> = {
  سارا: '#f6d57a',
  'حاج‌رضا': '#9ad2ff',
  مهدی: '#ff9b70',
  فاطمه: '#b8f0b2',
  یوسف: '#c7a8ff',
  'دکتر نوری': '#9de8e0',
  راوی: '#e4dcc8',
  جمعیت: '#ffd28e',
};

/**
 * رابط کاربری سینمایی (CinematicUI): نوارهای لترباکس، زیرنویس فارسی RTL، نشانگر رد کردن، عنوان فصل و نوار پیشرفت
 */
export class CinematicUI {
  public readonly letterbox: Letterbox;

  private root: HTMLDivElement | null = null;
  private topBar: HTMLDivElement | null = null;
  private bottomBar: HTMLDivElement | null = null;
  private subtitleWrap: HTMLDivElement | null = null;
  private speakerEl: HTMLDivElement | null = null;
  private subtitleTextEl: HTMLDivElement | null = null;
  private skipIndicatorEl: HTMLButtonElement | null = null;
  private chapterTitleWrap: HTMLDivElement | null = null;
  private chapterTitleEl: HTMLDivElement | null = null;
  private chapterSubEl: HTMLDivElement | null = null;
  private pauseBadgeEl: HTMLDivElement | null = null;
  private progressFillEl: HTMLDivElement | null = null;

  private visible = false;
  private skipTimer = 0;
  private skippable = true;
  private onSkipRequested: (() => void) | null = null;

  public constructor(letterbox?: Letterbox) {
    this.letterbox = letterbox ?? new Letterbox();
  }

  public setOnSkipRequested(cb: () => void): void {
    this.onSkipRequested = cb;
  }

  public async init(parent: HTMLElement = document.body): Promise<void> {
    if (this.root) return;
    this.letterbox.init();

    const root = document.createElement('div');
    root.className = 'cinematic-ui-root hidden';
    root.setAttribute('dir', 'rtl');

    // نوارهای سیاه لترباکس بالا و پایین
    const topBar = document.createElement('div');
    topBar.className = 'cinematic-letterbox-bar cinematic-letterbox-top';

    const bottomBar = document.createElement('div');
    bottomBar.className = 'cinematic-letterbox-bar cinematic-letterbox-bottom';

    const progressTrack = document.createElement('div');
    progressTrack.className = 'cinematic-progress-track';
    const progressFill = document.createElement('div');
    progressFill.className = 'cinematic-progress-fill';
    progressTrack.appendChild(progressFill);
    bottomBar.appendChild(progressTrack);

    // عنوان فصل / عنوان بازی / جمله پایانی
    const chapterWrap = document.createElement('div');
    chapterWrap.className = 'cinematic-chapter-overlay hidden';
    const chapterTitle = document.createElement('h1');
    chapterTitle.className = 'cinematic-chapter-title';
    const chapterSub = document.createElement('p');
    chapterSub.className = 'cinematic-chapter-subtitle';
    chapterWrap.appendChild(chapterTitle);
    chapterWrap.appendChild(chapterSub);

    // کادر زیرنویس فارسی راست‌به‌چپ
    const subtitleWrap = document.createElement('div');
    subtitleWrap.className = 'cinematic-subtitle-wrap hidden';
    const speakerEl = document.createElement('div');
    speakerEl.className = 'cinematic-subtitle-speaker';
    const textEl = document.createElement('div');
    textEl.className = 'cinematic-subtitle-text';
    subtitleWrap.appendChild(speakerEl);
    subtitleWrap.appendChild(textEl);

    // نشانگر رد کردن کات‌سین (پس از ۱ ثانیه ظاهر می‌شود)
    const skipBtn = document.createElement('button');
    skipBtn.type = 'button';
    skipBtn.className = 'cinematic-skip-indicator hidden';
    skipBtn.textContent = 'کلیک یا Space برای رد کردن ⏭';
    skipBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (this.skippable) {
        this.onSkipRequested?.();
      }
    });

    // نشانگر توقف موقت کات‌سین (Esc)
    const pauseBadge = document.createElement('div');
    pauseBadge.className = 'cinematic-pause-badge hidden';
    pauseBadge.textContent = '⏸ کات‌سین متوقف شد — Esc برای ادامه | Space برای رد کردن';

    root.appendChild(topBar);
    root.appendChild(bottomBar);
    root.appendChild(chapterWrap);
    root.appendChild(subtitleWrap);
    root.appendChild(skipBtn);
    root.appendChild(pauseBadge);
    parent.appendChild(root);

    this.root = root;
    this.topBar = topBar;
    this.bottomBar = bottomBar;
    this.subtitleWrap = subtitleWrap;
    this.speakerEl = speakerEl;
    this.subtitleTextEl = textEl;
    this.skipIndicatorEl = skipBtn;
    this.chapterTitleWrap = chapterWrap;
    this.chapterTitleEl = chapterTitle;
    this.chapterSubEl = chapterSub;
    this.pauseBadgeEl = pauseBadge;
    this.progressFillEl = progressFill;
  }

  /** نمایش رابط سینمایی و فعال‌سازی لترباکس */
  public show(skippable = true): void {
    this.visible = true;
    this.skippable = skippable;
    this.skipTimer = 0;
    this.letterbox.show();
    this.root?.classList.remove('hidden');
    this.hideSubtitle();
    this.hideChapterTitle();
    this.hideSkipIndicator();
    this.setPaused(false);
  }

  /** پنهان کردن رابط سینمایی و جمع‌شدن لترباکس */
  public hide(): void {
    this.visible = false;
    this.letterbox.hide();
    this.hideSubtitle();
    this.hideChapterTitle();
    this.hideSkipIndicator();
    this.setPaused(false);
    if (this.progressFillEl) this.progressFillEl.style.width = '0%';
  }

  /** نمایش خط زیرنویس با رنگ اختصاصی گوینده */
  public showSubtitle(text: string, speaker: string, customColor?: string): void {
    if (!this.subtitleWrap || !this.speakerEl || !this.subtitleTextEl) return;
    this.speakerEl.textContent = speaker;
    this.speakerEl.style.color = customColor ?? SPEAKER_COLORS[speaker] ?? '#f4d37e';
    this.subtitleTextEl.textContent = text;
    this.subtitleWrap.classList.remove('hidden');
  }

  public hideSubtitle(): void {
    this.subtitleWrap?.classList.add('hidden');
  }

  /** تنظیم اندازه قلم زیرنویس سینمایی بر اساس تنظیمات بازیکن */
  public setSubtitleSize(size: 'small' | 'medium' | 'large'): void {
    if (!this.subtitleWrap) return;
    this.subtitleWrap.classList.remove('subtitle-size-small', 'subtitle-size-medium', 'subtitle-size-large');
    this.subtitleWrap.classList.add(`subtitle-size-${size}`);
  }

  public showSkipIndicator(): void {
    if (!this.skippable) return;
    this.skipIndicatorEl?.classList.remove('hidden');
  }

  public hideSkipIndicator(): void {
    this.skipIndicatorEl?.classList.add('hidden');
  }

  /** نمایش عنوان سینمایی روی صفحه (عنوان بازی، فصل یا جمله پایانی) */
  public showChapterTitle(title: string, subtitle = '', style: 'title' | 'chapter' | 'ending' = 'chapter'): void {
    if (!this.chapterTitleWrap || !this.chapterTitleEl || !this.chapterSubEl) return;
    this.chapterTitleEl.textContent = title;
    this.chapterSubEl.textContent = subtitle;
    this.chapterSubEl.classList.toggle('hidden', subtitle.length === 0);
    this.chapterTitleWrap.dataset.style = style;
    this.chapterTitleWrap.classList.remove('hidden');
  }

  public hideChapterTitle(): void {
    this.chapterTitleWrap?.classList.add('hidden');
  }

  public setPaused(paused: boolean): void {
    this.pauseBadgeEl?.classList.toggle('hidden', !paused);
  }

  public setProgress(progress: number): void {
    if (!this.progressFillEl) return;
    const pct = Math.max(0, Math.min(100, progress * 100));
    this.progressFillEl.style.width = `${pct.toFixed(1)}%`;
  }

  /** به‌روزرسانی نرم ارتفاع لترباکس و زمان ظاهر شدن نشانگر رد کردن */
  public update(dt: number): void {
    this.letterbox.update(dt);
    const barPercent = (this.letterbox.height * 100).toFixed(2);
    if (this.topBar) this.topBar.style.height = `${barPercent}vh`;
    if (this.bottomBar) this.bottomBar.style.height = `${barPercent}vh`;

    if (this.visible) {
      this.skipTimer += dt;
      if (this.skippable && this.skipTimer >= CINEMATIC_CONFIG.CUTSCENE.SKIP_DELAY) {
        this.showSkipIndicator();
      }
    } else if (!this.letterbox.isActive()) {
      this.root?.classList.add('hidden');
    }
  }

  public dispose(): void {
    this.letterbox.dispose();
    this.root?.remove();
    this.root = null;
    this.topBar = null;
    this.bottomBar = null;
    this.subtitleWrap = null;
    this.speakerEl = null;
    this.subtitleTextEl = null;
    this.skipIndicatorEl = null;
    this.chapterTitleWrap = null;
    this.chapterTitleEl = null;
    this.chapterSubEl = null;
    this.pauseBadgeEl = null;
    this.progressFillEl = null;
  }
}
