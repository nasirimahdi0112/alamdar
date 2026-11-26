import WEATHER_CONFIG from '@/config/weatherConfig';
import { MathUtils } from '@/math/MathUtils';
import type { Vec3 } from '@/math/Vec3';
import type { Camera } from '@/renderer/Camera';

const DROP_RADIUS = 48.0;
const DROP_HEIGHT = 28.0;
const MAX_GPU_INSTANCES = 14000;

/**
 * مدیریت استخر ۵۰,۰۰۰ قطره باران با TypedArray، بازیافت صفر-GC و Frustum/Radius Culling در شعاع ۵۰ متری دوربین
 */
export class RainDrops {
  public readonly positions: Float32Array;
  public readonly velocities: Float32Array;
  public readonly sizes: Float32Array;
  public readonly lifetimes: Float32Array;
  public count = 0;
  public readonly maxCount: number;

  private activeLimit = 0;
  private renderCap = MAX_GPU_INSTANCES;
  private angleRad = 0;
  private centerX = 0;
  private centerZ = 0;
  private readonly gpuPacked: Float32Array;
  private packedCount = 0;
  private onGroundHit: ((x: number, y: number, z: number) => void) | null = null;

  public setRenderCap(cap: number): void {
    this.renderCap = Math.max(200, Math.min(MAX_GPU_INSTANCES, Math.round(cap)));
  }

  public constructor(maxDrops: number = WEATHER_CONFIG.RAIN.MAX_DROPS) {
    this.maxCount = Math.max(1000, Math.min(maxDrops, WEATHER_CONFIG.RAIN.MAX_DROPS));
    this.positions = new Float32Array(this.maxCount * 3);
    this.velocities = new Float32Array(this.maxCount * 3);
    this.sizes = new Float32Array(this.maxCount);
    this.lifetimes = new Float32Array(this.maxCount);
    this.gpuPacked = new Float32Array(MAX_GPU_INSTANCES * 8);
  }

  public setGroundHitCallback(cb: (x: number, y: number, z: number) => void): void {
    this.onGroundHit = cb;
  }

  /** تخصیص و بذرپاشی اولیه کل استخر قطرات باران */
  public init(): void {
    this.count = this.maxCount;
    for (let i = 0; i < this.maxCount; i++) {
      this.spawnDropAtIndex(i, true);
    }
  }

  public setCenter(x: number, z: number): void {
    this.centerX = x;
    this.centerZ = z;
  }

  public setIntensity(intensity: number): void {
    const clamped = MathUtils.clamp(intensity, 0, 1);
    this.activeLimit = Math.floor(this.maxCount * clamped);
  }

  public setAngle(angleDeg: number): void {
    this.angleRad = MathUtils.degToRad(MathUtils.clamp(angleDeg, 0, 45));
  }

  /** تولید یک قطره جدید در استخر */
  public spawnDrop(): void {
    const idx = Math.floor(Math.random() * this.maxCount);
    this.spawnDropAtIndex(idx, false);
  }

  private spawnDropAtIndex(index: number, randomY: boolean): void {
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.sqrt(Math.random()) * DROP_RADIUS;
    const o = index * 3;
    this.positions[o] = this.centerX + Math.cos(angle) * dist;
    this.positions[o + 1] = randomY ? Math.random() * DROP_HEIGHT : DROP_HEIGHT * (0.78 + Math.random() * 0.26);
    this.positions[o + 2] = this.centerZ + Math.sin(angle) * dist;

    const spd =
      WEATHER_CONFIG.RAIN.DROP_SPEED.min +
      Math.random() * (WEATHER_CONFIG.RAIN.DROP_SPEED.max - WEATHER_CONFIG.RAIN.DROP_SPEED.min);
    this.velocities[o] = 0;
    this.velocities[o + 1] = -spd;
    this.velocities[o + 2] = 0;

    this.sizes[index] =
      WEATHER_CONFIG.RAIN.DROP_SIZE.min +
      Math.random() * (WEATHER_CONFIG.RAIN.DROP_SIZE.max - WEATHER_CONFIG.RAIN.DROP_SIZE.min);
    this.lifetimes[index] = 1.0 + Math.random() * 2.5;
  }

