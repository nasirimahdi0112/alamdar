import WEATHER_CONFIG from '@/config/weatherConfig';
import { Vec3 } from '@/math/Vec3';

/**
 * یک حلقه پاشش قطره باران روی سطوح افقی (Object Pooled)
 */
export class Splash {
  public readonly position: Vec3 = new Vec3();
  public age = 0;
  public maxAge: number = WEATHER_CONFIG.RAIN.SPLASH_DURATION;
  public radius: number = WEATHER_CONFIG.RAIN.SPLASH_RADIUS;
  public intensity = 1;
  public active = false;
}

/**
 * سیستم شبیه‌سازی پاشش قطرات باران روی زمین و آسفالت با Object Pooling صفر-GC
 */
export class RainSplash {
  public readonly splashes: Splash[] = [];
  public readonly maxSplashes: number;
  public activeCount = 0;

  private writeCursor = 0;
  private readonly gpuPacked: Float32Array;
  private readonly activeList: Splash[] = [];

  public constructor(maxSplashes = 420) {
    this.maxSplashes = Math.max(32, maxSplashes);
    this.gpuPacked = new Float32Array(this.maxSplashes * 8);
    for (let i = 0; i < this.maxSplashes; i++) {
      this.splashes.push(new Splash());
    }
  }

  /** به‌روزرسانی عمر تمام حلقه‌های پاشش فعال */
  public update(dt: number): void {
    let count = 0;
    for (let i = 0; i < this.maxSplashes; i++) {
      const s = this.splashes[i];
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.maxAge) {
        s.active = false;
      } else {
        count += 1;
      }
    }
    this.activeCount = count;
  }

  /** افزودن پاشش جدید در استخر با بازنویسی قدیمی‌ترین اسلات */
  public addSplash(position: Vec3, intensity = 1.0): void {
    const s = this.splashes[this.writeCursor];
    this.writeCursor = (this.writeCursor + 1) % this.maxSplashes;

    s.position.copy(position);
    s.position.y = Math.max(0.015, position.y);
    s.age = 0;
    s.maxAge = WEATHER_CONFIG.RAIN.SPLASH_DURATION * (0.8 + Math.random() * 0.45);
    s.radius = WEATHER_CONFIG.RAIN.SPLASH_RADIUS * (0.85 + Math.random() * 0.7);
    s.intensity = Math.max(0.2, Math.min(1.0, intensity));
    s.active = true;
  }

  /** افزودن سریع بدون تخصیص Vec3 جدید */
  public addSplashXYZ(x: number, y: number, z: number, intensity = 1.0): void {
    const s = this.splashes[this.writeCursor];
    this.writeCursor = (this.writeCursor + 1) % this.maxSplashes;

    s.position.set(x, Math.max(0.015, y), z);
    s.age = 0;
    s.maxAge = WEATHER_CONFIG.RAIN.SPLASH_DURATION * (0.8 + Math.random() * 0.45);
    s.radius = WEATHER_CONFIG.RAIN.SPLASH_RADIUS * (0.85 + Math.random() * 0.7);
    s.intensity = Math.max(0.2, Math.min(1.0, intensity));
    s.active = true;
  }

  public getActiveSplashes(): Splash[] {
    this.activeList.length = 0;
    for (let i = 0; i < this.maxSplashes; i++) {
      if (this.splashes[i].active) {
        this.activeList.push(this.splashes[i]);
      }
    }
    return this.activeList;
  }

  /** بسته‌بندی حلقه‌های پاشش برای GPU Instancing */
  public packInstances(): { data: Float32Array; count: number } {
    let out = 0;
    for (let i = 0; i < this.maxSplashes; i++) {
      const s = this.splashes[i];
      if (!s.active) continue;
      const o = out * 8;
      this.gpuPacked[o] = s.position.x;
      this.gpuPacked[o + 1] = s.position.y;
      this.gpuPacked[o + 2] = s.position.z;
      this.gpuPacked[o + 3] = s.radius;
      this.gpuPacked[o + 4] = s.age / Math.max(0.01, s.maxAge);
      this.gpuPacked[o + 5] = s.intensity;
      this.gpuPacked[o + 6] = 0;
      this.gpuPacked[o + 7] = 0;
      out += 1;
    }
    return { data: this.gpuPacked, count: out };
  }

  public render(_renderPass?: GPURenderPassEncoder): void {
    // رندر حلقه‌های پاشش توسط WebGPUWeatherPass / WebGL2WeatherPass انجام می‌شود
  }

  public dispose(): void {
    for (let i = 0; i < this.maxSplashes; i++) {
      this.splashes[i].active = false;
    }
    this.activeCount = 0;
  }
}
