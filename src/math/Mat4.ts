import { Vec3 } from './Vec3';

/**
 * کلاس ماتریس ۴×۴ ستونی (Column-Major) سازگار با WebGPU و WebGL2
 */
export class Mat4 {
  public readonly data: Float32Array;

  public constructor(values?: Float32Array) {
    this.data = new Float32Array(16);
    if (values && values.length === 16) {
      this.data.set(values);
    } else {
      this.setIdentity();
    }
  }

  /** ایجاد ماتریس همانی جدید */
  public static identity(): Mat4 {
    return new Mat4();
  }

  /** تنظیم ماتریس فعلی به حالت همانی */
  public setIdentity(): this {
    const d = this.data;
    d.fill(0);
    d[0] = 1;
    d[5] = 1;
    d[10] = 1;
    d[15] = 1;
    return this;
  }

  /**
   * ماتریس پرسپکتیو دست‌راست
   * پارامتر zeroToOne برای WebGPU مقدار true (عمق 0 تا 1) و برای WebGL2 مقدار false (عمق -1 تا 1) است
   */
  public static perspective(
    fovRadians: number,
    aspect: number,
    near: number,
    far: number,
    zeroToOne = true
  ): Mat4 {
    const out = new Mat4();
    const d = out.data;
    const f = 1.0 / Math.tan(fovRadians * 0.5);
    const nf = 1.0 / (near - far);

    d.fill(0);
    d[0] = f / Math.max(aspect, 1e-5);
    d[5] = f;
    d[11] = -1;

    if (zeroToOne) {
      d[10] = far * nf;
      d[14] = far * near * nf;
    } else {
      d[10] = (far + near) * nf;
      d[14] = 2 * far * near * nf;
    }

    return out;
  }

  /** ماتریس دید دوربین (LookAt) در فضای دست‌راست */
  public static lookAt(eye: Vec3, target: Vec3, up: Vec3): Mat4 {
    const out = new Mat4();
    const d = out.data;

    let zx = eye.x - target.x;
    let zy = eye.y - target.y;
    let zz = eye.z - target.z;
    let zLen = Math.hypot(zx, zy, zz);

    if (zLen < 1e-6) {
      zz = 1;
      zLen = 1;
    }
    zx /= zLen;
    zy /= zLen;
    zz /= zLen;

    let xx = up.y * zz - up.z * zy;
    let xy = up.z * zx - up.x * zz;
    let xz = up.x * zy - up.y * zx;
    let xLen = Math.hypot(xx, xy, xz);
    if (xLen < 1e-6) {
      xx = 1;
      xy = 0;
      xz = 0;
      xLen = 1;
    }
    xx /= xLen;
    xy /= xLen;
    xz /= xLen;

    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;

    d[0] = xx;
    d[1] = yx;
    d[2] = zx;
    d[3] = 0;

    d[4] = xy;
    d[5] = yy;
    d[6] = zy;
    d[7] = 0;

    d[8] = xz;
    d[9] = yz;
    d[10] = zz;
    d[11] = 0;

    d[12] = -(xx * eye.x + xy * eye.y + xz * eye.z);
    d[13] = -(yx * eye.x + yy * eye.y + yz * eye.z);
    d[14] = -(zx * eye.x + zy * eye.y + zz * eye.z);
    d[15] = 1;

    return out;
  }

  /** ماتریس انتقال */
  public static translation(x: number, y: number, z: number): Mat4 {
    const out = new Mat4();
    out.data[12] = x;
    out.data[13] = y;
    out.data[14] = z;
    return out;
  }

  /** ماتریس چرخش حول محور دلخواه به اندازه زاویه (رادیان) */
  public static rotation(axis: Vec3, angle: number): Mat4 {
    const out = new Mat4();
    const d = out.data;

    let x = axis.x;
    let y = axis.y;
    let z = axis.z;
    const len = Math.hypot(x, y, z);
    if (len < 1e-6) {
      return out;
    }
    x /= len;
    y /= len;
    z /= len;

    const s = Math.sin(angle);
    const c = Math.cos(angle);
    const t = 1 - c;

    d[0] = x * x * t + c;
    d[1] = y * x * t + z * s;
    d[2] = z * x * t - y * s;
    d[3] = 0;

    d[4] = x * y * t - z * s;
    d[5] = y * y * t + c;
    d[6] = z * y * t + x * s;
    d[7] = 0;

    d[8] = x * z * t + y * s;
    d[9] = y * z * t - x * s;
    d[10] = z * z * t + c;
    d[11] = 0;

    d[12] = 0;
    d[13] = 0;
    d[14] = 0;
    d[15] = 1;

    return out;
  }

  /** ماتریس مقیاس */
  public static scale(x: number, y: number, z: number): Mat4 {
    const out = new Mat4();
    out.data[0] = x;
    out.data[5] = y;
    out.data[10] = z;
    return out;
  }

