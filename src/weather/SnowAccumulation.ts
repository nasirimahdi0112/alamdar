import WEATHER_CONFIG from '@/config/weatherConfig';
import { MathUtils } from '@/math/MathUtils';
import type { Vec3 } from '@/math/Vec3';
import type { WeatherSurfaceTexture } from './types';

/**
 * شبیه‌سازی انباشت برف روی سطح شهر با نقشه ارتفاع (HeightMap)، رد پای کاراکتر و ذوب تدریجی
 */
export class SnowAccumulation {
  public readonly heightMap: Float32Array;
  public readonly resolution: number;
  public readonly worldSize: number;
  public readonly maxHeight: number;

  private readonly textureData: Uint8Array;
  private readonly textureCanvas: HTMLCanvasElement;
  private readonly textureCtx: CanvasRenderingContext2D | null;
  private readonly surfaceTex: WeatherSurfaceTexture;
  private averageHeight = 0;
  private textureSyncTimer = 0;
  private dirty = false;

  public constructor(worldSize = 400, resolution = 64) {
    this.worldSize = worldSize;
    this.resolution = Math.max(16, resolution);
    this.maxHeight = WEATHER_CONFIG.SNOW.MAX_ACCUMULATION;
    this.heightMap = new Float32Array(this.resolution * this.resolution);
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

  /** به‌روزرسانی انباشت برف در بارش، جابجایی جزئی با باد و ذوب شدن در دمای مثبت */
  public update(dt: number, snowIntensity: number, wind: Vec3, temperature = -2): void {
    const rate = WEATHER_CONFIG.SNOW.ACCUMULATION_RATE * 14.0; // تسریع قابل مشاهده در مقیاس گیم‌پلی
    const len = this.heightMap.length;

    if (snowIntensity > 0.02) {
      const windBiasX = MathUtils.clamp(wind.x * 0.08, -0.3, 0.3);
      const windBiasZ = MathUtils.clamp(wind.z * 0.08, -0.3, 0.3);
      let sum = 0;

      for (let z = 0; z < this.resolution; z++) {
        const nz = z / this.resolution - 0.5;
        for (let x = 0; x < this.resolution; x++) {
          const nx = x / this.resolution - 0.5;
          const idx = z * this.resolution + x;
          const driftFactor = 1.0 + Math.sin(nx * 14 + nz * 9) * 0.15 + (nx * windBiasX + nz * windBiasZ);
          const next = Math.min(this.maxHeight, this.heightMap[idx] + rate * snowIntensity * Math.max(0.5, driftFactor) * dt);
          this.heightMap[idx] = next;
          sum += next;
        }
      }
      this.averageHeight = sum / len;
      this.dirty = true;
    } else if (temperature > 0.5 && this.averageHeight > 0) {
      this.melt(dt * (1 + temperature * 0.3));
    }

    this.textureSyncTimer += dt;
    if (this.dirty && this.textureSyncTimer >= 0.4) {
      this.syncTexture();
      this.textureSyncTimer = 0;
      this.dirty = false;
    }
  }

  /** ارتفاع برف انباشته‌شده در یک نقطه از جهان (متر) */
  public getHeight(position: Vec3): number {
    const idx = this.worldToIndex(position.x, position.z);
    return this.heightMap[idx];
  }

  /** افزودن یا کم کردن برف (برای ایجاد رد پای کاراکتر مقدار منفی ارسال می‌شود) */
  public addSnow(position: Vec3, amount: number): void {
    const idx = this.worldToIndex(position.x, position.z);
    this.heightMap[idx] = MathUtils.clamp(this.heightMap[idx] + amount, 0, this.maxHeight);
    this.dirty = true;
  }

  /** ایجاد فرورفتگی رد پای کاراکتر در برف */
  public imprintFootstep(position: Vec3): void {
    if (this.averageHeight < 0.01) return;
    this.addSnow(position, -0.045);
  }

  /** ذوب تدریجی لایه برف */
  public melt(dt: number): void {
    const meltAmount = WEATHER_CONFIG.SNOW.MELT_RATE * 10.0 * dt;
    let sum = 0;
    for (let i = 0; i < this.heightMap.length; i++) {
      const next = Math.max(0, this.heightMap[i] - meltAmount);
      this.heightMap[i] = next;
      sum += next;
    }
    this.averageHeight = sum / this.heightMap.length;
    this.dirty = true;
  }

  /** میانگین پوشش نرمال برف در سطح شهر (۰ تا ۱) */
  public getAverageCoverage(): number {
    return MathUtils.clamp(this.averageHeight / Math.max(0.01, this.maxHeight), 0, 1);
  }

  public getAverageDepth(): number {
    return this.averageHeight;
  }

  public setUniformDepth(depthMeters: number): void {
    const clamped = MathUtils.clamp(depthMeters, 0, this.maxHeight);
    this.heightMap.fill(clamped);
    this.averageHeight = clamped;
    this.syncTexture();
  }

  public getSnowTexture(): WeatherSurfaceTexture {
    if (this.dirty) {
      this.syncTexture();
      this.dirty = false;
    }
    return this.surfaceTex;
  }

  public reset(): void {
    this.heightMap.fill(0);
    this.averageHeight = 0;
    this.syncTexture();
    this.dirty = false;
  }

  public dispose(): void {
    this.heightMap.fill(0);
    this.averageHeight = 0;
  }

  private worldToIndex(wx: number, wz: number): number {
    const u = MathUtils.clamp(wx / this.worldSize + 0.5, 0, 0.9999);
    const v = MathUtils.clamp(wz / this.worldSize + 0.5, 0, 0.9999);
    const gx = Math.floor(u * this.resolution);
    const gz = Math.floor(v * this.resolution);
    return gz * this.resolution + gx;
  }

  private syncTexture(): void {
    const invMax = 1 / Math.max(0.001, this.maxHeight);
    for (let i = 0; i < this.heightMap.length; i++) {
      const val = Math.round(MathUtils.clamp(this.heightMap[i] * invMax, 0, 1) * 255);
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
