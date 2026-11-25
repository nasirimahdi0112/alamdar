import WORLD_CONFIG from '@/config/worldConfig';
import { MathUtils } from '@/math/MathUtils';
import type { Vec3 } from '@/math/Vec3';
import type { FogParameters } from './types';

/**
 * سیستم مه شبانه ترکیبی: مه خطی (۵۰ تا ۳۰۰ متر)، مه نمایی، مه ارتفاعی سطح خیابان و هاله حجمی چراغ‌ها
 */
export class FogSystem {
  private color: [number, number, number];
  private start: number;
  private end: number;
  private density: number;
  private hazeHeight: number;
  private heightFalloff: number;
  private volumetricIntensity: number;

  public constructor() {
    const [r, g, b] = WORLD_CONFIG.ATMOSPHERE.FOG_COLOR;
    this.color = [r, g, b];
    this.start = WORLD_CONFIG.ATMOSPHERE.FOG_START;
    this.end = WORLD_CONFIG.ATMOSPHERE.FOG_END;
    this.density = WORLD_CONFIG.ATMOSPHERE.FOG_DENSITY;
    this.hazeHeight = WORLD_CONFIG.ATMOSPHERE.HAZE_HEIGHT;
    this.heightFalloff = 0.22;
    this.volumetricIntensity = 0.35;
  }

  /** دریافت پارامترهای فعلی مه برای ارسال به Uniform Buffer شیدرها */
  public getFogParams(): FogParameters {
    return {
      color: [this.color[0], this.color[1], this.color[2]],
      start: this.start,
      end: this.end,
      density: this.density,
      hazeHeight: this.hazeHeight,
      heightFalloff: this.heightFalloff,
      volumetricIntensity: this.volumetricIntensity,
    };
  }

  /** تغییر رنگ مه بر اساس ساعت شبانه‌روز یا شرایط جوی */
  public updateFogColor(color: Vec3): void {
    this.color[0] = MathUtils.clamp(color.x, 0, 1);
    this.color[1] = MathUtils.clamp(color.y, 0, 1);
    this.color[2] = MathUtils.clamp(color.z, 0, 1);
  }

  /** تنظیم چگالی مه نمایی */
  public updateDensity(density: number): void {
    this.density = MathUtils.clamp(density, 0.001, 0.08);
  }

  /** تنظیم بازه مه خطی و ارتفاع غبار رطوبت سطح خیابان */
  public updateRangeAndHaze(start: number, end: number, hazeHeight: number): void {
    this.start = Math.max(5, start);
    this.end = Math.max(this.start + 10, end);
    this.hazeHeight = Math.max(0.2, hazeHeight);
  }
}
