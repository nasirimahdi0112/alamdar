import WEATHER_CONFIG from '@/config/weatherConfig';
import { MathUtils } from '@/math/MathUtils';
import { Noise } from '@/math/Noise';
import { Vec3 } from '@/math/Vec3';

/**
 * وزش ناگهانی باد در طوفان و کولاک
 */
export class WindGust {
  public startTime: number;
  public duration: number;
  public strength: number;
  public direction: Vec3;
  public active: boolean;

  public constructor(startTime: number, duration: number, strength: number, direction: Vec3) {
    this.startTime = startTime;
    this.duration = Math.max(0.2, duration);
    this.strength = strength;
    this.direction = direction.clone().normalize();
    this.active = true;
  }

  /** شدت لحظه‌ای وزش با منحنی حمله سریع و فروکش نرم */
  public evaluate(currentTime: number): number {
    if (!this.active) return 0;
    const elapsed = currentTime - this.startTime;
    if (elapsed < 0 || elapsed >= this.duration) {
      this.active = false;
      return 0;
    }
    const u = elapsed / this.duration;
    const envelope = Math.sin(u * Math.PI);
    return this.strength * envelope * envelope;
  }
}

/**
 * سیستم مدیریت باد پایه، توربولانس سه‌بعدی و وزش‌های ناگهانی (Gusts) با تأثیر مستقیم روی پرچم، ذرات و کاراکتر
 */
export class WindSystem {
  public baseDirection: Vec3 = new Vec3(1, 0, 0.3).normalize();
  public baseStrength = 1.0;
  public gusts: WindGust[] = [];
  public turbulence = 0.25;
  public currentTime = 0;

  private currentEffectiveStrength = 1.0;
  private readonly currentEffectiveDir: Vec3 = new Vec3(1, 0, 0.3).normalize();
  private readonly tempVec: Vec3 = new Vec3();
  private nextAutoGustTime = 5.0;

  public init(): void {
    this.baseDirection.set(1, 0, 0.3).normalize();
    this.baseStrength = WEATHER_CONFIG.TYPES.CLEAR.windStrength;
    this.turbulence = 0.2;
    this.gusts.length = 0;
    this.currentTime = 0;
    this.nextAutoGustTime = 5.0;
  }

  /** به‌روزرسانی وزش‌های فعال، توربولانس و تولید خودکار وزش‌های طوفانی */
  public update(dt: number): void {
    this.currentTime += dt;

    let gustX = 0;
    let gustY = 0;
    let gustZ = 0;
    let gustMag = 0;

    for (let i = this.gusts.length - 1; i >= 0; i--) {
      const g = this.gusts[i];
      const val = g.evaluate(this.currentTime);
      if (!g.active) {
        this.gusts.splice(i, 1);
      } else {
        gustX += g.direction.x * val;
        gustY += g.direction.y * val;
        gustZ += g.direction.z * val;
        gustMag += val;
      }
    }

    // تولید خودکار وزش در بادهای قوی (طوفان یا کولاک)
    if (this.baseStrength >= 4.5 && this.currentTime >= this.nextAutoGustTime) {
      const [minInt, maxInt] = WEATHER_CONFIG.STORM.WIND_GUST_INTERVAL;
      this.nextAutoGustTime = this.currentTime + minInt + Math.random() * (maxInt - minInt);
      const strength = MathUtils.lerp(2.2, WEATHER_CONFIG.STORM.WIND_GUST_STRENGTH * 0.45, Math.min(1, this.baseStrength / 8));
      this.addGust(strength, 1.8 + Math.random() * 2.2);
    }

    const turb = (Noise.perlin2D(this.currentTime * 0.45, 3.1) - 0.5) * 2 * this.turbulence;
    const totalX = this.baseDirection.x * this.baseStrength + gustX + turb;
    const totalY = this.baseDirection.y * this.baseStrength + gustY;
    const totalZ = this.baseDirection.z * this.baseStrength + gustZ - turb * 0.6;

    const mag = Math.hypot(totalX, totalY, totalZ);
    this.currentEffectiveStrength = MathUtils.clamp(mag, 0.2, 14.0);
    if (mag > 1e-4) {
      this.currentEffectiveDir.set(totalX / mag, totalY / mag, totalZ / mag);
    } else {
      this.currentEffectiveDir.copy(this.baseDirection);
    }
    this.turbulence = MathUtils.clamp(0.18 + (this.baseStrength + gustMag) * 0.08, 0.15, 1.4);
  }

  /** محاسبه بردار سه‌بعدی باد در هر نقطه فضا شامل وزش و توربولانس مکانی */
  public getWindVector(position: Vec3): Vec3 {
    const n1 = Noise.perlin2D(position.x * 0.04 + this.currentTime * 0.7, position.z * 0.04);
    const n2 = Noise.perlin2D(position.z * 0.04 - this.currentTime * 0.5, position.x * 0.04 + 7.1);
    const localScale = 0.85 + n1 * 0.35;
    const gustSwing = (n2 - 0.5) * this.turbulence * 1.4;

    return this.tempVec
      .set(
        this.currentEffectiveDir.x * this.currentEffectiveStrength * localScale + gustSwing,
        this.currentEffectiveDir.y * this.currentEffectiveStrength + (n1 - 0.5) * 0.4,
        this.currentEffectiveDir.z * this.currentEffectiveStrength * localScale - gustSwing * 0.7
      )
      .clone();
  }

  public getWindStrength(): number {
    return this.currentEffectiveStrength;
  }

  public getWindDirection(): Vec3 {
    return this.currentEffectiveDir;
  }

  /** اضافه کردن یک وزش ناگهانی باد با انحراف جزئی از جهت اصلی */
  public addGust(strength: number, duration: number): void {
    const angle = (Math.random() - 0.5) * 0.55;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const dir = new Vec3(
      this.baseDirection.x * c - this.baseDirection.z * s,
      (Math.random() - 0.5) * 0.12,
      this.baseDirection.x * s + this.baseDirection.z * c
    ).normalize();

    this.gusts.push(new WindGust(this.currentTime, duration, strength, dir));
  }

  public setBaseWind(direction: Vec3, strength: number): void {
    if (direction.lengthSquared() > 1e-5) {
      this.baseDirection.copy(direction).normalize();
    }
    this.baseStrength = MathUtils.clamp(strength, 0.1, 12.0);
  }

  /** ضریب تأثیر باد بر پرچم (۰ در نسیم تا ۱.۵ در طوفان شدید) */
  public getEffectOnFlag(): number {
    return MathUtils.clamp(this.currentEffectiveStrength / 7.5, 0.05, 1.5);
  }

  /** ضریب مقاومت باد در برابر حرکت کاراکتر */
  public getEffectOnCharacter(): number {
    return MathUtils.clamp(this.currentEffectiveStrength / 10.0, 0, 1.0);
  }

  public dispose(): void {
    this.gusts.length = 0;
  }
}
