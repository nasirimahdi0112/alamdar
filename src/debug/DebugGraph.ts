/**
 * نمودار خطی/میله‌ای سبک برای رسم تاریخچه FPS، زمان فریم یا مصرف حافظه در پنل دیباگ
 */
export class DebugGraph {
  private readonly samples: number[] = [];
  private readonly maxSamples: number;
  private readonly maxValue: number;
  private readonly label: string;

  public constructor(label: string, maxSamples = 90, maxValue = 60) {
    this.label = label;
    this.maxSamples = Math.max(20, maxSamples);
    this.maxValue = Math.max(1, maxValue);
  }

  public push(value: number): void {
    this.samples.push(value);
    if (this.samples.length > this.maxSamples) this.samples.shift();
  }

  public draw(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color = '#5eead4'): void {
    ctx.fillStyle = 'rgba(8, 12, 22, 0.85)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.strokeRect(x, y, w, h);

    if (this.samples.length > 1) {
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      const step = w / (this.samples.length - 1);
      for (let i = 0; i < this.samples.length; i++) {
        const norm = Math.min(1, Math.max(0, this.samples[i] / this.maxValue));
        const px = x + i * step;
        const py = y + h - norm * (h - 6) - 3;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '10px ui-monospace, monospace';
    const latest = this.samples.length > 0 ? this.samples[this.samples.length - 1].toFixed(1) : '0';
    ctx.fillText(`${this.label}: ${latest}`, x + 5, y + 12);
  }

  public clear(): void {
    this.samples.length = 0;
  }
}
