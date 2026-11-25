import WEATHER_CONFIG from '@/config/weatherConfig';
import { MathUtils } from '@/math/MathUtils';
import type { Vec3 } from '@/math/Vec3';
import type { Camera } from '@/renderer/Camera';
import { SnowAccumulation } from './SnowAccumulation';
import { SnowFlakes } from './SnowFlakes';

/**
 * سیستم جامع برف: هماهنگ‌سازی ۳۰,۰۰۰ دانه برف شناور و نقشه انباشت برف روی زمین
 */
export class SnowSystem {
  public readonly flakes: SnowFlakes;
  public readonly accumulation: SnowAccumulation;
  public intensity = 0;
  public active = false;

  public constructor(maxFlakes: number = WEATHER_CONFIG.SNOW.MAX_FLAKES) {
    this.flakes = new SnowFlakes(maxFlakes);
    this.accumulation = new SnowAccumulation(400, 64);
  }

  public init(): void {
    this.flakes.init();
    this.accumulation.init();
  }

  public setIntensity(intensity: number): void {
    this.intensity = MathUtils.clamp(intensity, 0, 1);
    this.active = this.intensity > 0.01;
    this.flakes.setIntensity(this.intensity);
  }

  public update(dt: number, wind: Vec3, cameraPosition?: Vec3, temperature = -2): void {
    if (cameraPosition) {
      this.flakes.setCenter(cameraPosition.x, cameraPosition.z);
    }
    if (this.active) {
      this.flakes.update(dt, wind);
    }
    this.accumulation.update(dt, this.intensity, wind, temperature);
  }

  public packRenderData(camera: Camera): { snowInstances: Float32Array; snowCount: number } {
    const packed = this.flakes.packVisibleInstances(camera, this.intensity);
    return {
      snowInstances: packed.data,
      snowCount: packed.count,
    };
  }

  public dispose(): void {
    this.flakes.dispose();
    this.accumulation.dispose();
    this.active = false;
  }
}
