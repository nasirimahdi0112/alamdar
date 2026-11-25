import WORLD_CONFIG from '@/config/worldConfig';
import { Vec3 } from '@/math/Vec3';
import type { LightSource, LightUniformData } from '@/world/types';

/**
 * سیستم نورپردازی شبانه با پشتیبانی از نور محیطی، نور جهت‌دار ماه، نورهای نقطه‌ای چراغ‌ها و نورافکن ویترین‌ها
 * در هر فریم حداکثر ۱۶ منبع نور نزدیک‌ترین به دوربین انتخاب و در بافر یکپارچه GPU بسته‌بندی می‌شوند
 */
export class LightingSystem {
  public readonly maxLights: number;
  public readonly ambientColor: Vec3;
  public readonly moonDirection: Vec3;
  public readonly moonColor: Vec3;
  public moonIntensity: number;

  private readonly lights: Map<number, LightSource> = new Map();
  private readonly sortedScratch: Array<{ light: LightSource; distSq: number }> = [];
  private readonly packedBuffer: Float32Array;
  private activeCount = 0;
  private nextId = 1;

  public constructor(maxLights: number = WORLD_CONFIG.LIGHTING.MAX_ACTIVE_LIGHTS) {
    this.maxLights = Math.max(1, Math.min(16, maxLights));
    const [ar, ag, ab] = WORLD_CONFIG.LIGHTING.AMBIENT_COLOR;
    const [mx, my, mz] = WORLD_CONFIG.LIGHTING.MOON_DIRECTION;

    this.ambientColor = new Vec3(ar, ag, ab);
    this.moonDirection = new Vec3(-mx, -my, -mz).normalize();
    this.moonColor = new Vec3(0.74, 0.84, 0.98);
    this.moonIntensity = WORLD_CONFIG.LIGHTING.MOON_INTENSITY;

    // هر منبع نور ۸ عدد float دارد: [pos.x, pos.y, pos.z, radius, color.r, color.g, color.b, intensity]
    this.packedBuffer = new Float32Array(this.maxLights * 8);
  }

  /** افزودن منبع نور جدید (چراغ خیابان یا نورافکن ویترین) و دریافت شناسه یکتا */
  public addLight(light: LightSource): number {
    const id = this.nextId++;
    const stored: LightSource = {
      ...light,
      id,
      position: light.position.clone(),
      direction: light.direction.clone(),
    };
    this.lights.set(id, stored);
    return id;
  }

  /** حذف منبع نور با شناسه مشخص */
  public removeLight(id: number): void {
    this.lights.delete(id);
  }

  /** به‌روزرسانی شدت لحظه‌ای یک منبع نور ثبت‌شده (مثلاً هنگام چشمک زدن چراغ خیابان) */
  public updateLightIntensity(id: number, intensity: number): void {
    const light = this.lights.get(id);
    if (light) {
      light.intensity = Math.max(0, intensity);
    }
  }

  /**
   * مرتب‌سازی منابع نور بر اساس فاصله تا دوربین و انتخاب ۱۶ منبع نور فعال نزدیک‌تر
   */
  public updateActiveLights(cameraPosition: Vec3): void {
    this.sortedScratch.length = 0;

    for (const light of this.lights.values()) {
      if (!light.active || light.intensity <= 0.001) {
        continue;
      }
      const dx = light.position.x - cameraPosition.x;
      const dy = light.position.y - cameraPosition.y;
      const dz = light.position.z - cameraPosition.z;
      const distSq = dx * dx + dy * dy + dz * dz;
      // حذف نورهای بسیار دورتر از ۱۴۰ متر برای سرعت بیشتر
      if (distSq > 140 * 140) {
        continue;
      }
      this.sortedScratch.push({ light, distSq });
    }

    this.sortedScratch.sort((a, b) => a.distSq - b.distSq);

    const count = Math.min(this.maxLights, this.sortedScratch.length);
    this.activeCount = count;
    this.packedBuffer.fill(0);

    for (let i = 0; i < count; i++) {
      const l = this.sortedScratch[i].light;
      const o = i * 8;
      this.packedBuffer[o] = l.position.x;
      this.packedBuffer[o + 1] = l.position.y;
      this.packedBuffer[o + 2] = l.position.z;
      this.packedBuffer[o + 3] = l.radius;
      this.packedBuffer[o + 4] = l.color[0];
      this.packedBuffer[o + 5] = l.color[1];
      this.packedBuffer[o + 6] = l.color[2];
      this.packedBuffer[o + 7] = l.intensity;
    }
  }

  /** دریافت بافر یکپارچه ۱۶ منبع نور فعال برای ارسال به شیدرها */
  public getLightData(): LightUniformData {
    return {
      count: this.activeCount,
      buffer: this.packedBuffer,
    };
  }

  /** تعداد کل منابع نور ثبت‌شده در شهر */
  public getTotalLightCount(): number {
    return this.lights.size;
  }

  /** پاک‌سازی کامل منابع نور هنگام آزادسازی جهان */
  public clear(): void {
    this.lights.clear();
    this.sortedScratch.length = 0;
    this.packedBuffer.fill(0);
    this.activeCount = 0;
  }
}
