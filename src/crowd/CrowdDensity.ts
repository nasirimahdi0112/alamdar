import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import type { CrowdEntity } from './CrowdEntity';
import type { CrowdSystem } from './CrowdSystem';
import type { DensityMap } from './types';

/**
 * سیستم محاسبه و تحلیل تراکم جمعیت و تولید نقشه حرارتی (Heatmap) برای هدایت جریان و نمایش روی مینی‌مپ
 */
export class CrowdDensity {
  private readonly crowdSystem: CrowdSystem;
  private readonly gridSize = 32;
  private readonly worldHalfExtent = 160;
  private readonly cellSize: number;
  private readonly cells: Float32Array;
  private maxDensity = 1;
  private updateTimer = 0;

  public constructor(crowdSystem: CrowdSystem) {
    this.crowdSystem = crowdSystem;
    this.cellSize = (this.worldHalfExtent * 2) / this.gridSize;
    this.cells = new Float32Array(this.gridSize * this.gridSize);
  }

  /** به‌روزرسانی دوره‌ای نقشه تراکم (۴ بار در ثانیه) */
  public update(dt: number): void {
    this.updateTimer += dt;
    if (this.updateTimer < 0.25) return;
    this.updateTimer = 0;
    this.rebuildGrid();
  }

  /** محاسبه تعداد افراد حاضر در شعاع مشخص حول یک نقطه */
  public calculateDensity(position: Vec3, radius: number): number {
    const area = Math.PI * radius * radius;
    const count = this.crowdSystem.getEntitiesInRadius(position, radius).length;
    return area > 0 ? count / area : 0;
  }

  /** دریافت نقشه حرارتی تراکم فعلی برای مینی‌مپ و دیباگ F1 */
  public getDensityMap(): DensityMap {
    return {
      gridSize: this.gridSize,
      cellSize: this.cellSize,
      worldHalfExtent: this.worldHalfExtent,
      cells: this.cells,
      maxDensity: this.maxDensity,
    };
  }

  /** شناسایی مناطق پرتراکم شهر (مثلاً کانون تجمع) */
  public getHighDensityAreas(): Vec3[] {
    const areas: Vec3[] = [];
    const threshold = Math.max(4, this.maxDensity * 0.55);
    for (let gz = 0; gz < this.gridSize; gz++) {
      for (let gx = 0; gx < this.gridSize; gx++) {
        if (this.cells[gz * this.gridSize + gx] >= threshold) {
          areas.push(this.cellToWorld(gx, gz));
        }
      }
    }
    return areas;
  }

  /** شناسایی مناطق خلوت مناسب برای ورود افراد جدید */
  public getLowDensityAreas(): Vec3[] {
    const areas: Vec3[] = [];
    for (let gz = 2; gz < this.gridSize - 2; gz += 2) {
      for (let gx = 2; gx < this.gridSize - 2; gx += 2) {
        const count = this.cells[gz * this.gridSize + gx];
        if (count <= 1) {
          const w = this.cellToWorld(gx, gz);
          const dist = Math.hypot(w.x, w.z);
          if (dist > 60 && dist < 145) {
            areas.push(w);
          }
        }
      }
    }
    return areas;
  }

  /** پیشنهاد نقطه spawn در مناطق کم‌تراکم پیرامونی */
  public suggestSpawnPoint(): Vec3 | null {
    const low = this.getLowDensityAreas();
    if (low.length === 0) return null;
    return low[Math.floor(Math.random() * low.length)];
  }

  /** تصمیم‌گیری برای حذف افراد در سلول‌های بیش از حد شلوغ و دور از میدان */
  public shouldDespawn(entity: CrowdEntity): boolean {
    const gx = MathUtils.clamp(
      Math.floor((entity.position.x + this.worldHalfExtent) / this.cellSize),
      0,
      this.gridSize - 1
    );
    const gz = MathUtils.clamp(
      Math.floor((entity.position.z + this.worldHalfExtent) / this.cellSize),
      0,
      this.gridSize - 1
    );
    const localCount = this.cells[gz * this.gridSize + gx];
    const distCenter = Math.hypot(entity.position.x, entity.position.z);
    return localCount > 45 && distCenter > 45 && entity.flags.timeInWorld > 60;
  }

  private rebuildGrid(): void {
    this.cells.fill(0);
    let maxVal = 1;
    const entities = this.crowdSystem.entities;
    const n = this.gridSize;

    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (!e.flags.active) continue;
      const gx = Math.floor((e.position.x + this.worldHalfExtent) / this.cellSize);
      const gz = Math.floor((e.position.z + this.worldHalfExtent) / this.cellSize);
      if (gx < 0 || gx >= n || gz < 0 || gz >= n) continue;
      const idx = gz * n + gx;
      const next = this.cells[idx] + 1;
      this.cells[idx] = next;
      if (next > maxVal) maxVal = next;
    }
    this.maxDensity = maxVal;
  }

  private cellToWorld(gx: number, gz: number): Vec3 {
    return new Vec3(
      -this.worldHalfExtent + (gx + 0.5) * this.cellSize,
      0,
      -this.worldHalfExtent + (gz + 0.5) * this.cellSize
    );
  }
}
