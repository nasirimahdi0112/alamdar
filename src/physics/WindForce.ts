import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';

/**
 * شبیه‌ساز میدان سرعت باد سه‌بعدی شامل جریان اصلی، تندباد سینوسی، توربولانس نویز و گرداب‌های عرضی
 */
export class WindForce {
  public readonly direction: Vec3;
  public readonly targetDirection: Vec3;
  public baseStrength: number;
  public frequency: number;
  public amplitude: number;
  public turbulenceScale: number;

  private readonly tempWind: Vec3 = new Vec3();
  private readonly tempPerp: Vec3 = new Vec3();

  public constructor(
    direction: Vec3 = new Vec3(1, 0, 0.3),
    baseStrength = 3.0,
    frequency = 0.5,
    amplitude = 1.5
  ) {
    this.direction = direction.clone().normalize();
    this.targetDirection = this.direction.clone();
    this.baseStrength = baseStrength;
    this.frequency = frequency;
    this.amplitude = amplitude;
    this.turbulenceScale = 0.55;
  }

  /** تغییر تدریجی جهت باد به سمت بردار هدف */
  public setDirection(dir: Vec3): void {
    this.targetDirection.copy(dir).normalize();
  }

  /** تولید جهت افقی تصادفی جدید برای باد */
  public randomizeDirection(): Vec3 {
    const angle = MathUtils.randomRange(0, Math.PI * 2);
    const elevation = MathUtils.randomRange(-0.04, 0.08);
    this.targetDirection.set(Math.cos(angle), elevation, Math.sin(angle)).normalize();
    return this.targetDirection.clone();
  }

  /** تغییر شدت پایه باد در بازه معتبر ۰ تا ۱۴ (شامل تندباد طوفان) */
  public setStrength(strength: number): void {
    this.baseStrength = MathUtils.clamp(strength, 0, 14);
  }

  /** به‌روزرسانی نرم جهت باد در هر گام شبیه‌سازی */
  public updateDirection(dt: number): void {
    const t = MathUtils.clamp(dt * 2.2, 0, 1);
    this.direction.lerp(this.targetDirection, t).normalize();
  }

  /**
   * محاسبه بردار سرعت جریان هوا (متر بر ثانیه) در لحظه و موقعیت داده‌شده
   * شامل امواج پیشرونده کارمن برای شکل‌گیری طبیعی موج‌های Sشکل از میله تا لبه آزاد پرچم
   */
  public getForce(time: number, position: Vec3, out?: Vec3): Vec3 {
    const result = out ?? new Vec3();
    if (this.baseStrength <= 0.001) {
      return result.set(0, 0, 0);
    }

    const dir = this.direction;
    const alongWind = position.x * dir.x + position.y * dir.y + position.z * dir.z;

    // تندبادهای طبیعی سینوسی چندهارمونیک
    const gust =
      Math.sin(time * this.frequency * Math.PI * 1.45) * this.amplitude * 0.34 +
      Math.sin(time * this.frequency * 2.7 + alongWind * 0.65) * this.amplitude * 0.2;

    const effectiveStrength = Math.max(0.25, this.baseStrength + gust);

    // سرعت جریان اصلی هوا (در شدت ۳ حدود ۸.۵ متر بر ثانیه، در شدت ۸ حدود ۱۸ متر بر ثانیه)
    const flowSpeed = 1.8 + effectiveStrength * 2.1;

    // بردار افقی عمود بر جهت باد برای القای گرداب‌های عرضی طبیعی
    this.tempPerp.set(-dir.z, 0, dir.x);
    if (this.tempPerp.lengthSquared() < 1e-4) {
      this.tempPerp.set(0, 0, 1);
    } else {
      this.tempPerp.normalize();
    }

    // موج پیشرونده دوفرکانسه در امتداد پرچم برای موج‌های واقعی و غیرتکراری
    const waveSpeed = 4.2 + effectiveStrength * 1.35;
    const primaryWave = Math.sin(alongWind * 2.35 - time * waveSpeed + position.y * 0.55);
    const secondaryWave = Math.sin(alongWind * 4.7 - time * waveSpeed * 1.65 - position.y * 1.15);

    // نویز سه‌بعدی پیوسته برای آشفتگی طبیعی هوا (Turbulence)
    const advect = time * (1.8 + effectiveStrength * 0.45);
    const nx = position.x * 0.85 - dir.x * advect;
    const ny = position.y * 0.85 + time * 0.45;
    const nz = position.z * 0.85 - dir.z * advect;

    const turbLong = this.valueNoise3D(nx, ny, nz) * 2.0 - 1.0;
    const turbCross = this.valueNoise3D(nx + 19.1, ny + 7.3, nz - 13.4) * 2.0 - 1.0;
    const turbVert = this.valueNoise3D(nx - 11.2, ny + 15.6, nz + 8.7) * 2.0 - 1.0;

    // هرچه از میله دورتر می‌شویم، دامنه گرداب‌های آزاد بزرگ‌تر می‌شود
    const radialDist = Math.hypot(position.x, position.z);
    const tipAmplify = 0.45 + MathUtils.clamp(radialDist / 3.0, 0, 1.1) * 0.85;

    const crossVel =
      (primaryWave * 0.62 + secondaryWave * 0.28 + turbCross * 0.55) *
      flowSpeed *
      0.46 *
      tipAmplify;

    const vertVel =
      (Math.sin(alongWind * 1.9 - time * waveSpeed * 0.85) * 0.22 + turbVert * 0.32) *
      flowSpeed *
      0.24 *
      tipAmplify;

    const longVel = flowSpeed * (1.0 + turbLong * 0.22 * this.turbulenceScale);

    result.set(
      dir.x * longVel + this.tempPerp.x * crossVel,
      dir.y * longVel + vertVel,
      dir.z * longVel + this.tempPerp.z * crossVel
    );

    return result;
  }

