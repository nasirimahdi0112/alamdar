import type { FrameProfiler } from './FrameProfiler';
import type { PerformanceStats } from './PerformanceStats';
import type { PerformanceWarning } from './PerformanceWarning';

/**
 * لایه نمایشگر دیباگ گراف فریم‌تایم و هشدارهای زنده عملکرد (فعال فقط در حالت دیباگ / F1)
 */
export class PerformanceOverlay {
  private readonly root: HTMLDivElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly warnBox: HTMLDivElement;
  private readonly sectionBox: HTMLDivElement;
  private visible = false;
  private lastDrawAt = 0;

  public constructor(parent: HTMLElement = document.body) {
    this.root = document.createElement('div');
    this.root.className = 'perf-overlay hidden';

    const title = document.createElement('div');
    title.className = 'perf-overlay-title';
    title.textContent = 'نمودار زمان فریم (ms) و پروفایل بخش‌ها';

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'perf-graph-canvas';
    this.canvas.width = 248;
    this.canvas.height = 64;
    this.ctx = this.canvas.getContext('2d');

    this.sectionBox = document.createElement('div');
    this.sectionBox.className = 'perf-section-list';

    this.warnBox = document.createElement('div');
    this.warnBox.className = 'perf-warn-list';

    this.root.append(title, this.canvas, this.sectionBox, this.warnBox);
    parent.appendChild(this.root);
  }

  public setVisible(visible: boolean): void {
    this.visible = visible;
    this.root.classList.toggle('hidden', !visible);
  }

  public isVisible(): boolean {
    return this.visible;
  }

  public update(frameProfiler: FrameProfiler, stats: PerformanceStats, warnings: PerformanceWarning): void {
    if (!this.visible) return;
    const now = performance.now();
    if (now - this.lastDrawAt < 120) return;
    this.lastDrawAt = now;

    this.drawGraph(frameProfiler.getFrameTimeGraph(120));

    const breakdown = frameProfiler.getSectionBreakdown();
    const parts: string[] = [];
    breakdown.forEach((ms, key) => {
      parts.push(`${key}: ${ms.toFixed(2)}ms`);
    });
    this.sectionBox.textContent =
      parts.length > 0
        ? parts.slice(0, 6).join(' · ')
        : `Frame: ${stats.frameTime.toFixed(1)}ms · 1% Low: ${Math.round(1000 / Math.max(1, frameProfiler.getPercentileFrameTime(99)))} FPS`;

    const active = warnings.getActiveWarnings();
    this.warnBox.innerHTML = '';
    for (let i = Math.max(0, active.length - 2); i < active.length; i++) {
      const w = active[i];
      const item = document.createElement('div');
      item.className = `perf-warn-item sev-${w.severity}`;
      item.textContent = `⚠ ${w.message} — ${w.suggestion}`;
      this.warnBox.appendChild(item);
    }
  }

  private drawGraph(samples: readonly number[]): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(7, 11, 20, 0.9)';
    ctx.fillRect(0, 0, w, h);

    // خط مرجع ۶۰ FPS (16.67ms) و ۳۰ FPS (33.3ms)
    const y60 = h - (16.67 / 40) * h;
    const y30 = h - (33.3 / 40) * h;
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.35)';
    ctx.beginPath();
    ctx.moveTo(0, y60);
    ctx.lineTo(w, y60);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(248, 113, 113, 0.35)';
    ctx.beginPath();
    ctx.moveTo(0, y30);
    ctx.lineTo(w, y30);
    ctx.stroke();

    if (samples.length < 2) return;
    const step = w / Math.max(1, samples.length - 1);
    for (let i = 0; i < samples.length; i++) {
      const ms = Math.min(40, samples[i]);
      const barH = (ms / 40) * h;
      ctx.fillStyle = ms <= 18 ? '#4ade80' : ms <= 30 ? '#facc15' : '#f87171';
      ctx.fillRect(i * step, h - barH, Math.max(1.5, step - 0.5), barH);
    }
  }

  public dispose(): void {
    this.root.remove();
  }
}
