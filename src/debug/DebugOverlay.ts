import { DebugGraph } from './DebugGraph';

/**
 * پنل گرافیکی کوچک دیباگ برای نمایش همزمان نمودار FPS و مصرف حافظه (فقط در حالت دیباگ)
 */
export class DebugOverlay {
  private readonly root: HTMLDivElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly infoEl: HTMLDivElement;
  private readonly fpsGraph = new DebugGraph('FPS', 90, 90);
  private readonly memGraph = new DebugGraph('RAM (MB)', 90, 512);
  private visible = false;
  private lastDraw = 0;

  public constructor(parent: HTMLElement = document.body) {
    this.root = document.createElement('div');
    this.root.className = 'debug-overlay hidden';

    this.canvas = document.createElement('canvas');
    this.canvas.width = 250;
    this.canvas.height = 92;
    this.ctx = this.canvas.getContext('2d');

    this.infoEl = document.createElement('div');
    this.infoEl.className = 'debug-overlay-lines';

    this.root.append(this.canvas, this.infoEl);
    parent.appendChild(this.root);
  }

  public setVisible(visible: boolean): void {
    this.visible = visible;
    this.root.classList.toggle('hidden', !visible);
  }

  public isVisible(): boolean {
    return this.visible;
  }

  public update(fps: number, memMB: number, lines: readonly string[]): void {
    if (!this.visible) return;
    const now = performance.now();
    if (now - this.lastDraw < 150) return;
    this.lastDraw = now;

    this.fpsGraph.push(fps);
    this.memGraph.push(memMB);
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.fpsGraph.draw(this.ctx, 0, 0, 250, 44, '#4ade80');
      this.memGraph.draw(this.ctx, 0, 48, 250, 44, '#60a5fa');
    }
    this.infoEl.textContent = lines.join('\n');
  }

  public dispose(): void {
    this.fpsGraph.clear();
    this.memGraph.clear();
    this.root.remove();
  }
}
