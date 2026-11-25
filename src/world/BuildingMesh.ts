import type { MeshData } from '@/config/types';

/**
 * سازنده و ترکیب‌کننده بهینه مش‌های هندسی سه‌بعدی ساختمان‌ها و اشیاء شهری
 * با پشتیبانی از وزن رئوس برای انکودینگ رنگ پنجره‌های روشن و ترکیب بدون سربار
 */
export class BuildingMesh {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly uvs: number[] = [];
  private readonly weights: number[] = [];
  private readonly indices: number[] = [];

  /** افزودن یک مکعب کامل با موقعیت مرکز، ابعاد و مقیاس تکرار تکسچر */
  public addBox(
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    uvScale = 0.25,
    weight = 0
  ): void {
    const hx = w * 0.5;
    const hy = h * 0.5;
    const hz = d * 0.5;

    const faces: ReadonlyArray<{
      n: readonly [number, number, number];
      v: ReadonlyArray<readonly [number, number, number]>;
      uSpan: number;
      vSpan: number;
    }> = [
      // جلو (+Z)
      { n: [0, 0, 1], v: [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]], uSpan: w, vSpan: h },
      // پشت (-Z)
      { n: [0, 0, -1], v: [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]], uSpan: w, vSpan: h },
      // راست (+X)
      { n: [1, 0, 0], v: [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]], uSpan: d, vSpan: h },
      // چپ (-X)
      { n: [-1, 0, 0], v: [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]], uSpan: d, vSpan: h },
      // بالا (+Y)
      { n: [0, 1, 0], v: [[-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]], uSpan: w, vSpan: d },
      // پایین (-Y)
      { n: [0, -1, 0], v: [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]], uSpan: w, vSpan: d },
    ];

    for (const face of faces) {
      const base = this.positions.length / 3;
      const uMax = Math.max(0.25, face.uSpan * uvScale);
      const vMax = Math.max(0.25, face.vSpan * uvScale);
      const uvCoords: ReadonlyArray<readonly [number, number]> = [
        [0, vMax],
        [uMax, vMax],
        [uMax, 0],
        [0, 0],
      ];

      for (let i = 0; i < 4; i++) {
        const pt = face.v[i];
        this.positions.push(cx + pt[0], cy + pt[1], cz + pt[2]);
        this.normals.push(face.n[0], face.n[1], face.n[2]);
        this.uvs.push(uvCoords[i][0], uvCoords[i][1]);
        this.weights.push(weight);
      }
      this.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }

  /** افزودن یک صفحه چهارضلعی جهت‌دار (مناسب برای پنجره‌ها، درها، تابلوها و بیلبورد LOD) */
  public addQuad(
    cx: number,
    cy: number,
    cz: number,
    width: number,
    height: number,
    nx: number,
    ny: number,
    nz: number,
    weight = 0
  ): void {
    const base = this.positions.length / 3;
    const hw = width * 0.5;
    const hh = height * 0.5;

    // بردار افقی عمود بر نرمال برای چینش دقیق چهارگوشه
    let rx = nz;
    let rz = -nx;
    const rLen = Math.hypot(rx, rz);
    if (rLen < 1e-4) {
      rx = 1;
      rz = 0;
    } else {
      rx /= rLen;
      rz /= rLen;
    }

    const corners: ReadonlyArray<readonly [number, number, number]> = [
      [cx - rx * hw, cy - hh, cz - rz * hw],
      [cx + rx * hw, cy - hh, cz + rz * hw],
      [cx + rx * hw, cy + hh, cz + rz * hw],
      [cx - rx * hw, cy + hh, cz - rz * hw],
    ];
    const uvCoords: ReadonlyArray<readonly [number, number]> = [
      [0, 1],
      [1, 1],
      [1, 0],
      [0, 0],
    ];

    for (let i = 0; i < 4; i++) {
      this.positions.push(corners[i][0], corners[i][1], corners[i][2]);
      this.normals.push(nx, ny, nz);
      this.uvs.push(uvCoords[i][0], uvCoords[i][1]);
      this.weights.push(weight);
    }
    this.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  /** افزودن استوانه عمودی (مناسب برای پایه چراغ، تنه درخت، تانکر آب و ستون) */
  public addCylinder(
    cx: number,
    baseY: number,
    cz: number,
    radiusBottom: number,
    radiusTop: number,
    height: number,
    segments = 10,
    weight = 0
  ): void {
    const startIdx = this.positions.length / 3;

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const angle = t * Math.PI * 2;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);

      this.positions.push(cx + cosA * radiusBottom, baseY, cz + sinA * radiusBottom);
      this.normals.push(cosA, 0, sinA);
      this.uvs.push(t, 0);
      this.weights.push(weight);

      this.positions.push(cx + cosA * radiusTop, baseY + height, cz + sinA * radiusTop);
      this.normals.push(cosA, 0, sinA);
      this.uvs.push(t, height * 0.5);
      this.weights.push(weight);
    }

    for (let i = 0; i < segments; i++) {
      const a = startIdx + i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      this.indices.push(a, c, b, b, c, d);
    }
  }

  /** افزودن نیم‌کره یا گنبد ایرانی روی پشت‌بام یا تاج درخت و حباب چراغ */
  public addDome(
    cx: number,
    baseY: number,
    cz: number,
    radius: number,
    heightScale = 1.0,
    rings = 6,
    segments = 12,
    fullSphere = false,
    weight = 0
  ): void {
    const startIdx = this.positions.length / 3;
    const maxPhi = fullSphere ? Math.PI : Math.PI * 0.5;

    for (let r = 0; r <= rings; r++) {
      const v = r / rings;
      const phi = v * maxPhi;
      const sinP = Math.sin(phi);
      const cosP = Math.cos(phi);

      for (let s = 0; s <= segments; s++) {
        const u = s / segments;
        const theta = u * Math.PI * 2;
        const nx = sinP * Math.cos(theta);
        const ny = cosP;
        const nz = sinP * Math.sin(theta);

        this.positions.push(
          cx + nx * radius,
          baseY + ny * radius * heightScale,
          cz + nz * radius
        );
        this.normals.push(nx, ny, nz);
        this.uvs.push(u, v);
        this.weights.push(weight);
      }
    }

    const rowStride = segments + 1;
    for (let r = 0; r < rings; r++) {
      for (let s = 0; s < segments; s++) {
        const a = startIdx + r * rowStride + s;
        const b = a + rowStride;
        this.indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }

  /** تبدیل داده‌های جمع‌آوری‌شده به ساختار MeshData آماده ارسال به GPU */
  public build(): MeshData {
    return {
      positions: new Float32Array(this.positions),
      normals: new Float32Array(this.normals),
      uvs: new Float32Array(this.uvs),
      weights: new Float32Array(this.weights),
      indices: new Uint32Array(this.indices),
      vertexCount: this.positions.length / 3,
      indexCount: this.indices.length,
    };
  }

  /** انتقال و چرخش یک MeshData در فضای جهانی و تبدیل آن به مش جدید */
  public static transformMesh(
    mesh: MeshData,
    tx: number,
    ty: number,
    tz: number,
    rotY = 0
  ): MeshData {
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const positions = new Float32Array(mesh.positions.length);
    const normals = new Float32Array(mesh.normals.length);

    for (let i = 0; i < mesh.vertexCount; i++) {
      const o = i * 3;
      const x = mesh.positions[o];
      const y = mesh.positions[o + 1];
      const z = mesh.positions[o + 2];
      positions[o] = x * cosY + z * sinY + tx;
      positions[o + 1] = y + ty;
      positions[o + 2] = -x * sinY + z * cosY + tz;

      const nx = mesh.normals[o];
      const ny = mesh.normals[o + 1];
      const nz = mesh.normals[o + 2];
      normals[o] = nx * cosY + nz * sinY;
      normals[o + 1] = ny;
      normals[o + 2] = -nx * sinY + nz * cosY;
    }

    return {
      positions,
      normals,
      uvs: new Float32Array(mesh.uvs),
      weights: mesh.weights ? new Float32Array(mesh.weights) : new Float32Array(mesh.vertexCount),
      indices: new Uint32Array(mesh.indices),
      vertexCount: mesh.vertexCount,
      indexCount: mesh.indexCount,
    };
  }

  /** ادغام سریع آرایه‌ای از MeshDataها به یک بافر واحد برای کاهش شدید Draw Callها */
  public static mergeMeshes(meshes: readonly MeshData[]): MeshData {
    let totalVerts = 0;
    let totalIndices = 0;
    for (const m of meshes) {
      totalVerts += m.vertexCount;
      totalIndices += m.indexCount;
    }

    const positions = new Float32Array(totalVerts * 3);
    const normals = new Float32Array(totalVerts * 3);
    const uvs = new Float32Array(totalVerts * 2);
    const weights = new Float32Array(totalVerts);
    const indices = new Uint32Array(totalIndices);

    let vOffset = 0;
    let iOffset = 0;

    for (const m of meshes) {
      if (m.vertexCount === 0 || m.indexCount === 0) {
        continue;
      }
      positions.set(m.positions, vOffset * 3);
      normals.set(m.normals, vOffset * 3);
      uvs.set(m.uvs, vOffset * 2);
      if (m.weights && m.weights.length === m.vertexCount) {
        weights.set(m.weights, vOffset);
      }
      for (let i = 0; i < m.indexCount; i++) {
        indices[iOffset + i] = m.indices[i] + vOffset;
      }
      vOffset += m.vertexCount;
      iOffset += m.indexCount;
    }

    return {
      positions,
      normals,
      uvs,
      weights,
      indices,
      vertexCount: totalVerts,
      indexCount: totalIndices,
    };
  }
}
