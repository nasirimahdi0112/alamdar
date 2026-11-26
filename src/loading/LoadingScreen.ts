import type { LoadingProgress } from './LoadingProgress';

/**
 * کنترل‌کننده نوار وضعیت بارگذاری پس‌زمینه برای سیستم استریمینگ فاز ۱۱
 */
export class StreamingLoadingScreen {
  private readonly root: HTMLDivElement;
  private readonly barFill: HTMLDivElement;
  private readonly labelEl: HTMLSpanElement;
  private unsubscribe: (() => void) | null = null;
  private visible = false;

  public constructor(progress: LoadingProgress, parent: HTMLElement = document.body) {
    this.root = document.createElement('div');
    this.root.className = 'perf-stream-toast hidden';

    this.labelEl = document.createElement('span');
    this.labelEl.className = 'perf-stream-label';
    this.labelEl.textContent = 'در حال استریم مناطق شهر...';

    const track = document.createElement('div');
    track.className = 'perf-stream-track';
    this.barFill = document.createElement('div');
    this.barFill.className = 'perf-stream-fill';
    track.appendChild(this.barFill);

    this.root.append(this.labelEl, track);
    parent.appendChild(this.root);

    this.unsubscribe = progress.subscribe((p, label) => {
      this.barFill.style.width = `${Math.round(p * 100)}%`;
      this.labelEl.textContent = label;
    });
  }

  public show(): void {
    this.visible = true;
    this.root.classList.remove('hidden');
  }

  public hide(): void {
    this.visible = false;
    this.root.classList.add('hidden');
  }

  public isVisible(): boolean {
    return this.visible;
  }

  public dispose(): void {
    this.unsubscribe?.();
    this.root.remove();
  }
}
