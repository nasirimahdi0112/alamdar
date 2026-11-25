import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import { MathUtils } from '@/math/MathUtils';

/**
 * افکت دانه فیلم (FilmGrain): بافت ظریف نویز سینمایی با نرخ به‌روزرسانی بهینه و کم‌مصرف
 */
export class FilmGrain {
  public intensity: number = CINEMATIC_CONFIG.EFFECTS.FILM_GRAIN.INTENSITY;
  public size: number = CINEMATIC_CONFIG.EFFECTS.FILM_GRAIN.SIZE;
  public luminanceJitter: number = CINEMATIC_CONFIG.EFFECTS.FILM_GRAIN.LUMINANCE_JITTER;
  public isActive = true;

  private tileCanvas: HTMLCanvasElement | null = null;
  private tileCtx: CanvasRenderingContext2D | null = null;
  private tileImage: ImageData | null = null;
  private frameTimer = 0;
  private offsetX = 0;
  private offsetY = 0;

  public async init(): Promise<void> {
    if (typeof document === 'undefined') return;
    const canvas = document.createElement('canvas');
    canvas.width = 96;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    this.tileCanvas = canvas;
    this.tileCtx = ctx;
    this.tileImage = ctx.createImageData(96, 96);
    this.regenerateNoiseTile();
  }

  public update(dt: number): void {
    if (!this.isActive) return;
    this.frameTimer += dt;
    if (this.frameTimer >= 1 / 24) {
      this.frameTimer = 0;
      this.offsetX = Math.floor(Math.random() * 96);
      this.offsetY = Math.floor(Math.random() * 96);
      this.regenerateNoiseTile();
    }
  }

  private regenerateNoiseTile(): void {
    if (!this.tileCtx || !this.tileImage) return;
    const data = this.tileImage.data;
    const jitter = 1 + (Math.random() - 0.5) * this.luminanceJitter;
    for (let i = 0; i < data.length; i += 4) {
      const v = MathUtils.clamp(Math.floor(Math.random() * 255 * jitter), 0, 255);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    this.tileCtx.putImageData(this.tileImage, 0, 0);
  }

  public setIntensity(intensity: number): void {
    this.intensity = MathUtils.clamp(intensity, 0, 0.35);
  }

  public setSize(size: number): void {
    this.size = MathUtils.clamp(size, 0.5, 4.0);
  }

  public render(_renderPass?: GPURenderPassEncoder): void {
    // رندر یکپارچه در کامپوزیتور پس‌پردازش
  }

  public renderOverlay(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    if (!this.isActive || this.intensity <= 0.002 || !this.tileCanvas) return;
    const pattern = ctx.createPattern(this.tileCanvas, 'repeat');
    if (!pattern) return;
    ctx.save();
    ctx.globalAlpha = MathUtils.clamp(this.intensity * 1.4, 0, 0.28);
    ctx.globalCompositeOperation = 'overlay';
    ctx.translate(-this.offsetX, -this.offsetY);
    ctx.scale(this.size, this.size);
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, (width + 96) / this.size, (height + 96) / this.size);
    ctx.restore();
  }

  public dispose(): void {
    this.tileCanvas = null;
    this.tileCtx = null;
    this.tileImage = null;
    this.isActive = false;
  }
}