  /** ضرب درجا: this = this * m */
  public multiply(m: Mat4): this {
    const a = this.data;
    const b = m.data;

    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
    const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
    const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
    const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];

    for (let col = 0; col < 4; col++) {
      const offset = col * 4;
      const b0 = b[offset];
      const b1 = b[offset + 1];
      const b2 = b[offset + 2];
      const b3 = b[offset + 3];

      a[offset] = a00 * b0 + a10 * b1 + a20 * b2 + a30 * b3;
      a[offset + 1] = a01 * b0 + a11 * b1 + a21 * b2 + a31 * b3;
      a[offset + 2] = a02 * b0 + a12 * b1 + a22 * b2 + a32 * b3;
      a[offset + 3] = a03 * b0 + a13 * b1 + a23 * b2 + a33 * b3;
    }

    return this;
  }

  /** تبدیل یک نقطه سه‌بعدی با در نظر گرفتن انتقال و پرسپکتیو */
  public transformPoint(v: Vec3): Vec3 {
    const d = this.data;
    const x = v.x;
    const y = v.y;
    const z = v.z;
    const w = d[3] * x + d[7] * y + d[11] * z + d[15] || 1;
    return new Vec3(
      (d[0] * x + d[4] * y + d[8] * z + d[12]) / w,
      (d[1] * x + d[5] * y + d[9] * z + d[13]) / w,
      (d[2] * x + d[6] * y + d[10] * z + d[14]) / w
    );
  }

  /** تبدیل یک بردار جهت سه‌بعدی بدون اثر انتقال */
  public transformDirection(v: Vec3): Vec3 {
    const d = this.data;
    const x = v.x;
    const y = v.y;
    const z = v.z;
    return new Vec3(
      d[0] * x + d[4] * y + d[8] * z,
      d[1] * x + d[5] * y + d[9] * z,
      d[2] * x + d[6] * y + d[10] * z
    );
  }

  /** معکوس کردن درجا ماتریس ۴×۴ */
  public invert(): this {
    const a = this.data;
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
    const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
    const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
    const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];

    const b00 = a00 * a11 - a01 * a10;
    const b01 = a00 * a12 - a02 * a10;
    const b02 = a00 * a13 - a03 * a10;
    const b03 = a01 * a12 - a02 * a11;
    const b04 = a01 * a13 - a03 * a11;
    const b05 = a02 * a13 - a03 * a12;
    const b06 = a20 * a31 - a21 * a30;
    const b07 = a20 * a32 - a22 * a30;
    const b08 = a20 * a33 - a23 * a30;
    const b09 = a21 * a32 - a22 * a31;
    const b10 = a21 * a33 - a23 * a31;
    const b11 = a22 * a33 - a23 * a32;

    const det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (Math.abs(det) < 1e-12) {
      return this;
    }

    const invDet = 1.0 / det;
    a[0] = (a11 * b11 - a12 * b10 + a13 * b09) * invDet;
    a[1] = (a02 * b10 - a01 * b11 - a03 * b09) * invDet;
    a[2] = (a31 * b05 - a32 * b04 + a33 * b03) * invDet;
    a[3] = (a22 * b04 - a21 * b05 - a23 * b03) * invDet;
    a[4] = (a12 * b08 - a10 * b11 - a13 * b07) * invDet;
    a[5] = (a00 * b11 - a02 * b08 + a03 * b07) * invDet;
    a[6] = (a32 * b02 - a30 * b05 - a33 * b01) * invDet;
    a[7] = (a20 * b05 - a22 * b02 + a23 * b01) * invDet;
    a[8] = (a10 * b10 - a11 * b08 + a13 * b06) * invDet;
    a[9] = (a01 * b08 - a00 * b10 - a03 * b06) * invDet;
    a[10] = (a30 * b04 - a31 * b02 + a33 * b00) * invDet;
    a[11] = (a21 * b02 - a20 * b04 - a23 * b00) * invDet;
    a[12] = (a11 * b07 - a10 * b09 - a12 * b06) * invDet;
    a[13] = (a00 * b09 - a01 * b07 + a02 * b06) * invDet;
    a[14] = (a31 * b01 - a30 * b03 - a32 * b00) * invDet;
    a[15] = (a20 * b03 - a21 * b01 + a22 * b00) * invDet;

    return this;
  }

  /** ترانهاده درجا ماتریس */
  public transpose(): this {
    const a = this.data;
    let tmp: number;
    tmp = a[1]; a[1] = a[4]; a[4] = tmp;
    tmp = a[2]; a[2] = a[8]; a[8] = tmp;
    tmp = a[3]; a[3] = a[12]; a[12] = tmp;
    tmp = a[6]; a[6] = a[9]; a[9] = tmp;
    tmp = a[7]; a[7] = a[13]; a[13] = tmp;
    tmp = a[11]; a[11] = a[14]; a[14] = tmp;
    return this;
  }

  /** برگرداندن آرایه Float32Array برای ارسال مستقیم به GPU */
  public toArray(): Float32Array {
    return this.data;
  }
}
