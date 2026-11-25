import WEATHER_CONFIG from '@/config/weatherConfig';
import { MathUtils } from '@/math/MathUtils';
import type { Vec3 } from '@/math/Vec3';
import type { WeatherSurfaceTexture } from './types';

/**
 * شبیه‌سازی نقشه خیسی سطوح خیابان‌ها و میدان (۰ خشک تا ۱ کاملاً خیس) با تکسچر شیدر
 */
export class WetSurfaces {
  public readonly wetnessMap: Float32Array;
  public readonly resolution: number;
  public readonly worldSize: number;

  private readonly textureData: Uint8Array;
  private readonly textureCanvas: HTMLCanvasElement;
  private readonly textureCtx: CanvasRenderingContext2D | null;
  private readonly surfaceTex: WeatherSurfaceTexture;
  private globalWetness = 0;
  private syncTimer = 0;
  private dirty = false;

  public constructor(worldSize = 400, resolution = 64) {
    this.worldSize = worldSize;
    this.resolution = Math.max(16, resolution);
    this.wetnessMap = new Float32Array(this.resolution * this.resolution);
    this.textureData = new Uint8Array(this.resolution * this.resolution * 4);

    this.textureCanvas = document.createElement('canvas');
    this.textureCanvas.width = this.resolution;
    this.textureCanvas.height = this.resolution;
    this.textureCtx = this.textureCanvas.getContext('2d');

    this.surfaceTex = {
      width: this.resolution,
      height: this.resolution,
      data: this.textureData,
      canvas: this.textureCanvas,
      version: 0,
    };
  }

  public init(): void {
    this.reset();
  }

  /** افزایش خیسی سطوح در باران و خشک‌شدن تدریجی متناسب با دما در هوای صاف */
  public update(dt: number, rainIntensity: number, temperature: number): void {
    const wetRate = WEATHER_CONFIG.RAIN.WETNESS_RATE;
    const tempBoost = MathUtils.clamp(0.5 + temperature * 0.06, 0.25, 1.8);
    const dryRate = WEATHER_CONFIG.RAIN.DRYING_RATE * tempBoost;

    if (rainIntensity > 0.02) {
      this.globalWetness = Math.min(1, this.globalWetness + wetRate * rainIntensity * dt);
      for (let i = 0; i < this.wetnessMap.length; i++) {
        const variation = 0.85 + ((i * 37) % 100) * 0.003;
        this.wetnessMap[i] = Math.min(1, this.wetnessMap[i] + wetRate * rainIntensity * variation * dt);
      }
      this.dirty = true;
    } else if (this.globalWetness > 0.001) {
      this.globalWetness = Math.max(0, this.globalWetness - dryRate * dt);
      for (let i = 0; i < this.wetnessMap.length; i++) {
        this.wetnessMap[i] = Math.max(0, this.wetnessMap[i] - dryRate * dt);
      }
      this.dirty = true;
    }

    this.syncTimer += dt;
    if (this.dirty && this.syncTimer >= 0.45) {
      this.syncTexture();
      this.syncTimer = 0;
      this.dirty = false;
    }
  }

  public getWetness(position: Vec3): number {
    return this.wetnessMap[this.worldToIndex(position.x, position.z)];
  }

  public setWetness(position: Vec3, value: number): void {
    this.wetnessMap[this.worldToIndex(position.x, position.z)] = MathUtils.clamp(value, 0, 1);
    this.dirty = true;
  }

  public setUniformWetness(value: number): void {
    const clamped = MathUtils.clamp(value, 0, 1);
    this.wetnessMap.fill(clamped);
    this.globalWetness = clamped;
    this.syncTexture();
  }

  public getGlobalWetness(): number {
    return this.globalWetness;
  }

  public getWetnessTexture(): WeatherSurfaceTexture {
    if (this.dirty) {
      this.syncTexture();
      this.dirty = false;
    }
    return this.surfaceTex;
  }

  public reset(): void {
    this.wetnessMap.fill(0);
    this.globalWetness = 0;
    this.syncTexture();
    this.dirty = false;
  }

  public dispose(): void {
    this.wetnessMap.fill(0);
    this.globalWetness = 0;
  }

  private worldToIndex(wx: number, wz: number): number {
    const u = MathUtils.clamp(wx / this.worldSize + 0.5, 0, 0.9999);
    const v = MathUtils.clamp(wz / this.worldSize + 0.5, 0, 0.9999);
    const gx = Math.floor(u * this.resolution);
    const gz = Math.floor(v * this.resolution);
    return gz * this.resolution + gx;
  }

  private syncTexture(): void {
    for (let i = 0; i < this.wetnessMap.length; i++) {
      const val = Math.round(MathUtils.clamp(this.wetnessMap[i], 0, 1) * 255);
      const o = i * 4;
      this.textureData[o] = val;
      this.textureData[o + 1] = val;
      this.textureData[o + 2] = val;
      this.textureData[o + 3] = 255;
    }
    if (this.textureCtx) {
      const img = new ImageData(new Uint8ClampedArray(this.textureData), this.resolution, this.resolution);
      this.textureCtx.putImageData(img, 0, 0);
    }
    this.surfaceTex.version += 1;
  }
}
