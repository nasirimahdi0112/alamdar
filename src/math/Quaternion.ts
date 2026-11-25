import { Mat4 } from './Mat4';
import { Vec3 } from './Vec3';

/**
 * کلاس کواترنیون برای نمایش بدون قفل گیمبال چرخش‌های سه‌بعدی
 */
export class Quaternion {
  public x: number;
  public y: number;
  public z: number;
  public w: number;

  public constructor(x = 0, y = 0, z = 0, w = 1) {
    this.x = x;
    this.y = y;
    this.z = z;
    this.w = w;
  }

  /** ساخت کواترنیون از محور چرخش و زاویه (رادیان) */
  public static fromAxisAngle(axis: Vec3, angle: number): Quaternion {
    const half = angle * 0.5;
    const s = Math.sin(half);
    const len = axis.length();
    if (len < 1e-6) {
      return new Quaternion(0, 0, 0, 1);
    }
    const inv = 1 / len;
    return new Quaternion(axis.x * inv * s, axis.y * inv * s, axis.z * inv * s, Math.cos(half));
  }

  /** ساخت کواترنیون از زوایای اویلر به ترتیب YXZ (رادیان) */
  public static fromEuler(x: number, y: number, z: number): Quaternion {
    const c1 = Math.cos(x * 0.5);
    const c2 = Math.cos(y * 0.5);
    const c3 = Math.cos(z * 0.5);
    const s1 = Math.sin(x * 0.5);
    const s2 = Math.sin(y * 0.5);
    const s3 = Math.sin(z * 0.5);

    return new Quaternion(
      s1 * c2 * c3 + c1 * s2 * s3,
      c1 * s2 * c3 - s1 * c2 * s3,
      c1 * c2 * s3 - s1 * s2 * c3,
      c1 * c2 * c3 + s1 * s2 * s3
    );
  }

  /** ضرب درجا کواترنیون: this = this * q */
  public multiply(q: Quaternion): this {
    const ax = this.x, ay = this.y, az = this.z, aw = this.w;
    const bx = q.x, by = q.y, bz = q.z, bw = q.w;

    this.x = aw * bx + ax * bw + ay * bz - az * by;
    this.y = aw * by - ax * bz + ay * bw + az * bx;
    this.z = aw * bz + ax * by - ay * bx + az * bw;
    this.w = aw * bw - ax * bx - ay * by - az * bz;
    return this;
  }

  /** نرمال‌سازی درجا کواترنیون */
  public normalize(): this {
    const len = Math.hypot(this.x, this.y, this.z, this.w);
    if (len < 1e-12) {
      this.x = 0;
      this.y = 0;
      this.z = 0;
      this.w = 1;
    } else {
      const inv = 1 / len;
      this.x *= inv;
      this.y *= inv;
      this.z *= inv;
      this.w *= inv;
    }
    return this;
  }

  /** مزدوج درجا کواترنیون (معکوس برای کواترنیون یکه) */
  public conjugate(): this {
    this.x = -this.x;
    this.y = -this.y;
    this.z = -this.z;
    return this;
  }

  /** تبدیل کواترنیون به ماتریس چرخش ۴×۴ */
  public toMat4(): Mat4 {
    const out = new Mat4();
    const d = out.data;

    const x = this.x;
    const y = this.y;
    const z = this.z;
    const w = this.w;

    const x2 = x + x;
    const y2 = y + y;
    const z2 = z + z;
    const xx = x * x2;
    const xy = x * y2;
    const xz = x * z2;
    const yy = y * y2;
    const yz = y * z2;
    const zz = z * z2;
    const wx = w * x2;
    const wy = w * y2;
    const wz = w * z2;

    d[0] = 1 - (yy + zz);
    d[1] = xy + wz;
    d[2] = xz - wy;
    d[3] = 0;

    d[4] = xy - wz;
    d[5] = 1 - (xx + zz);
    d[6] = yz + wx;
    d[7] = 0;

    d[8] = xz + wy;
    d[9] = yz - wx;
    d[10] = 1 - (xx + yy);
    d[11] = 0;

    d[12] = 0;
    d[13] = 0;
    d[14] = 0;
    d[15] = 1;

    return out;
  }

  /** درون‌یابی کروی خطی (SLERP) به سمت کواترنیون q با ضریب t */
  public slerp(q: Quaternion, t: number): this {
    let bx = q.x;
    let by = q.y;
    let bz = q.z;
    let bw = q.w;

    let cosHalfTheta = this.x * bx + this.y * by + this.z * bz + this.w * bw;
    if (cosHalfTheta < 0) {
      cosHalfTheta = -cosHalfTheta;
      bx = -bx;
      by = -by;
      bz = -bz;
      bw = -bw;
    }

    if (cosHalfTheta >= 0.9995) {
      this.x += (bx - this.x) * t;
      this.y += (by - this.y) * t;
      this.z += (bz - this.z) * t;
      this.w += (bw - this.w) * t;
      return this.normalize();
    }

    const halfTheta = Math.acos(Math.min(1, cosHalfTheta));
    const sinHalfTheta = Math.sqrt(1.0 - cosHalfTheta * cosHalfTheta);
    const ratioA = Math.sin((1 - t) * halfTheta) / sinHalfTheta;
    const ratioB = Math.sin(t * halfTheta) / sinHalfTheta;

    this.x = this.x * ratioA + bx * ratioB;
    this.y = this.y * ratioA + by * ratioB;
    this.z = this.z * ratioA + bz * ratioB;
    this.w = this.w * ratioA + bw * ratioB;
    return this.normalize();
  }
}
