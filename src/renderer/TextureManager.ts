import { IRAN_FLAG_COLORS } from '@/config/constants';

/**
 * مدیریت ساخت تکسچرهای GPU و تولید تمام بافت‌های پروسیجرال بدون فایل خارجی
 */
export class TextureManager {
  private readonly device: GPUDevice | null;
  private readonly managedTextures: Set<GPUTexture> = new Set();
  private readonly samplers: Map<string, GPUSampler> = new Map();

  public constructor(device: GPUDevice | null = null) {
    this.device = device;
  }

  /**
   * تولید پروسیجرال بافت پرچم ایران (1024x683) شامل سه نوار رنگی،
   * نقش هندسی «الله اکبر» در لبه‌ها، آرم مرکزی و ریزبافت پارچه
   */
  public static createProceduralFlagCanvas(width = 1024, height = 683): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('ایجاد کانتکست دوبعدی برای تولید تکسچر پرچم ناموفق بود.');
    }

    const bandHeight = height / 3;

    // سه نوار افقی مساوی: سبز، سفید، قرمز
    ctx.fillStyle = IRAN_FLAG_COLORS.green;
    ctx.fillRect(0, 0, width, Math.ceil(bandHeight));

    ctx.fillStyle = IRAN_FLAG_COLORS.white;
    ctx.fillRect(0, Math.floor(bandHeight), width, Math.ceil(bandHeight));

    ctx.fillStyle = IRAN_FLAG_COLORS.red;
    ctx.fillRect(0, Math.floor(bandHeight * 2), width, Math.ceil(bandHeight) + 2);

    // رسم خط کوفی هندسی تکرارشونده «الله اکبر» در لبه پایینی سبز و لبه بالایی قرمز
    TextureManager.drawKuficTakbirBorder(ctx, width, bandHeight - 28, 22);
    TextureManager.drawKuficTakbirBorder(ctx, width, bandHeight * 2 + 6, 22);

    // رسم آرم مرکزی پرچم در وسط نوار سفید
    TextureManager.drawCenterEmblem(ctx, width * 0.5, height * 0.5, bandHeight * 0.36);

    // افزودن نوار دوخت سمت میله پرچم برای حس واقعی پارچه
    ctx.fillStyle = 'rgba(20, 20, 25, 0.16)';
    ctx.fillRect(0, 0, 12, height);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(15, 4);
    ctx.lineTo(15, height - 4);
    ctx.stroke();
    ctx.setLineDash([]);

    // افزودن ریزبافت تار و پود پارچه برای نمایش طبیعی در نورپردازی
    ctx.fillStyle = 'rgba(0, 0, 0, 0.035)';
    for (let y = 0; y < height; y += 4) {
      ctx.fillRect(0, y, width, 1);
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
    for (let x = 0; x < width; x += 4) {
      ctx.fillRect(x, 0, 1, height);
    }

    return canvas;
  }

  /** رسم نقش هندسی کوفی «الله اکبر» در حاشیه نوارهای سبز و قرمز */
  private static drawKuficTakbirBorder(
    ctx: CanvasRenderingContext2D,
    totalWidth: number,
    topY: number,
    bandH: number
  ): void {
    const repeats = 11;
    const cellW = totalWidth / repeats;
    const u = bandH / 5;

    ctx.save();
    ctx.fillStyle = IRAN_FLAG_COLORS.white;

    for (let i = 0; i < repeats; i++) {
      const ox = i * cellW + cellW * 0.08;
      const cw = cellW * 0.84;
      const step = cw / 14;

      // نوار افقی پایه کوفی
      ctx.fillRect(ox, topY + bandH - u, cw, u * 0.85);

      // دندانه‌های هندسی متقارن الهام‌گرفته از خط بنایی «الله اکبر»
      const bars: ReadonlyArray<readonly [number, number, number]> = [
        [0, 1, 5],
        [2, 1, 4],
        [4, 2, 2.6],
        [7, 1, 5],
        [9, 1, 3.6],
        [11, 1, 5],
        [13, 1, 4.2],
      ];

      for (const [col, wCols, hUnits] of bars) {
        const bx = ox + col * step;
        const bw = Math.max(2, wCols * step * 0.85);
        const bh = hUnits * u;
        ctx.fillRect(bx, topY + bandH - bh, bw, bh);
      }

      // قلاب‌های افقی بالایی خط کوفی
      ctx.fillRect(ox + 2 * step, topY + u * 0.8, 3.2 * step, u * 0.8);
      ctx.fillRect(ox + 9 * step, topY + u * 1.2, 2.8 * step, u * 0.8);
    }

    ctx.restore();
  }

  /** رسم آرم متقارن مرکزی پرچم ایران با منحنی‌های برداری دقیق */
  private static drawCenterEmblem(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number
  ): void {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = IRAN_FLAG_COLORS.red;
    ctx.strokeStyle = IRAN_FLAG_COLORS.red;

    // شمشیر میانی (ستون عمودی مرکزی)
    const swordW = radius * 0.14;
    ctx.beginPath();
    ctx.moveTo(0, -radius * 0.92);
    ctx.lineTo(swordW * 0.65, -radius * 0.68);
    ctx.lineTo(swordW * 0.5, radius * 0.82);
    ctx.lineTo(0, radius * 1.02);
    ctx.lineTo(-swordW * 0.5, radius * 0.82);
    ctx.lineTo(-swordW * 0.65, -radius * 0.68);
    ctx.closePath();
    ctx.fill();

    // تشدید بالای ستون مرکزی
    ctx.lineWidth = radius * 0.11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-radius * 0.11, -radius * 1.0, radius * 0.12, 0.15 * Math.PI, 0.95 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(radius * 0.11, -radius * 1.0, radius * 0.12, 0.05 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // چهار هلال متقارن (دو هلال درونی و دو هلال بیرونی)
    const drawCrescent = (sign: number, outerR: number, innerR: number, offsetX: number): void => {
      ctx.beginPath();
      ctx.moveTo(sign * offsetX, -outerR * 0.78);
      ctx.bezierCurveTo(
        sign * (offsetX + outerR * 0.95),
        -outerR * 0.45,
        sign * (offsetX + outerR * 0.98),
        outerR * 0.55,
        sign * (offsetX * 0.35),
        outerR * 0.92
      );
      ctx.bezierCurveTo(
        sign * (offsetX + innerR * 0.62),
        outerR * 0.45,
        sign * (offsetX + innerR * 0.58),
        -outerR * 0.35,
        sign * offsetX,
        -outerR * 0.78
      );
      ctx.closePath();
      ctx.fill();
    };

    // هلال‌های بیرونی
    drawCrescent(1, radius * 0.98, radius * 0.72, radius * 0.22);
    drawCrescent(-1, radius * 0.98, radius * 0.72, radius * 0.22);

    // هلال‌های درونی
    drawCrescent(1, radius * 0.82, radius * 0.52, radius * 0.1);
    drawCrescent(-1, radius * 0.82, radius * 0.52, radius * 0.1);

    ctx.restore();
  }

  /**
   * تولید پروسیجرال بافت سنگفرش شبانه تکرارشونده برای زمین
   */
  public static createProceduralGroundCanvas(size = 512): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('ایجاد کانتکست دوبعدی برای تولید تکسچر زمین ناموفق بود.');
    }

    // رنگ ملات تیره بین سنگفرش‌ها
    ctx.fillStyle = '#141720';
    ctx.fillRect(0, 0, size, size);

    const rows = 8;
    const cols = 8;
    const tileW = size / cols;
    const tileH = size / rows;
    const grout = 4;

    let seed = 1337;
    const nextRand = (): number => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let r = 0; r < rows; r++) {
      const rowOffset = (r % 2) * (tileW * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * tileW + rowOffset + grout * 0.5;
        const y = r * tileH + grout * 0.5;
        const w = tileW - grout;
        const h = tileH - grout;

        const baseShade = 36 + Math.floor(nextRand() * 24);
        const blueShift = 6 + Math.floor(nextRand() * 10);
        ctx.fillStyle = `rgb(${baseShade}, ${baseShade + 3}, ${baseShade + blueShift})`;
        ctx.fillRect(x, y, w, h);

        // لبه روشن بالایی سنگفرش برای عمق بصری
        ctx.fillStyle = 'rgba(180, 195, 225, 0.08)';
        ctx.fillRect(x, y, w, 2);
        ctx.fillRect(x, y, 2, h);

        // سایه پایینی سنگفرش
        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.fillRect(x, y + h - 3, w, 3);
      }
    }

    // دانه‌بندی ریز سطح سنگ و آسفالت
    for (let i = 0; i < 3600; i++) {
      const gx = nextRand() * size;
      const gy = nextRand() * size;
      const alpha = 0.03 + nextRand() * 0.07;
      ctx.fillStyle = nextRand() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
      ctx.fillRect(gx, gy, 2, 2);
    }

    return canvas;
  }

  /**
   * تولید پروسیجرال بافت آسمان شب و ستاره‌ها
   */
  public static createProceduralSkyCanvas(size = 512): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('ایجاد کانتکست دوبعدی برای تولید تکسچر آسمان ناموفق بود.');
    }

    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, '#04060f');
    grad.addColorStop(0.55, '#0b1024');
    grad.addColorStop(1, '#141c33');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    let seed = 9001;
    const nextRand = (): number => {
      seed = (seed * 48271) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 420; i++) {
      const x = nextRand() * size;
      const y = nextRand() * size * 0.85;
      const r = 0.5 + nextRand() * 1.4;
      const brightness = 0.35 + nextRand() * 0.65;
      ctx.fillStyle = `rgba(220, 232, 255, ${brightness})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    return canvas;
  }

  /** بارگذاری تکسچر از نشانی اینترنتی یا مسیر محلی */
  public async loadFromUrl(url: string, label = 'url-texture'): Promise<GPUTexture> {
    const response = await fetch(url);
    const blob = await response.blob();
    const bitmap = await createImageBitmap(blob);
    const texture = this.createFromImageSource(bitmap, bitmap.width, bitmap.height, label);
    bitmap.close();
    return texture;
  }

  /** ساخت تکسچر WebGPU از داده‌های خام RGBA */
  public createFromRawData(
    data: Uint8Array,
    width: number,
    height: number,
    label = 'raw-texture'
  ): GPUTexture {
    if (!this.device) {
      throw new Error('دستگاه WebGPU برای ساخت تکسچر مقداردهی نشده است.');
    }

    const texture = this.device.createTexture({
      label,
      size: [width, height, 1],
      format: 'rgba8unorm',
      usage:
        GPUTextureUsage.TEXTURE_BINDING |
        GPUTextureUsage.COPY_DST |
        GPUTextureUsage.RENDER_ATTACHMENT,
    });

    this.device.queue.writeTexture(
      { texture },
      data.buffer,
      { offset: data.byteOffset, bytesPerRow: width * 4, rowsPerImage: height },
      [width, height, 1]
    );

    this.managedTextures.add(texture);
    return texture;
  }

  /** ساخت تکسچر WebGPU از HTMLCanvasElement پروسیجرال */
  public createFromCanvas(canvas: HTMLCanvasElement, label = 'canvas-texture'): GPUTexture {
    return this.createFromImageSource(canvas, canvas.width, canvas.height, label);
  }

  private createFromImageSource(
    source: HTMLCanvasElement | ImageBitmap,
    width: number,
    height: number,
    label: string
  ): GPUTexture {
    if (!this.device) {
      throw new Error('دستگاه WebGPU برای ساخت تکسچر مقداردهی نشده است.');
    }

    const texture = this.device.createTexture({
      label,
      size: [width, height, 1],
      format: 'rgba8unorm',
      usage:
        GPUTextureUsage.TEXTURE_BINDING |
        GPUTextureUsage.COPY_DST |
        GPUTextureUsage.RENDER_ATTACHMENT,
    });

    this.device.queue.copyExternalImageToTexture(
      { source },
      { texture },
      [width, height]
    );

    this.managedTextures.add(texture);
    return texture;
  }

  /** ایجاد یا بازیافت سمپلر با کلید مشخص */
  public getOrCreateSampler(key: string, descriptor: GPUSamplerDescriptor): GPUSampler {
    if (!this.device) {
      throw new Error('دستگاه WebGPU برای ساخت سمپلر مقداردهی نشده است.');
    }
    const existing = this.samplers.get(key);
    if (existing) {
      return existing;
    }
    const sampler = this.device.createSampler({ label: key, ...descriptor });
    this.samplers.set(key, sampler);
    return sampler;
  }

  /** آزادسازی تمام تکسچرهای GPU */
  public dispose(): void {
    for (const texture of this.managedTextures) {
      texture.destroy();
    }
    this.managedTextures.clear();
    this.samplers.clear();
  }
}
