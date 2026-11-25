import { Noise } from '@/math/Noise';

/**
 * داده تکسچر پروسیجرال تولیدشده در حافظه بدون نیاز به هیچ فایل خارجی
 */
export interface TextureData {
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly canvas: HTMLCanvasElement;
  readonly pixels: Uint8ClampedArray;
}

/**
 * مولد تمام تکسچرهای پروسیجرال محیط شهری: آسفالت، پیاده‌رو، آجر، گچ، پنجره، فلز، چوب، سنگ و آسمان شب
 */
export class ProceduralTextures {
  private static readonly cache: Map<string, TextureData> = new Map();

  /** تولید یا بازیابی تکسچر کش‌شده بر اساس نام */
  public static createTexture(name: string, size = 256): TextureData {
    const cacheKey = `${name}_${size}`;
    const existing = ProceduralTextures.cache.get(cacheKey);
    if (existing) {
      return existing;
    }

    let created: TextureData;
    switch (name) {
      case 'asphalt':
        created = ProceduralTextures.createAsphalt(size);
        break;
      case 'sidewalk':
        created = ProceduralTextures.createSidewalk(size);
        break;
      case 'brick':
        created = ProceduralTextures.createBrickWall(size);
        break;
      case 'plaster':
        created = ProceduralTextures.createPlasterWall(size);
        break;
      case 'window_lit':
        created = ProceduralTextures.createWindow(true, size);
        break;
      case 'window_dark':
        created = ProceduralTextures.createWindow(false, size);
        break;
      case 'metal':
        created = ProceduralTextures.createMetal(size);
        break;
      case 'wood':
        created = ProceduralTextures.createWood(size);
        break;
      case 'stone':
        created = ProceduralTextures.createStone(size);
        break;
      case 'night_sky':
        created = ProceduralTextures.createNightSky();
        break;
      default:
        created = ProceduralTextures.createPlasterWall(size);
        break;
    }

    ProceduralTextures.cache.set(cacheKey, created);
    return created;
  }

  /** ۱. تکسچر آسفالت شبانه ۵۱۲×۵۱۲ با دانه سنگریزه، ترک‌های FBM و خط‌کشی سفید کناری */
  public static createAsphalt(size = 512): TextureData {
    const canvas = ProceduralTextures.makeCanvas(size, size);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return ProceduralTextures.wrapCanvas('asphalt', canvas);
    }

    const img = ctx.createImageData(size, size);
    const d = img.data;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const grain = Noise.hash(x * 1.7, y * 1.7) * 18;
        const fbmVal = Noise.fbm(u * 8, v * 8, 4, 2.1, 0.5);
        const crackNoise = Math.abs(Noise.fbm(u * 14 + 3.1, v * 14 - 1.7, 3, 2.2, 0.55));
        const crack = crackNoise < 0.045 ? -26 : 0;
        const dampPatch = fbmVal > 0.2 ? 9 : 0;

        let base = 42 + fbmVal * 14 + grain + crack + dampPatch;
        let r = base;
        let g = base + 2;
        let b = base + 7;

        // خطوط سفید کناری خیابان
        const nearEdge = (u > 0.035 && u < 0.068) || (u > 0.932 && u < 0.965);
        // خط‌چین میانی خیابان
        const centerDash = u > 0.486 && u < 0.514 && (v * 6) % 1 < 0.52;
        if (nearEdge || centerDash) {
          const wear = 0.78 + 0.22 * Noise.hash(x, y);
          r = 212 * wear;
          g = 214 * wear;
          b = 206 * wear;
        }

        const idx = (y * size + x) * 4;
        d[idx] = Math.max(0, Math.min(255, r));
        d[idx + 1] = Math.max(0, Math.min(255, g));
        d[idx + 2] = Math.max(0, Math.min(255, b));
        d[idx + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
    return ProceduralTextures.wrapCanvas('asphalt', canvas, d);
  }

