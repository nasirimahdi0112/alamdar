import WEATHER_CONFIG from '@/config/weatherConfig';
import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import type { FogParameters } from './types';

/**
 * سیستم مه پویا با پشتیبانی از سه نوع مه سطحی، مه کامل و مه متحرک (ابری در سطح خیابان)
 */
export class FogSystem {
  public density = WEATHER_CONFIG.FOG.DENSITY_MIN;
  public height = 2.0;
  public readonly color: Vec3;
  public readonly movement: Vec3 = new Vec3();
  public active = false;
  public mode: 'ground' | 'full' | 'drifting' = 'ground';

  public constructor() {
    const [r, g, b] = WEATHER_CONFIG.FOG.COLOR;
    this.color = new Vec3(r, g, b);
  }

  public init(): void {
    this.density = WEATHER_CONFIG.FOG.DENSITY_MIN;
    this.height = WEATHER_CONFIG.FOG.HEIGHT_FALLOFF;
    this.movement.set(0, 0, 0);
    this.active = false;
    this.mode = 'ground';
  }

  /** حرکت تکه‌های مه با جریان باد و تنظیم نرم چگالی */
  public update(dt: number, wind: Vec3): void {
    const speed = WEATHER_CONFIG.FOG.MOVEMENT_SPEED;
    this.movement.x += (wind.x * 0.35 + speed) * dt;
    this.movement.y += Math.sin(this.movement.x * 0.2) * 0.04 * dt;
    this.movement.z += (wind.z * 0.35 + speed * 0.4) * dt;

    if (this.density >= 0.65) {
      this.mode = 'drifting';
    } else if (this.density >= 0.32) {
      this.mode = 'full';
    } else {
      this.mode = 'ground';
    }
    this.active = this.density > 0.14;
  }

  public setDensity(density: number): void {
    this.density = MathUtils.clamp(density, WEATHER_CONFIG.FOG.DENSITY_MIN, WEATHER_CONFIG.FOG.DENSITY_MAX);
    this.active = this.density > 0.14;
  }

  public setHeight(height: number): void {
    this.height = MathUtils.clamp(height, 1.0, 24.0);
  }

  public setColor(r: number, g: number, b: number): void {
    this.color.set(r, g, b);
  }

  public getFogParams(): FogParameters {
    return {
      density: this.density,
      height: this.height,
      heightFalloff: WEATHER_CONFIG.FOG.HEIGHT_FALLOFF,
      color: [this.color.x, this.color.y, this.color.z],
      movementOffset: [this.movement.x, this.movement.y, this.movement.z],
      mode: this.mode,
      active: this.active,
    };
  }

  public render(_renderPass?: GPURenderPassEncoder): void {
    // رندر لایه‌های مه حجمی توسط WebGPUWeatherPass / WebGL2WeatherPass انجام می‌شود
  }

  public dispose(): void {
    this.active = false;
    this.density = WEATHER_CONFIG.FOG.DENSITY_MIN;
  }
}
