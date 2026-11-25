/**
 * کتابخانه جامع تولید نویز پروسیجرال بدون وابستگی خارجی
 * شامل Perlin 2D/3D، Simplex 2D، FBM، هش قطعی و مولد تصادفی با Seed
 */
export class Noise {
  /** جدول جایگشت استاندارد پرلین (۵۱۲ عنصر برای جلوگیری از سرریز اندیس) */
  private static readonly PERM: Uint8Array = Noise.buildPermutationTable();

  /** بردارهای گرادیان سه‌بعدی کلاسیک پرلین */
  private static readonly GRAD3: ReadonlyArray<readonly [number, number, number]> = [
    [1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0],
    [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1],
    [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1],
  ];

  private static readonly F2 = 0.5 * (Math.sqrt(3.0) - 1.0);
  private static readonly G2 = (3.0 - Math.sqrt(3.0)) / 6.0;

  /** ساخت قطعی جدول جایگشت با بذر ثابت برای یکنواختی بین اجراها */
  private static buildPermutationTable(): Uint8Array {
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) {
      p[i] = i;
    }
    const rng = Noise.random(1337);
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = p[i];
      p[i] = p[j];
      p[j] = tmp;
    }
    const perm = new Uint8Array(512);
    for (let i = 0; i < 512; i++) {
      perm[i] = p[i & 255];
    }
    return perm;
  }

  private static fade(t: number): number {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  private static lerp(a: number, b: number, t: number): number {
    return a + t * (b - a);
  }

  private static grad2(hashVal: number, x: number, y: number): number {
    const g = Noise.GRAD3[hashVal % 12];
    return g[0] * x + g[1] * y;
  }

  private static grad3(hashVal: number, x: number, y: number, z: number): number {
    const g = Noise.GRAD3[hashVal % 12];
    return g[0] * x + g[1] * y + g[2] * z;
  }

  /**
   * الگوریتم نویز پرلین کلاسیک ۲ بعدی با خروجی در بازه [-1, 1]
   */
  public static perlin2D(x: number, y: number): number {
    const xi = Math.floor(x) & 255;
    const yi = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);

    const u = Noise.fade(xf);
    const v = Noise.fade(yf);

    const perm = Noise.PERM;
    const aa = perm[perm[xi] + yi];
    const ab = perm[perm[xi] + yi + 1];
    const ba = perm[perm[xi + 1] + yi];
    const bb = perm[perm[xi + 1] + yi + 1];

    const x1 = Noise.lerp(Noise.grad2(aa, xf, yf), Noise.grad2(ba, xf - 1, yf), u);
    const x2 = Noise.lerp(Noise.grad2(ab, xf, yf - 1), Noise.grad2(bb, xf - 1, yf - 1), u);
    return Math.max(-1, Math.min(1, Noise.lerp(x1, x2, v)));
  }

  /**
   * الگوریتم نویز پرلین کلاسیک ۳ بعدی با خروجی در بازه [-1, 1]
   */
  public static perlin3D(x: number, y: number, z: number): number {
    const xi = Math.floor(x) & 255;
    const yi = Math.floor(y) & 255;
    const zi = Math.floor(z) & 255;

    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const zf = z - Math.floor(z);

    const u = Noise.fade(xf);
    const v = Noise.fade(yf);
    const w = Noise.fade(zf);

    const perm = Noise.PERM;
    const aaa = perm[perm[perm[xi] + yi] + zi];
    const aba = perm[perm[perm[xi] + yi + 1] + zi];
    const aab = perm[perm[perm[xi] + yi] + zi + 1];
    const abb = perm[perm[perm[xi] + yi + 1] + zi + 1];
    const baa = perm[perm[perm[xi + 1] + yi] + zi];
    const bba = perm[perm[perm[xi + 1] + yi + 1] + zi];
    const bab = perm[perm[perm[xi + 1] + yi] + zi + 1];
    const bbb = perm[perm[perm[xi + 1] + yi + 1] + zi + 1];

    const x1 = Noise.lerp(Noise.grad3(aaa, xf, yf, zf), Noise.grad3(baa, xf - 1, yf, zf), u);
    const x2 = Noise.lerp(Noise.grad3(aba, xf, yf - 1, zf), Noise.grad3(bba, xf - 1, yf - 1, zf), u);
    const y1 = Noise.lerp(x1, x2, v);

    const x3 = Noise.lerp(Noise.grad3(aab, xf, yf, zf - 1), Noise.grad3(bab, xf - 1, yf, zf - 1), u);
    const x4 = Noise.lerp(Noise.grad3(abb, xf, yf - 1, zf - 1), Noise.grad3(bbb, xf - 1, yf - 1, zf - 1), u);
    const y2 = Noise.lerp(x3, x4, v);

    return Math.max(-1, Math.min(1, Noise.lerp(y1, y2, w)));
  }

  /**
   * الگوریتم نویز سیمپلکس ۲ بعدی (سریع‌تر و همسانگردتر از پرلین) در بازه [-1, 1]
   */
  public static simplex2D(x: number, y: number): number {
    const s = (x + y) * Noise.F2;
    const i = Math.floor(x + s);
    const j = Math.floor(y + s);
    const t = (i + j) * Noise.G2;

    const x0 = x - (i - t);
    const y0 = y - (j - t);

    const i1 = x0 > y0 ? 1 : 0;
    const j1 = x0 > y0 ? 0 : 1;

    const x1 = x0 - i1 + Noise.G2;
    const y1 = y0 - j1 + Noise.G2;
    const x2 = x0 - 1.0 + 2.0 * Noise.G2;
    const y2 = y0 - 1.0 + 2.0 * Noise.G2;

    const ii = i & 255;
    const jj = j & 255;
    const perm = Noise.PERM;

    const gi0 = perm[ii + perm[jj]] % 12;
    const gi1 = perm[ii + i1 + perm[jj + j1]] % 12;
    const gi2 = perm[ii + 1 + perm[jj + 1]] % 12;

    let n0 = 0;
    let t0 = 0.5 - x0 * x0 - y0 * y0;
    if (t0 >= 0) {
      t0 *= t0;
      const g = Noise.GRAD3[gi0];
      n0 = t0 * t0 * (g[0] * x0 + g[1] * y0);
    }

    let n1 = 0;
    let t1 = 0.5 - x1 * x1 - y1 * y1;
    if (t1 >= 0) {
      t1 *= t1;
      const g = Noise.GRAD3[gi1];
      n1 = t1 * t1 * (g[0] * x1 + g[1] * y1);
    }

    let n2 = 0;
    let t2 = 0.5 - x2 * x2 - y2 * y2;
    if (t2 >= 0) {
      t2 *= t2;
      const g = Noise.GRAD3[gi2];
      n2 = t2 * t2 * (g[0] * x2 + g[1] * y2);
    }

    return Math.max(-1, Math.min(1, 70.0 * (n0 + n1 + n2)));
  }

  /**
   * حرکت براونی کسری (FBM) با ترکیب چند اکتاو نویز برای سطوح طبیعی آسفالت، گچ و ابر
   */
  public static fbm(
    x: number,
    y: number,
    octaves = 4,
    lacunarity = 2.0,
    persistence = 0.5
  ): number {
    let total = 0;
    let frequency = 1.0;
    let amplitude = 1.0;
    let maxAmplitude = 0;

    for (let i = 0; i < octaves; i++) {
      total += Noise.simplex2D(x * frequency, y * frequency) * amplitude;
      maxAmplitude += amplitude;
      amplitude *= persistence;
      frequency *= lacunarity;
    }

    return maxAmplitude > 0 ? total / maxAmplitude : 0;
  }

  /**
   * تابع هش ۲ بعدی قطعی با خروجی در بازه [0, 1] برای تولید پایدار ساختمان‌ها
   */
  public static hash(x: number, y: number): number {
    let h = Math.imul(Math.floor(x) ^ 0x27d4eb2d, 0x165667b1);
    h = Math.imul((h ^ Math.floor(y)) ^ 0x85ebca6b, 0xc2b2ae35);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  /**
   * مولد اعداد شبه‌تصادفی قطعی (Mulberry32) با بذر مشخص در بازه [0, 1)
   */
  public static random(seed: number): () => number {
    let state = seed >>> 0;
    return () => {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
}
