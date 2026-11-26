import NIGHT_CONFIG from '@/config/nightConfig';
import { MathUtils } from '@/math/MathUtils';
import type { TransitionType } from './types';

/**
 * مدیریت انیمیشن انتقال بصری بین شب‌ها (FadeToBlack، Sunrise، TimeLapse) به همراه کارت عنوان شب جدید
 */
export class NightTransition {
  public type: TransitionType = 'FadeToBlack';
  public duration: number = NIGHT_CONFIG.TRANSITION.FADE_DURATION;
  public progress = 1;
  public isActive = false;

  private elapsed = 0;
  private titleTimer = 0;
  private titleDuration: number = NIGHT_CONFIG.TRANSITION.TITLE_CARD_DURATION;
  private overlayEl: HTMLDivElement | null = null;
  private titleCardEl: HTMLDivElement | null = null;
  private titleTextEl: HTMLDivElement | null = null;
  private subtitleTextEl: HTMLDivElement | null = null;
  private onComplete: (() => void) | null = null;

  public constructor(parent: HTMLElement = document.body) {
    const overlay = document.createElement('div');
    overlay.className = 'night-transition-overlay hidden';

    const card = document.createElement('div');
    card.className = 'night-title-card hidden';
    card.setAttribute('dir', 'rtl');

    const titleEl = document.createElement('div');
    titleEl.className = 'night-title-card-main';
    const subEl = document.createElement('div');
    subEl.className = 'night-title-card-sub';
    card.append(titleEl, subEl);

    parent.append(overlay, card);
    this.overlayEl = overlay;
    this.titleCardEl = card;
    this.titleTextEl = titleEl;
    this.subtitleTextEl = subEl;
  }

  /** شروع انیمیشن انتقال به شب بعد */
  public startTransition(type: TransitionType, onComplete?: () => void): void {
    this.type = type;
    this.duration =
      type === 'TimeLapse'
        ? NIGHT_CONFIG.TRANSITION.FADE_DURATION * 0.85
        : NIGHT_CONFIG.TRANSITION.FADE_DURATION;
    this.elapsed = 0;
    this.progress = 0;
    this.isActive = true;
    this.onComplete = onComplete ?? null;

    if (this.overlayEl) {
      this.overlayEl.className = `night-transition-overlay transition-${type.toLowerCase()}`;
      this.overlayEl.style.opacity = '0';
    }
  }

  /** نمایش کارت عنوان شب («شب ۱» برای ۵ ثانیه) */
  public showTitleCard(title: string, subtitle = ''): void {
    if (!this.titleCardEl || !this.titleTextEl || !this.subtitleTextEl) return;
    this.titleTextEl.textContent = title;
    this.subtitleTextEl.textContent = subtitle;
    this.subtitleTextEl.classList.toggle('hidden', subtitle.length === 0);
    this.titleTimer = this.titleDuration;
    this.titleCardEl.classList.remove('hidden');
    this.titleCardEl.style.opacity = '1';
  }

  public update(dt: number): void {
    if (this.titleTimer > 0 && this.titleCardEl) {
      this.titleTimer = Math.max(0, this.titleTimer - dt);
      const fadeOut = this.titleTimer < 1.0 ? this.titleTimer : 1.0;
      this.titleCardEl.style.opacity = String(MathUtils.clamp(fadeOut, 0, 1));
      if (this.titleTimer <= 0) {
        this.titleCardEl.classList.add('hidden');
      }
    }

    if (!this.isActive) return;
    this.elapsed += Math.max(0, dt);
    this.progress = MathUtils.clamp(this.elapsed / Math.max(0.1, this.duration), 0, 1);

    if (this.overlayEl) {
      // منحنی نرم ورود و خروج انتقال
      const alpha = this.progress < 0.5 ? this.progress * 2 : (1 - this.progress) * 2;
      this.overlayEl.style.opacity = String(MathUtils.clamp(alpha, 0, 1));
    }

    if (this.progress >= 1) {
      this.isActive = false;
      this.overlayEl?.classList.add('hidden');
      const cb = this.onComplete;
      this.onComplete = null;
      cb?.();
    }
  }

  public isFinished(): boolean {
    return !this.isActive;
  }

  public render(_renderPass?: GPURenderPassEncoder): void {
    // لایه انتقال روی DOM/CSS با شتاب GPU رندر می‌شود و با هر دو WebGPU و WebGL2 سازگار است
  }

  public dispose(): void {
    this.overlayEl?.remove();
    this.titleCardEl?.remove();
    this.overlayEl = null;
    this.titleCardEl = null;
    this.titleTextEl = null;
    this.subtitleTextEl = null;
    this.onComplete = null;
  }
}