  /**
   * محاسبه نیروی آیرودینامیکی بر اساس سرعت نسبی هوا نسبت به سطح پارچه (فشار عمودی + کشش مماسی)
   */
  public getSurfaceForce(time: number, position: Vec3, normal: Vec3, out: Vec3): Vec3 {
    this.getForce(time, position, this.tempWind);
    const vn = this.tempWind.dot(normal);
    const normalPressure = vn * Math.abs(vn) * 0.085;
    const tangentDrag = 0.42;

    out.set(
      (this.tempWind.x - normal.x * vn) * tangentDrag + normal.x * normalPressure,
      (this.tempWind.y - normal.y * vn) * tangentDrag + normal.y * normalPressure,
      (this.tempWind.z - normal.z * vn) * tangentDrag + normal.z * normalPressure
    );
    return out;
  }

  /** نویز سه‌بعدی نرم و پیوسته برای آشفتگی هوا */
  private valueNoise3D(x: number, y: number, z: number): number {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const zi = Math.floor(z);

    const xf = x - xi;
    const yf = y - yi;
    const zf = z - zi;

    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const w = zf * zf * (3 - 2 * zf);

    const n000 = this.hash3(xi, yi, zi);
    const n100 = this.hash3(xi + 1, yi, zi);
    const n010 = this.hash3(xi, yi + 1, zi);
    const n110 = this.hash3(xi + 1, yi + 1, zi);
    const n001 = this.hash3(xi, yi, zi + 1);
    const n101 = this.hash3(xi + 1, yi, zi + 1);
    const n011 = this.hash3(xi, yi + 1, zi + 1);
    const n111 = this.hash3(xi + 1, yi + 1, zi + 1);

    const x00 = n000 + (n100 - n000) * u;
    const x10 = n010 + (n110 - n010) * u;
    const x01 = n001 + (n101 - n001) * u;
    const x11 = n011 + (n111 - n011) * u;

    const y0 = x00 + (x10 - x00) * v;
    const y1 = x01 + (x11 - x01) * v;

    return y0 + (y1 - y0) * w;
  }

  /** تابع درهم‌سازی قطعی و سریع */
  private hash3(x: number, y: number, z: number): number {
    const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123;
    return h - Math.floor(h);
  }
}