  /** ۲. تکسچر پیاده‌رو ۵۱۲×۵۱۲ با موزاییک‌های مربعی ۳۰ سانتی ایرانی و درز بین آن‌ها */
  public static createSidewalk(size = 512): TextureData {
    const canvas = ProceduralTextures.makeCanvas(size, size);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return ProceduralTextures.wrapCanvas('sidewalk', canvas);
    }

    const tiles = 8;
    const tilePx = size / tiles;
    ctx.fillStyle = '#363b46';
    ctx.fillRect(0, 0, size, size);

    for (let ty = 0; ty < tiles; ty++) {
      for (let tx = 0; tx < tiles; tx++) {
        const h = Noise.hash(tx * 13 + 7, ty * 19 + 3);
        const shade = Math.floor(114 + h * 26);
        const warm = h > 0.55 ? 6 : 0;
        const x0 = Math.floor(tx * tilePx) + 2;
        const y0 = Math.floor(ty * tilePx) + 2;
        const w = Math.floor(tilePx) - 4;

        ctx.fillStyle = `rgb(${shade + warm}, ${shade + Math.floor(warm * 0.5)}, ${shade + 4})`;
        ctx.fillRect(x0, y0, w, w);

        // خط مورب ظریف موزاییک شهری ایرانی
        ctx.strokeStyle = 'rgba(30, 34, 42, 0.24)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x0 + 4, y0 + 4, w - 8, w - 8);
      }
    }

