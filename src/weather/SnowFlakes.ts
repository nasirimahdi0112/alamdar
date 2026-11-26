import WEATHER_CONFIG from '@/config/weatherConfig';
import { MathUtils } from '@/math/MathUtils';
import type { Vec3 } from '@/math/Vec3';
import type { Camera } from '@/renderer/Camera';

const FLAKE_RADIUS = 46.0;
const FLAKE_HEIGHT = 24.0;
const MAX_SNOW_GPU_INSTANCES = 10000;

/**
 * مدیریت استخر ۳۰,۰۰۰ دانه برف با حرکت آهسته، نوسان سینوسی پروانه‌ای، چرخش و Frustum Culling
 */
export class SnowFlakes {
  public readonly positions: Float32Array;
  public readonly velocities: Float32Array;
  public readonly sizes: Float32Array;
  public readonly rotations: Float32Array;
  public readonly swayPhases: Float32Array;
  public count = 0;
  public readonly maxCount: number;

  private activeLimit = 0;
  private renderCap = MAX_SNOW_GPU_INSTANCES;
  private centerX = 0;
  private centerZ = 0;
  private elapsed = 0;
  private readonly gpuPacked: Float32Array;

  public setRenderCap(cap: number): void {
    this.renderCap = Math.max(200, Math.min(MAX_SNOW_GPU_INSTANCES, Math.round(cap)));
  }

  public constructor(maxFlakes: number = WEATHER_CONFIG.SNOW.MAX_FLAKES) {
    this.maxCount = Math.max(1000, Math.min(maxFlakes, WEATHER_CONFIG.SNOW.MAX_FLAKES));
    this.positions = new Float32Array(this.maxCount * 3);
    this.velocities = new Float32Array(this.maxCount * 3);
    this.sizes = new Float32Array(this.maxCount);
    this.rotations = new Float32Array(this.maxCount);
    this.swayPhases = new Float32Array(this.maxCount);
    this.gpuPacked = new Float32Array(MAX_SNOW_GPU_INSTANCES * 8);
  }

  public init(): void {
    this.count = this.maxCount;
    for (let i = 0; i < this.maxCount; i++) {
      this.spawnFlakeAt(i, true);
    }
  }

  public setCenter(x: number, z: number): void {
    this.centerX = x;
    this.centerZ = z;
  }

  public setIntensity(intensity: number): void {
    this.activeLimit = Math.floor(this.maxCount * MathUtils.clamp(intensity, 0, 1));
  }

  public spawnFlake(): void {
    this.spawnFlakeAt(Math.floor(Math.random() * this.maxCount), false);
  }

  private spawnFlakeAt(index: number, randomY: boolean): void {
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.sqrt(Math.random()) * FLAKE_RADIUS;
    const o = index * 3;
    this.positions[o] = this.centerX + Math.cos(angle) * dist;
    this.positions[o + 1] = randomY ? Math.random() * FLAKE_HEIGHT : FLAKE_HEIGHT * (0.8 + Math.random() * 0.25);
    this.positions[o + 2] = this.centerZ + Math.sin(angle) * dist;

    const fallSpeed =
      WEATHER_CONFIG.SNOW.FLAKE_SPEED.min +
      Math.random() * (WEATHER_CONFIG.SNOW.FLAKE_SPEED.max - WEATHER_CONFIG.SNOW.FLAKE_SPEED.min);
    this.velocities[o] = 0;
    this.velocities[o + 1] = -fallSpeed;
    this.velocities[o + 2] = 0;

    this.sizes[index] =
      WEATHER_CONFIG.SNOW.FLAKE_SIZE.min +
      Math.random() * (WEATHER_CONFIG.SNOW.FLAKE_SIZE.max - WEATHER_CONFIG.SNOW.FLAKE_SIZE.min);
    this.rotations[index] = Math.random() * Math.PI * 2;
    this.swayPhases[index] = Math.random() * Math.PI * 2;
  }

