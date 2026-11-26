import type { PerformanceStats } from '@/performance/PerformanceStats';
import type { WarningSeverity } from '@/performance/types';

/**
 * نمایشگر عملکرد در گوشه بالا-چپ (فقط در حالت دیباگ / کلید F1):
 * فونت مونواسپیس نیمه‌شفاف با رنگ‌بندی وضعیت (سبز: خوب، زرد: متوسط، قرمز: ضعیف) و اعلان لحظه‌ای هشدارها
 */
export class PerformanceHUD {
  private readonly stats: PerformanceStats;
  private readonly root: HTMLDivElement;
  private readonly presetBadge: HTMLDivElement;
  private readonly linesEl: HTMLPreElement;
  private readonly toastEl: HTMLDivElement;
  private visible = false;
  private lastRenderAt = 0;
  private toastTimer: number | null = null;
  private currentPresetLabel = 'بالا (High)';

  public constructor(stats: PerformanceStats, parent: HTMLElement = document.body) {
    this.stats = stats;

    this.root = document.createElement('div');
    this.root.className = 'perf-hud hidden';

    this.presetBadge = document.createElement('div');
    this.presetBadge.className = 'perf-hud-header';
    this.presetBadge.textContent = `عملکرد زنده · ${this.currentPresetLabel}`;

    this.linesEl = document.createElement('pre');
    this.linesEl.className = 'perf-hud-lines';

    this.root.append(this.presetBadge, this.linesEl);
    parent.appendChild(this.root);

    this.toastEl = document.createElement('div');
    this.toastEl.className = 'perf-toast hidden';
    parent.appendChild(this.toastEl);
  }

  public init(): void {
    this.setVisible(false);
  }

  public setPresetLabel(label: string): void {
    this.currentPresetLabel = label;
    this.presetBadge.textContent = `عملکرد زنده · ${label}`;
  }

  /** نمایش پیام کوتاه (۳.۵ ثانیه) برای تغییر پریست کیفیت، بهینه‌سازی خودکار یا هشدار مهم */
  public showToast(message: string, severity: WarningSeverity = 'info'): void {
    this.toastEl.textContent = message;
    this.toastEl.className = `perf-toast sev-${severity}`;
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.add('hidden');
      this.toastTimer = null;
    }, 3500);
  }

  public update(): void {
    if (!this.visible) return;
    const now = performance.now();
    if (now - this.lastRenderAt < 100) return;
    this.lastRenderAt = now;

    const fps = this.stats.fps;
    const statusClass = fps >= 50 ? 'perf-good' : fps >= 30 ? 'perf-warn' : 'perf-bad';
    this.root.className = `perf-hud ${statusClass}`;
    this.linesEl.textContent = this.stats.getFormattedStats();
  }

  public show(): void {
    this.setVisible(true);
  }

  public hide(): void {
    this.setVisible(false);
  }

  public setVisible(visible: boolean): void {
    this.visible = visible;
    this.root.classList.toggle('hidden', !visible);
    if (visible) {
      this.lastRenderAt = 0;
      this.update();
    }
  }

  public isVisible(): boolean {
    return this.visible;
  }

  public dispose(): void {
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.root.remove();
    this.toastEl.remove();
  }
}
