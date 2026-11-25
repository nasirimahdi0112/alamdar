import type { CharacterModel, SkinnedMeshData } from './types';

/** نواحی UV در اطلس ۵۱۲×۵۱۲ اختصاصی هر کاراکتر */
export type AtlasRegion = 'skin' | 'shirt' | 'pants' | 'hair' | 'eye' | 'accent';

interface AtlasRect {
  readonly u0: number;
  readonly v0: number;
  readonly u1: number;
  readonly v1: number;
  readonly matTag: number;
}

/** نگاشت دقیق نواحی اطلس و برچسب متریال برای شیدر (۰ پوست، ۱ لباس، ۲ مو، ۳ چشم، ۴ بازتاب/فلز) */
const ATLAS_RECTS: Readonly<Record<AtlasRegion, AtlasRect>> = {
  skin: { u0: 0.01, v0: 0.01, u1: 0.49, v1: 0.49, matTag: 0.0 },
  shirt: { u0: 0.51, v0: 0.01, u1: 0.99, v1: 0.49, matTag: 1.0 },
  pants: { u0: 0.01, v0: 0.51, u1: 0.49, v1: 0.99, matTag: 1.0 },
  hair: { u0: 0.51, v0: 0.51, u1: 0.74, v1: 0.74, matTag: 2.0 },
  eye: { u0: 0.76, v0: 0.51, u1: 0.99, v1: 0.74, matTag: 3.0 },
  accent: { u0: 0.51, v0: 0.76, u1: 0.99, v1: 0.99, matTag: 4.0 },
};

/**
 * سازنده مش پروسیجرال پوسته‌بندی‌شده (Skinned) با پشتیبانی حداکثر ۴ استخوان در هر رأس
 */
export class SkinnedMeshBuilder {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly uvs: number[] = [];
  private readonly boneIndices: number[] = [];
  private readonly boneWeights: number[] = [];
  private readonly materialTags: number[] = [];
  private readonly indices: number[] = [];
  private readonly heightScale: number;

  public constructor(heightScale = 1.0) {
    this.heightScale = heightScale;
  }

  /** افزودن یک رأس پوسته‌بندی‌شده با نرمال‌سازی خودکار وزن‌های استخوان */
  public addVertex(
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    u: number,
    v: number,
    region: AtlasRegion,
    b0: number,
    w0 = 1.0,
    b1 = 0,
    w1 = 0.0,
    customMatTag?: number
  ): number {
    const rect = ATLAS_RECTS[region];
    const idx = this.positions.length / 3;
    const s = this.heightScale;

    this.positions.push(x * s, y * s, z * s);
    const nLen = Math.hypot(nx, ny, nz) || 1;
    this.normals.push(nx / nLen, ny / nLen, nz / nLen);

    const mu = rect.u0 + Math.max(0, Math.min(1, u)) * (rect.u1 - rect.u0);
    const mv = rect.v0 + Math.max(0, Math.min(1, v)) * (rect.v1 - rect.v0);
    this.uvs.push(mu, mv);

    const sumW = Math.max(w0 + w1, 1e-5);
    this.boneIndices.push(b0, b1, 0, 0);
    this.boneWeights.push(w0 / sumW, w1 / sumW, 0, 0);
    this.materialTags.push(customMatTag !== undefined ? customMatTag : rect.matTag);
    return idx;
  }

