/**
 * کلاس بردار سه‌بعدی با عملیات بهینه بدون ایجاد اشیای اضافه در حلقه فیزیک
 */
export class Vec3 {
  public x: number;
  public y: number;
  public z: number;
  private readonly buffer: Float32Array;

  public constructor(x = 0, y = 0, z = 0) {
    this.x = x;
    this.y = y;
    this.z = z;
    this.buffer = new Float32Array(3);
  }

  /** بردار صفر (0, 0, 0) */
  public static zero(): Vec3 {
    return new Vec3(0, 0, 0);
  }

  /** بردار یکه (1, 1, 1) */
  public static one(): Vec3 {
    return new Vec3(1, 1, 1);
  }

  /** جهت بالا (0, 1, 0) */
  public static up(): Vec3 {
    return new Vec3(0, 1, 0);
  }

  /** جهت راست (1, 0, 0) */
  public static right(): Vec3 {
    return new Vec3(1, 0, 0);
  }

  /** جهت روبه‌جلو در سیستم دست‌راست (0, 0, -1) */
  public static forward(): Vec3 {
    return new Vec3(0, 0, -1);
  }

  /** تنظیم مستقیم مؤلفه‌های بردار */
  public set(x: number, y: number, z: number): this {
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  }

  /** کپی مقادیر از بردار دیگر بدون تخصیص حافظه */
  public copy(v: Vec3): this {
    this.x = v.x;
    this.y = v.y;
    this.z = v.z;
    return this;
  }

  /** جمع درجا با بردار دیگر */
  public add(v: Vec3): this {
    this.x += v.x;
    this.y += v.y;
    this.z += v.z;
    return this;
  }

  /** جمع درجا با بردار مقیاس‌شده (this += v * s) */
  public addScaled(v: Vec3, s: number): this {
    this.x += v.x * s;
    this.y += v.y * s;
    this.z += v.z * s;
    return this;
  }

  /** تفریق درجا از بردار دیگر */
  public sub(v: Vec3): this {
    this.x -= v.x;
    this.y -= v.y;
    this.z -= v.z;
    return this;
  }

  /** ضرب درجا در عدد اسکالر */
  public scale(s: number): this {
    this.x *= s;
    this.y *= s;
    this.z *= s;
    return this;
  }

  /** ضرب داخلی دو بردار */
  public dot(v: Vec3): number {
    return this.x * v.x + this.y * v.y + this.z * v.z;
  }

  /** ضرب خارجی درجا (this = this × v) */
  public cross(v: Vec3): this {
    const ax = this.x;
    const ay = this.y;
    const az = this.z;
    this.x = ay * v.z - az * v.y;
    this.y = az * v.x - ax * v.z;
    this.z = ax * v.y - ay * v.x;
    return this;
  }

  /** محاسبه ضرب خارجی بین دو بردار و ذخیره در این بردار بدون تخصیص حافظه */
  public crossVectors(a: Vec3, b: Vec3): this {
    const ax = a.x;
    const ay = a.y;
    const az = a.z;
    const bx = b.x;
    const by = b.y;
    const bz = b.z;
    this.x = ay * bz - az * by;
    this.y = az * bx - ax * bz;
    this.z = ax * by - ay * bx;
    return this;
  }

  /** طول اقلیدسی بردار */
  public length(): number {
    return Math.hypot(this.x, this.y, this.z);
  }

  /** مجذور طول بردار برای جلوگیری از جذر غیرضروری */
  public lengthSquared(): number {
    return this.x * this.x + this.y * this.y + this.z * this.z;
  }

  /** نرمال‌سازی درجا به طول یک */
  public normalize(): this {
    const lenSq = this.lengthSquared();
    if (lenSq > 1e-12) {
      const invLen = 1 / Math.sqrt(lenSq);
      this.x *= invLen;
      this.y *= invLen;
      this.z *= invLen;
    }
    return this;
  }

  /** ایجاد کپی مستقل از بردار */
  public clone(): Vec3 {
    return new Vec3(this.x, this.y, this.z);
  }

  /** درون‌یابی خطی درجا به سمت بردار v با ضریب t */
  public lerp(v: Vec3, t: number): this {
    this.x += (v.x - this.x) * t;
    this.y += (v.y - this.y) * t;
    this.z += (v.z - this.z) * t;
    return this;
  }

  /** فاصله اقلیدسی تا بردار دیگر */
  public distance(v: Vec3): number {
    const dx = this.x - v.x;
    const dy = this.y - v.y;
    const dz = this.z - v.z;
    return Math.hypot(dx, dy, dz);
  }

  /** تبدیل به Float32Array بافر مشترک برای ارسال سریع به GPU */
  public toArray(): Float32Array {
    this.buffer[0] = this.x;
    this.buffer[1] = this.y;
    this.buffer[2] = this.z;
    return this.buffer;
  }
}
