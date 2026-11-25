import WEATHER_CONFIG from '@/config/weatherConfig';
import { MathUtils } from '@/math/MathUtils';
import type { Vec3 } from '@/math/Vec3';
import type { Camera } from '@/renderer/Camera';
import { RainDrops } from './RainDrops';
import { RainSplash } from './RainSplash';

/**
 * سیستم جامع باران: هماهنگ‌سازی استخر ۵۰,۰۰۰ قطره و حلقه‌های پاشش روی زمین
 */
export class RainSystem {
  public readonly drops: RainDrops;
  public readonly splashes: RainSplash;
  public intensity = 0;
  public angle = 0;
  public active = false;

  public constructor(maxDrops: number = WEATHER_CONFIG.RAIN.MAX_DROPS) {
    this.drops = new RainDrops(maxDrops);
    this.splashes = new RainSplash(420);
  }

  public init(): void {
    this.drops.init();
    this.drops.setGroundHitCallback((x: number, y: number, z: number) => {
      if (this.intensity > 0.05) {
        this.splashes.addSplashXYZ(x, y, z, MathUtils.clamp(0.45 + this.intensity * 0.55, 0.3, 1.0));
      }
    });
  }

  public setIntensity(intensity: number): void {
    this.intensity = MathUtils.clamp(intensity, 0, 1);
    this.active = this.intensity > 0.01;
    this.drops.setIntensity(this.intensity);
  }

  public setAngle(angleDegrees: number): void {
    this.angle = MathUtils.clamp(angleDegrees, 0, 45);
    this.drops.setAngle(this.angle);
  }

  public update(dt: number, wind: Vec3, cameraPosition?: Vec3): void {
    if (cameraPosition) {
      this.drops.setCenter(cameraPosition.x, cameraPosition.z);
    }
    if (this.active) {
      this.drops.update(dt, wind);
    }
    this.splashes.update(dt);
  }

  public packRenderData(camera: Camera): {
    rainInstances: Float32Array;
    rainCount: number;
    splashInstances: Float32Array;
    splashCount: number;
  } {
    const rain = this.drops.packVisibleInstances(camera, this.intensity);
    const splash = this.splashes.packInstances();
    return {
      rainInstances: rain.data,
      rainCount: rain.count,
      splashInstances: splash.data,
      splashCount: splash.count,
    };
  }

  public dispose(): void {
    this.drops.dispose();
    this.splashes.dispose();
    this.active = false;
  }
}
