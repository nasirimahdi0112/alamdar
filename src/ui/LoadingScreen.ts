import { MathUtils } from '@/math/MathUtils';

/**
 * مدیریت صفحه بارگذاری با انیمیشن پرچم، نوار پیشرفت و محو شدن نرم
 */
export class LoadingScreen {
  private readonly rootElement: HTMLElement | null;
  private readonly progressBar: HTMLElement | null;
  private readonly statusText: HTMLElement | null;
  private hideTimerId: number | null = null;

  public constructor() {
    this.rootElement = document.getElementById('loading-screen');
    this.progressBar = document.getElementById('loading-progress-bar');
    this.statusText = document.getElementById('loading-status-text');
  }

  /** نمایش مجدد صفحه بارگذاری */
  public show(): void {
    if (!this.rootElement) {
      return;
    }
    if (this.hideTimerId !== null) {
      window.clearTimeout(this.hideTimerId);
      this.hideTimerId = null;
    }
    this.rootElement.classList.remove('hidden', 'fade-out');
  }

  /** به‌روزرسانی درصد پیشرفت (۰ تا ۱۰۰) و متن وضعیت */
  public setProgress(percent: number, message?: string): void {
    const clamped = MathUtils.clamp(percent, 0, 100);
    if (this.progressBar) {
      this.progressBar.style.width = `${clamped.toFixed(0)}%`;
    }
    if (message && this.statusText) {
      this.statusText.textContent = message;
    }
  }

  /** محو کردن نرم صفحه بارگذاری پس از آماده شدن صحنه */
  public hide(): void {
    if (!this.rootElement) {
      return;
    }
    this.setProgress(100, 'صحنه آماده است');
    this.rootElement.classList.add('fade-out');

    this.hideTimerId = window.setTimeout(() => {
      this.rootElement?.classList.add('hidden');
      this.hideTimerId = null;
    }, 1050);
  }

  /** پاک‌سازی تایمرها */
  public dispose(): void {
    if (this.hideTimerId !== null) {
      window.clearTimeout(this.hideTimerId);
      this.hideTimerId = null;
    }
  }
}
