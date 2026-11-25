import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import type { CrowdEntity } from './CrowdEntity';

/**
 * شبکه فضایی تأثیرگذاری (InfluenceGrid): انتشار موجی تأثیر مثبت (پرچم/کاریزما/شعار) یا منفی (انفجار/باران)
 */
export class InfluenceGrid {
  public readonly gridSize: number;
  public readonly worldHalfExtent: number;
  public readonly cellSize: number;
  public readonly values: Float32Array;
  private readonly scratch: Float32Array;

  public constructor(gridSize = 32, worldHalfExtent = 160) {
    this.gridSize = gridSize;
    this.worldHalfExtent = worldHalfExtent;
    this.cellSize = (worldHalfExtent * 2) / gridSize;
    const len = gridSize * gridSize;
    this.values = new Float32Array(len);
    this.scratch = new Float32Array(len);
  }

  public addStamp(position: Vec3, strength: number, radius: number): void {
    const n = this.gridSize;
    const minGx = MathUtils.clamp(Math.floor((position.x - radius + this.worldHalfExtent) / this.cellSize), 0, n - 1);
    const maxGx = MathUtils.clamp(Math.floor((position.x + radius + this.worldHalfExtent) / this.cellSize), 0, n - 1);
    const minGz = MathUtils.clamp(Math.floor((position.z - radius + this.worldHalfExtent) / this.cellSize), 0, n - 1);
    const maxGz = MathUtils.clamp(Math.floor((position.z + radius + this.worldHalfExtent) / this.cellSize), 0, n - 1);

    for (let gz = minGz; gz <= maxGz; gz++) {
      for (let gx = minGx; gx <= maxGx; gx++) {
        const wx = -this.worldHalfExtent + (gx + 0.5) * this.cellSize;
        const wz = -this.worldHalfExtent + (gz + 0.5) * this.cellSize;
        const dist = Math.hypot(wx - position.x, wz - position.z);
        if (dist > radius) continue;
        const falloff = 1 - dist / Math.max(0.01, radius);
        const idx = gz * n + gx;
        this.values[idx] = MathUtils.clamp(this.values[idx] + strength * falloff, -1, 1);
      }
    }
  }

  public sample(position: Vec3): number {
    const n = this.gridSize;
    const gx = MathUtils.clamp(Math.floor((position.x + this.worldHalfExtent) / this.cellSize), 0, n - 1);
    const gz = MathUtils.clamp(Math.floor((position.z + this.worldHalfExtent) / this.cellSize), 0, n - 1);
    return this.values[gz * n + gx];
  }

  /** انتشار آرام مقادیر تأثیر به سلول‌های مجاور و میرایی تدریجی در طول زمان */
  public propagate(dt: number): void {
    const n = this.gridSize;
    const diffuse = Math.min(0.22, dt * 0.65);
    const decay = Math.exp(-0.42 * dt);

    for (let gz = 0; gz < n; gz++) {
      for (let gx = 0; gx < n; gx++) {
        const idx = gz * n + gx;
        const c = this.values[idx];
        const l = gx > 0 ? this.values[idx - 1] : c;
        const r = gx < n - 1 ? this.values[idx + 1] : c;
        const d = gz > 0 ? this.values[idx - n] : c;
        const u = gz < n - 1 ? this.values[idx + n] : c;
        const avg = (l + r + d + u) * 0.25;
        this.scratch[idx] = MathUtils.clamp((c + (avg - c) * diffuse) * decay, -1, 1);
      }
    }
    this.values.set(this.scratch);
  }
}

/**
 * مدیر سیستم تأثیر متقابل در جمعیت (بازیکن، پرچم، رهبران محلی، انفجارها و آب‌وهوا)
 */
export class CrowdInfluence {
  public readonly influenceGrid: InfluenceGrid;
  public readonly leaders: CrowdEntity[] = [];
  private propagateTimer = 0;

  public constructor() {
    this.influenceGrid = new InfluenceGrid(32, 160);
  }

  public addInfluence(position: Vec3, strength: number, radius: number): void {
    this.influenceGrid.addStamp(position, strength, radius);
  }

  public getInfluence(position: Vec3): number {
    return this.influenceGrid.sample(position);
  }

  public propagate(dt: number): void {
    this.influenceGrid.propagate(dt);
  }

  /** انتشار تأثیر رهبران محلی در جمعیت و به‌روزرسانی شبکه تأثیر */
  public update(dt: number): void {
    for (let i = 0; i < this.leaders.length; i++) {
      const leader = this.leaders[i];
      if (!leader.flags.active) continue;
      this.addInfluence(leader.position, 0.12 * dt, 10);
    }

    this.propagateTimer += dt;
    if (this.propagateTimer >= 0.15) {
      this.propagate(this.propagateTimer);
      this.propagateTimer = 0;
    }
  }
}