  /** افزودن مکعب گردشده (برای قفسه سینه، شکم، لگن، کفش، کیف، کوله‌پشتی و لوازم) */
  public addBox(
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    region: AtlasRegion,
    bonePrimary: number,
    boneSecondary = bonePrimary,
    secondaryTopWeight = 0,
    customMatTag?: number
  ): void {
    const hx = sx * 0.5;
    const hy = sy * 0.5;
    const hz = sz * 0.5;
    const faces: ReadonlyArray<{
      readonly n: readonly [number, number, number];
      readonly c: ReadonlyArray<readonly [number, number, number, number, number]>;
    }> = [
      { n: [0, 0, 1], c: [[-hx, -hy, hz, 0, 1], [hx, -hy, hz, 1, 1], [hx, hy, hz, 1, 0], [-hx, hy, hz, 0, 0]] },
      { n: [0, 0, -1], c: [[hx, -hy, -hz, 0, 1], [-hx, -hy, -hz, 1, 1], [-hx, hy, -hz, 1, 0], [hx, hy, -hz, 0, 0]] },
      { n: [1, 0, 0], c: [[hx, -hy, hz, 0, 1], [hx, -hy, -hz, 1, 1], [hx, hy, -hz, 1, 0], [hx, hy, hz, 0, 0]] },
      { n: [-1, 0, 0], c: [[-hx, -hy, -hz, 0, 1], [-hx, -hy, hz, 1, 1], [-hx, hy, hz, 1, 0], [-hx, hy, -hz, 0, 0]] },
      { n: [0, 1, 0], c: [[-hx, hy, hz, 0, 1], [hx, hy, hz, 1, 1], [hx, hy, -hz, 1, 0], [-hx, hy, -hz, 0, 0]] },
      { n: [0, -1, 0], c: [[-hx, -hy, -hz, 0, 1], [hx, -hy, -hz, 1, 1], [hx, -hy, hz, 1, 0], [-hx, -hy, hz, 0, 0]] },
    ];

    for (const face of faces) {
      const base = this.positions.length / 3;
      for (const [ox, oy, oz, u, v] of face.c) {
        const topRatio = oy > 0 ? secondaryTopWeight : 0;
        this.addVertex(
          cx + ox,
          cy + oy,
          cz + oz,
          face.n[0],
          face.n[1],
          face.n[2],
          u,
          v,
          region,
          bonePrimary,
          1 - topRatio,
          boneSecondary,
          topRatio,
          customMatTag
        );
      }
      this.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }

  /** افزودن بیضی‌گون سه‌بعدی (برای سر، چشم‌ها، کلاه ایمنی، گیسو و شانه‌ها) */
  public addEllipsoid(
    cx: number,
    cy: number,
    cz: number,
    rx: number,
    ry: number,
    rz: number,
    region: AtlasRegion,
    boneIndex: number,
    rings = 8,
    sectors = 12,
    customMatTag?: number
  ): void {
    const base = this.positions.length / 3;
    for (let r = 0; r <= rings; r++) {
      const v = r / rings;
      const phi = v * Math.PI;
      const sinP = Math.sin(phi);
      const cosP = Math.cos(phi);
      for (let s = 0; s <= sectors; s++) {
        const u = s / sectors;
        const theta = u * Math.PI * 2;
        const nx = Math.cos(theta) * sinP;
        const ny = cosP;
        const nz = Math.sin(theta) * sinP;
        this.addVertex(
          cx + nx * rx,
          cy + ny * ry,
          cz + nz * rz,
          nx,
          ny,
          nz,
          u,
          v,
          region,
          boneIndex,
          1,
          0,
          0,
          customMatTag
        );
      }
    }
    for (let r = 0; r < rings; r++) {
      for (let s = 0; s < sectors; s++) {
        const a = base + r * (sectors + 1) + s;
        const b = a + sectors + 1;
        this.indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }

  /** افزودن استوانه مخروطی پوسته‌بندی‌شده با وزن‌دهی نرم بین دو استخوان بالا و پایین (مناسب بازو، پا، گردن، عصا و چادر) */
  public addTaperedCylinder(
    cx: number,
    yBottom: number,
    yTop: number,
    cz: number,
    rBottom: number,
    rTop: number,
    region: AtlasRegion,
    boneBottom: number,
    boneTop: number,
    radialSegments = 10,
    heightSegments = 3,
    customMatTag?: number
  ): void {
    const base = this.positions.length / 3;
    const h = Math.max(yTop - yBottom, 1e-4);
    const slope = (rBottom - rTop) / h;

    for (let row = 0; row <= heightSegments; row++) {
      const f = row / heightSegments;
      const y = yBottom + h * f;
      const r = rBottom + (rTop - rBottom) * f;
      for (let seg = 0; seg <= radialSegments; seg++) {
        const u = seg / radialSegments;
        const ang = u * Math.PI * 2;
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);
        this.addVertex(
          cx + cosA * r,
          y,
          cz + sinA * r,
          cosA,
          slope,
          sinA,
          u,
          1 - f,
          region,
          boneBottom,
          1 - f,
          boneTop,
          f,
          customMatTag
        );
      }
    }

    const stride = radialSegments + 1;
    for (let row = 0; row < heightSegments; row++) {
      for (let seg = 0; seg < radialSegments; seg++) {
        const a = base + row * stride + seg;
        const b = a + stride;
        this.indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }

  /** تولید نهایی SkinnedMeshData آماده ارسال به GPU */
  public build(): SkinnedMeshData {
    return {
      positions: new Float32Array(this.positions),
      normals: new Float32Array(this.normals),
      uvs: new Float32Array(this.uvs),
      boneIndices: new Float32Array(this.boneIndices),
      boneWeights: new Float32Array(this.boneWeights),
      materialTags: new Float32Array(this.materialTags),
      indices: new Uint32Array(this.indices),
      vertexCount: this.positions.length / 3,
      indexCount: this.indices.length,
    };
  }
}

/**
 * نگهدارنده مش پوسته‌بندی‌شده و بافت اطلس پروسیجرال کاراکتر
 */
export class CharacterMesh {
  public readonly model: CharacterModel;
  public readonly data: SkinnedMeshData;
  public readonly atlasTexture: HTMLCanvasElement;
  public readonly boundingRadius: number;

  public constructor(model: CharacterModel) {
    this.model = model;
    this.data = model.meshData;
    this.atlasTexture = model.atlasTexture;
    this.boundingRadius = Math.max(0.45, model.heightMeters * 0.35);
  }
}
