/**
 * ویژوالایزر دایره‌ای مینیمال صدا (۶۰×۶۰ پیکسل) در گوشه پایین-چپ صفحه مخصوص حالت توسعه
 */
export class AudioVisualizer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly size = 60;
  private readonly enabledInEnv: boolean;

  public constructor(parent: HTMLElement) {
    this.enabledInEnv = Boolean(import.meta.env.DEV);

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'audio-visualizer';
    this.canvas.width = this.size * 2;
    this.canvas.height = this.size * 2;
    this.canvas.setAttribute('aria-hidden', 'true');

    this.ctx = this.canvas.getContext('2d');

    if (this.enabledInEnv) {
      parent.appendChild(this.canvas);
    }
  }

  /** ترسیم خطوط موج صوتی به صورت شعاعی حول یک دایره سفید با شفافیت ۰.۳ */
  public draw(analyserData: Uint8Array): void {
    if (!this.enabledInEnv || !this.ctx) {
      return;
    }

    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const baseRadius = w * 0.28;
    const maxBarLength = w * 0.2;

    ctx.clearRect(0, 0, w, h);

    // حلقه پایه دایره‌ای با رنگ سفید و شفافیت ۰.۳
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius, 0, Math.PI * 2);
    ctx.stroke();

    const count = Math.min(analyserData.length, 32);
    if (count === 0) {
      return;
    }

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';

    for (let i = 0; i < count; i++) {
      const value = analyserData[i] / 255;
      const angle = (i / count) * Math.PI * 2 - Math.PI * 0.5;
      const barLen = 2 + value * maxBarLength;

      const x1 = cx + Math.cos(angle) * baseRadius;
      const y1 = cy + Math.sin(angle) * baseRadius;
      const x2 = cx + Math.cos(angle) * (baseRadius + barLen);
      const y2 = cy + Math.sin(angle) * (baseRadius + barLen);

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  }

  /** نمایش یا پنهان کردن ویژوالایزر */
  public setVisible(visible: boolean): void {
    if (!this.enabledInEnv) {
      return;
    }
    this.canvas.style.display = visible ? 'block' : 'none';
  }

  /** حذف بوم ویژوالایزر از DOM */
  public dispose(): void {
    this.canvas.remove();
  }
}