  public recycleFlake(index: number): void {
    this.spawnFlakeAt(index, false);
  }

  /** به‌روزرسانی حرکت آهسته، نوسان سینوسی جانبی، چرخش بلورها و اثر باد */
  public update(dt: number, wind: Vec3): void {
    if (this.activeLimit <= 0) return;
    this.elapsed += dt;

    const simCount = Math.min(this.activeLimit, this.renderCap);
    const swayAmp = WEATHER_CONFIG.SNOW.SWAY_AMPLITUDE;
    const swayFreq = WEATHER_CONFIG.SNOW.SWAY_FREQUENCY;
    const maxDistSq = (FLAKE_RADIUS + 4) * (FLAKE_RADIUS + 4);
    const wx = wind.x * 0.45;
    const wz = wind.z * 0.45;

    for (let i = 0; i < simCount; i++) {
      const o = i * 3;
      const phase = this.swayPhases[i];
      const swayX = Math.sin(this.elapsed * swayFreq + phase) * swayAmp;
      const swayZ = Math.cos(this.elapsed * swayFreq * 0.85 + phase * 1.3) * swayAmp;

      const nx = this.positions[o] + (wx + swayX) * dt;
      const ny = this.positions[o + 1] + this.velocities[o + 1] * dt;
      const nz = this.positions[o + 2] + (wz + swayZ) * dt;

      this.positions[o] = nx;
      this.positions[o + 1] = ny;
      this.positions[o + 2] = nz;
      this.rotations[i] += (0.8 + (i % 5) * 0.25) * dt;

      const dx = nx - this.centerX;
      const dz = nz - this.centerZ;
      if (ny <= 0.03 || dx * dx + dz * dz > maxDistSq) {
        this.recycleFlake(i);
      }
    }
  }

  /** بسته‌بندی دانه‌های برف داخل میدان دید در شعاع ۵۰ متر برای GPU Instancing */
  public packVisibleInstances(camera: Camera, intensity: number): { data: Float32Array; count: number } {
    if (this.activeLimit <= 0 || intensity <= 0.01) {
      return { data: this.gpuPacked, count: 0 };
    }

    const cx = camera.position.x;
    const cy = camera.position.y;
    const cz = camera.position.z;
    const fx = camera.target.x - cx;
    const fy = camera.target.y - cy;
    const fz = camera.target.z - cz;
    const fLen = Math.hypot(fx, fy, fz) || 1;
    const fnx = fx / fLen;
    const fny = fy / fLen;
    const fnz = fz / fLen;

    const simCount = Math.min(this.activeLimit, this.renderCap);
    const maxDistSq = 50 * 50;
    const swayAmp = WEATHER_CONFIG.SNOW.SWAY_AMPLITUDE;
    let outCount = 0;

    for (let i = 0; i < simCount && outCount < this.renderCap; i++) {
      const o = i * 3;
      const px = this.positions[o];
      const py = this.positions[o + 1];
      const pz = this.positions[o + 2];

      const dx = px - cx;
      const dy = py - cy;
      const dz = pz - cz;
      const distSq = dx * dx + dy * dy + dz * dz;
      if (distSq > maxDistSq) continue;

      const dot = dx * fnx + dy * fny + dz * fnz;
      if (dot < -2.0) continue;

      const d = outCount * 8;
      this.gpuPacked[d] = px;
      this.gpuPacked[d + 1] = py;
      this.gpuPacked[d + 2] = pz;
      this.gpuPacked[d + 3] = this.sizes[i];
      this.gpuPacked[d + 4] = this.swayPhases[i];
      this.gpuPacked[d + 5] = this.rotations[i];
      this.gpuPacked[d + 6] = swayAmp;
      this.gpuPacked[d + 7] = MathUtils.clamp(0.55 + intensity * 0.45, 0.3, 1.0);
      outCount += 1;
    }

    return { data: this.gpuPacked, count: outCount };
  }

  public dispose(): void {
    this.activeLimit = 0;
  }
}