    // افزودن کمی نویز سطحی برای جلوگیری از ظاهر مصنوعی
    const img = ctx.getImageData(0, 0, size, size);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const p = i >> 2;
      const n = (Noise.hash(p % size, Math.floor(p / size)) - 0.5) * 14;
      d[i] = Math.max(0, Math.min(255, d[i] + n));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
    }
    ctx.putImageData(img, 0, 0);
    return ProceduralTextures.wrapCanvas('sidewalk', canvas, d);
  }

  /** ۳. تکسچر دیوار آجری ۲۵۶×۲۵۶ با آجرهای گرم ایرانی (قرمز/کاهگلی/قهوه‌ای) و ملات */
  public static createBrickWall(size = 256): TextureData {
    const canvas = ProceduralTextures.makeCanvas(size, size);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return ProceduralTextures.wrapCanvas('brick', canvas);
    }

    ctx.fillStyle = '#8b8378';
    ctx.fillRect(0, 0, size, size);

    const rows = 12;
    const cols = 6;
    const rowH = size / rows;
    const colW = size / cols;

    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (colW * 0.5);
      for (let c = -1; c <= cols; c++) {
        const h = Noise.hash(c * 17 + r * 5, r * 31 + 11);
        const red = Math.floor(156 + h * 42);
        const green = Math.floor(104 + h * 34);
        const blue = Math.floor(74 + h * 26);

        ctx.fillStyle = `rgb(${red}, ${green}, ${blue})`;
        ctx.fillRect(c * colW + offset + 2, r * rowH + 2, colW - 4, rowH - 3);
      }
    }

    const img = ctx.getImageData(0, 0, size, size);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const p = i >> 2;
      const x = p % size;
      const y = Math.floor(p / size);
      const grime = Noise.fbm(x / 36, y / 36, 3) * 18;
      d[i] = Math.max(0, Math.min(255, d[i] + grime));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + grime));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + grime));
    }
    ctx.putImageData(img, 0, 0);
    return ProceduralTextures.wrapCanvas('brick', canvas, d);
  }

  /** ۴. تکسچر دیوار گچی/سیمانی کرم ۲۵۶×۲۵۶ با سایه‌روشن، لکه‌های رطوبت و ترک‌های ظریف */
  public static createPlasterWall(size = 256): TextureData {
    const canvas = ProceduralTextures.makeCanvas(size, size);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return ProceduralTextures.wrapCanvas('plaster', canvas);
    }

    const img = ctx.createImageData(size, size);
    const d = img.data;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const stain = Noise.fbm(x / 48, y / 48, 4, 2.0, 0.5) * 24;
        const fine = (Noise.hash(x, y) - 0.5) * 10;
        const crack = Math.abs(Noise.fbm(x / 22 + 5, y / 22 + 2, 3)) < 0.03 ? -22 : 0;

        const idx = (y * size + x) * 4;
        d[idx] = Math.max(0, Math.min(255, 206 + stain + fine + crack));
        d[idx + 1] = Math.max(0, Math.min(255, 196 + stain + fine + crack));
        d[idx + 2] = Math.max(0, Math.min(255, 178 + stain + fine + crack));
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return ProceduralTextures.wrapCanvas('plaster', canvas, d);
  }

  /** ۵. تکسچر پنجره ۱۲۸×۱۲۸ در دو حالت روشن (با پرده و قاب) و خاموش */
  public static createWindow(lit: boolean, size = 128): TextureData {
    const canvas = ProceduralTextures.makeCanvas(size, size);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return ProceduralTextures.wrapCanvas(lit ? 'window_lit' : 'window_dark', canvas);
    }

    // قاب فلزی تیره پیرامون پنجره
    ctx.fillStyle = '#252a36';
    ctx.fillRect(0, 0, size, size);

    const pad = Math.floor(size * 0.09);
    const inner = size - pad * 2;
    const grad = ctx.createLinearGradient(0, pad, 0, pad + inner);
    if (lit) {
      grad.addColorStop(0, '#fff4cf');
      grad.addColorStop(0.55, '#ffd784');
      grad.addColorStop(1, '#e89d42');
    } else {
      grad.addColorStop(0, '#18243a');
      grad.addColorStop(0.5, '#11192a');
      grad.addColorStop(1, '#0c111e');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(pad, pad, inner, inner);

    // پرده نیمه‌باز در گوشه پنجره‌های روشن
    if (lit) {
      ctx.fillStyle = 'rgba(90, 56, 32, 0.28)';
      ctx.fillRect(pad, pad, inner * 0.24, inner);
      ctx.fillRect(pad + inner * 0.78, pad, inner * 0.22, inner);
    }

    // تقسیم‌کننده‌های داخلی قاب
    ctx.fillStyle = '#222732';
    ctx.fillRect(size * 0.48, pad, size * 0.04, inner);
    ctx.fillRect(pad, size * 0.48, inner, size * 0.04);

    const img = ctx.getImageData(0, 0, size, size);
    return ProceduralTextures.wrapCanvas(lit ? 'window_lit' : 'window_dark', canvas, img.data);
  }

  /** ۶. تکسچر فلز تیره با زنگ‌زدگی ملایم برای تیرهای چراغ، نرده و جعبه برق */
  public static createMetal(size = 256): TextureData {
    const canvas = ProceduralTextures.makeCanvas(size, size);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return ProceduralTextures.wrapCanvas('metal', canvas);
    }

    const img = ctx.createImageData(size, size);
    const d = img.data;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const brush = Noise.fbm(x / 60, y / 12, 3) * 16;
        const rustMask = Noise.fbm(x / 24 + 9.2, y / 24 - 4.1, 3);
        const rust = rustMask > 0.35 ? (rustMask - 0.35) * 95 : 0;

        const idx = (y * size + x) * 4;
        d[idx] = Math.max(0, Math.min(255, 58 + brush + rust * 1.1));
        d[idx + 1] = Math.max(0, Math.min(255, 62 + brush + rust * 0.45));
        d[idx + 2] = Math.max(0, Math.min(255, 70 + brush));
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return ProceduralTextures.wrapCanvas('metal', canvas, d);
  }

  /** ۷. تکسچر چوب قهوه‌ای با رگه‌های طولی برای نیمکت و تنه درخت */
  public static createWood(size = 256): TextureData {
    const canvas = ProceduralTextures.makeCanvas(size, size);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return ProceduralTextures.wrapCanvas('wood', canvas);
    }

    const img = ctx.createImageData(size, size);
    const d = img.data;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const ring = Math.sin(x * 0.18 + Noise.fbm(x / 30, y / 90, 3) * 5.0);
        const grain = ring * 16 + (Noise.hash(x, y) - 0.5) * 8;
        const idx = (y * size + x) * 4;
        d[idx] = Math.max(0, Math.min(255, 110 + grain));
        d[idx + 1] = Math.max(0, Math.min(255, 74 + grain * 0.75));
        d[idx + 2] = Math.max(0, Math.min(255, 48 + grain * 0.55));
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return ProceduralTextures.wrapCanvas('wood', canvas, d);
  }

  /** ۸. تکسچر سنگ خاکستری با بافت معدنی برای پایه‌ها و میدان مرکزی */
  public static createStone(size = 256): TextureData {
    const canvas = ProceduralTextures.makeCanvas(size, size);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return ProceduralTextures.wrapCanvas('stone', canvas);
    }

    const img = ctx.createImageData(size, size);
    const d = img.data;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const n = Noise.fbm(x / 28, y / 28, 4) * 28 + (Noise.hash(x, y) - 0.5) * 14;
        const idx = (y * size + x) * 4;
        d[idx] = Math.max(0, Math.min(255, 118 + n));
        d[idx + 1] = Math.max(0, Math.min(255, 120 + n));
        d[idx + 2] = Math.max(0, Math.min(255, 126 + n));
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return ProceduralTextures.wrapCanvas('stone', canvas, d);
  }

  /** ۹. تکسچر آسمان شب equirectangular (۲۰۴۸×۱۰۲۴) شامل کهکشان راه شیری، ستاره‌ها و ماه */
  public static createNightSky(width = 2048, height = 1024): TextureData {
    const canvas = ProceduralTextures.makeCanvas(width, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return ProceduralTextures.wrapCanvas('night_sky', canvas);
    }

    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#040610');
    grad.addColorStop(0.45, '#0b1022');
    grad.addColorStop(0.6, '#141730');
    grad.addColorStop(1, '#080914');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // نوار ملایم کهکشان راه شیری
    const rng = Noise.random(2025);
    ctx.save();
    ctx.globalAlpha = 0.08;
    for (let i = 0; i < 160; i++) {
      const t = i / 160;
      const mx = t * width;
      const my = height * (0.14 + 0.22 * Math.sin(t * Math.PI * 1.4) + (rng() - 0.5) * 0.06);
      const r = 35 + rng() * 65;
      const g = ctx.createRadialGradient(mx, my, 2, mx, my, r);
      g.addColorStop(0, '#a8c2ff');
      g.addColorStop(1, 'rgba(168, 194, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // ۲۰۰۰ ستاره پروسیجرال با اندازه و درخشندگی متنوع
    for (let i = 0; i < 2100; i++) {
      const sx = rng() * width;
      const sy = rng() * height * 0.55;
      const radius = 0.5 + rng() * 1.6;
      const alpha = 0.35 + rng() * 0.65;
      ctx.fillStyle = rng() > 0.3 ? `rgba(220, 232, 255, ${alpha})` : `rgba(255, 238, 205, ${alpha})`;
      ctx.beginPath();
      ctx.arc(sx, sy, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // قرص ماه و هاله
    const moonX = width * 0.28;
    const moonY = height * 0.22;
    const halo = ctx.createRadialGradient(moonX, moonY, 16, moonX, moonY, 110);
    halo.addColorStop(0, 'rgba(225, 235, 255, 0.75)');
    halo.addColorStop(0.35, 'rgba(130, 165, 235, 0.22)');
    halo.addColorStop(1, 'rgba(130, 165, 235, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 110, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f4f6fc';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 22, 0, Math.PI * 2);
    ctx.fill();

    return ProceduralTextures.wrapCanvas('night_sky', canvas);
  }

  private static makeCanvas(width: number, height: number): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  private static wrapCanvas(
    name: string,
    canvas: HTMLCanvasElement,
    pixels?: Uint8ClampedArray
  ): TextureData {
    return {
      name,
      width: canvas.width,
      height: canvas.height,
      canvas,
      pixels: pixels ?? new Uint8ClampedArray(0),
    };
  }
}