  /** بازیافت قطره پس از برخورد به زمین یا خروج از شعاع ۵۰ متری دوربین */
  public recycleDrop(index: number): void {
    this.spawnDropAtIndex(index, false);
  }

  /** به‌روزرسانی فیزیک قطرات فعال (جاذبه، باد، مورب شدن طوفانی و پاشش روی زمین) */
  public update(dt: number, wind: Vec3): void {
    if (this.activeLimit <= 0) {
      this.packedCount = 0;
      return;
    }

    // برای حفظ ۶۰ فریم، فقط بخش فعال تا سقف رندر/شبیه‌سازی مؤثر در شعاع ۵۰ متر به‌روزرسانی می‌شود
    const simCount = Math.min(this.activeLimit, this.renderCap);
    const slantFactor = Math.tan(this.angleRad) * 9.5;
    const windX = wind.x * 0.72 + (wind.x >= 0 ? slantFactor * 0.35 : -slantFactor * 0.35);
    const windZ = wind.z * 0.72;
    const maxDistSq = (DROP_RADIUS + 4) * (DROP_RADIUS + 4);
    let splashBudget = 16;

    for (let i = 0; i < simCount; i++) {
      const o = i * 3;
      const vy = this.velocities[o + 1];
      this.velocities[o] = windX;
      this.velocities[o + 2] = windZ;

      const nx = this.positions[o] + windX * dt;
      const ny = this.positions[o + 1] + vy * dt;
      const nz = this.positions[o + 2] + windZ * dt;

      this.positions[o] = nx;
      this.positions[o + 1] = ny;
      this.positions[o + 2] = nz;
      this.lifetimes[i] -= dt;

      if (ny <= 0.04) {
        if (splashBudget > 0 && this.onGroundHit) {
          const dx = nx - this.centerX;
          const dz = nz - this.centerZ;
          if (dx * dx + dz * dz < 625) {
            this.onGroundHit(nx, 0.02, nz);
            splashBudget -= 1;
          }
        }
        this.recycleDrop(i);
      } else {
        const dx = nx - this.centerX;
        const dz = nz - this.centerZ;
        if (dx * dx + dz * dz > maxDistSq || this.lifetimes[i] <= 0) {
          this.recycleDrop(i);
        }
      }
    }
  }

  /** بسته‌بندی قطرات قابل مشاهده با Frustum Culling و شعاع ۵۰ متر برای GPU Instancing */
  public packVisibleInstances(camera: Camera, intensity: number): { data: Float32Array; count: number } {
    if (this.activeLimit <= 0 || intensity <= 0.01) {
      this.packedCount = 0;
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

      // حذف قطرات پشت دوربین (Frustum cone culling ساده و بسیار سریع)
      const dot = dx * fnx + dy * fny + dz * fnz;
      if (dot < -2.5) continue;

      // LOD: در فاصله‌های دورتر از ۲۵ متر بخشی از قطرات حذف می‌شوند تا عملکرد ۶۰ فریم بماند
      if (distSq > 625 && (i & 1) === 1) continue;

      const d = outCount * 8;
      this.gpuPacked[d] = px;
      this.gpuPacked[d + 1] = py;
      this.gpuPacked[d + 2] = pz;
      this.gpuPacked[d + 3] = this.sizes[i];
      this.gpuPacked[d + 4] = this.velocities[o];
      this.gpuPacked[d + 5] = this.velocities[o + 1];
      this.gpuPacked[d + 6] = this.velocities[o + 2];
      this.gpuPacked[d + 7] = MathUtils.clamp(0.4 + intensity * 0.6, 0.25, 1.0);
      outCount += 1;
    }

    this.packedCount = outCount;
    return { data: this.gpuPacked, count: outCount };
  }

  public getPositions(): Float32Array {
    return this.positions;
  }

  public getCount(): number {
    return this.activeLimit;
  }

  public getRenderedCount(): number {
    return this.packedCount;
  }

  public dispose(): void {
    this.activeLimit = 0;
    this.packedCount = 0;
    this.onGroundHit = null;
  }
}
