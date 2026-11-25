import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import type { WorldManager } from '@/world/WorldManager';
import type { CrowdPoint, Pathway } from './types';

/**
 * میدان برداری جریان (FlowField) برای هدایت سریع هزاران نفر بدون محاسبه A* فردی
 */
export class FlowField {
  public readonly gridSize: number;
  public readonly cellSize: number;
  public readonly worldHalfExtent: number;
  public readonly dirX: Float32Array;
  public readonly dirZ: Float32Array;
  public readonly costField: Float32Array;
  public readonly integrationField: Float32Array;

  public constructor(gridSize = 48, worldHalfExtent = 240) {
    this.gridSize = gridSize;
    this.worldHalfExtent = worldHalfExtent;
    this.cellSize = (worldHalfExtent * 2) / gridSize;
    const total = gridSize * gridSize;
    this.dirX = new Float32Array(total);
    this.dirZ = new Float32Array(total);
    this.costField = new Float32Array(total);
    this.integrationField = new Float32Array(total);
  }

  public worldToCell(x: number, z: number): { gx: number; gz: number } {
    const gx = MathUtils.clamp(
      Math.floor((x + this.worldHalfExtent) / this.cellSize),
      0,
      this.gridSize - 1
    );
    const gz = MathUtils.clamp(
      Math.floor((z + this.worldHalfExtent) / this.cellSize),
      0,
      this.gridSize - 1
    );
    return { gx, gz };
  }

  public sample(position: Vec3, out: Vec3): Vec3 {
    const { gx, gz } = this.worldToCell(position.x, position.z);
    const idx = gz * this.gridSize + gx;
    return out.set(this.dirX[idx], 0, this.dirZ[idx]);
  }
}

/**
 * سیستم جریان کلان جمعیت در شهر: نقاط ورود، نقاط تجمع، مسیرهای اصلی و الگوریتم انتشار موج Flow Field
 */
export class CrowdFlow {
  public readonly flowFields: Map<string, FlowField> = new Map();
  public readonly spawnPoints: Vec3[] = [];
  public readonly gatherPoints: Vec3[] = [];
  public readonly pathways: Pathway[] = [];

  private readonly spawnMeta: CrowdPoint[] = [];
  private readonly gatherMeta: CrowdPoint[] = [];
  private readonly worldManager: WorldManager | null;
  private readonly tempDir: Vec3 = new Vec3();
  private dirty = true;

  public constructor(worldManager: WorldManager | null) {
    this.worldManager = worldManager;
  }

  /** تعریف نقاط ورود در لبه‌های نقشه، نقاط تجمع در میدان‌ها و مسیرهای خیابان‌های اصلی */
  public init(): void {
    this.spawnPoints.length = 0;
    this.gatherPoints.length = 0;
    this.pathways.length = 0;
    this.spawnMeta.length = 0;
    this.gatherMeta.length = 0;

    if (this.worldManager) {
      const worldSpawns = this.worldManager.getCrowdSpawnPoints();
      for (const p of worldSpawns) {
        this.addSpawnPoint(p.position, p.rateOrCapacity, p.label);
      }
      const worldGathers = this.worldManager.getCrowdGatherPoints();
      for (const g of worldGathers) {
        this.addGatherPoint(g.position, g.rateOrCapacity, g.label);
      }
      const streets = this.worldManager.getMainPathways();
      for (const s of streets) {
        this.pathways.push(s);
      }
    }

    // نقاط پشتیبان در صورت خالی بودن داده‌های شهری
    if (this.spawnPoints.length === 0) {
      this.addSpawnPoint(new Vec3(0, 0, -185), 3, 'ورودی شمال');
      this.addSpawnPoint(new Vec3(0, 0, 185), 3, 'ورودی جنوب');
      this.addSpawnPoint(new Vec3(185, 0, 0), 3, 'ورودی شرق');
      this.addSpawnPoint(new Vec3(-185, 0, 0), 3, 'ورودی غرب');
    }
    if (this.gatherPoints.length === 0) {
      this.addGatherPoint(new Vec3(0, 0, 0), 3000, 'میدان مرکزی پرچم');
    }

    this.generateFlowField();
  }

  public addSpawnPoint(position: Vec3, rate: number, label = 'نقطه ورود'): void {
    const pt = position.clone();
    this.spawnPoints.push(pt);
    this.spawnMeta.push({ position: pt, rateOrCapacity: rate, label });
  }

  public addGatherPoint(position: Vec3, capacity: number, label = 'نقطه تجمع'): void {
    const pt = position.clone();
    this.gatherPoints.push(pt);
    this.gatherMeta.push({ position: pt, rateOrCapacity: capacity, label });
    this.dirty = true;
  }

  /**
   * محاسبه میدان برداری با انتشار موج (BFS Integration Field):
   * نقاط تجمع = جاذب (هزینه ۰)، موانع ساختمانی = دافع (هزینه بالا)
   */
  public generateFlowField(fieldName = 'default'): void {
    const field = this.flowFields.get(fieldName) ?? new FlowField(48, 240);
    const n = field.gridSize;
    const total = n * n;
    const probe = new Vec3();

    // ۱. ساخت نقشه هزینه (ساختمان‌ها هزینه بسیار بالا دارند تا جمعیت از خیابان عبور کند)
    for (let gz = 0; gz < n; gz++) {
      for (let gx = 0; gx < n; gx++) {
        const wx = -field.worldHalfExtent + (gx + 0.5) * field.cellSize;
        const wz = -field.worldHalfExtent + (gz + 0.5) * field.cellSize;
        probe.set(wx, 1.0, wz);
        const blocked = this.worldManager?.checkCollision(probe, field.cellSize * 0.38) ?? false;
        field.costField[gz * n + gx] = blocked ? 255 : 1;
        field.integrationField[gz * n + gx] = 1e6;
      }
    }

    // ۲. انتشار موج از نقاط تجمع (جاذب‌ها)
    const queue: number[] = [];
    for (const gp of this.gatherPoints) {
      const { gx, gz } = field.worldToCell(gp.x, gp.z);
      const idx = gz * n + gx;
      field.integrationField[idx] = 0;
      queue.push(idx);
    }

    let head = 0;
    const offsets = [1, -1, n, -n];
    while (head < queue.length && head < total * 4) {
      const cur = queue[head++];
      const curCost = field.integrationField[cur];
      const cx = cur % n;
      const cz = Math.floor(cur / n);

      for (let k = 0; k < 4; k++) {
        const nx = k === 0 ? cx + 1 : k === 1 ? cx - 1 : cx;
        const nz = k === 2 ? cz + 1 : k === 3 ? cz - 1 : cz;
        if (nx < 0 || nx >= n || nz < 0 || nz >= n) continue;
        const nIdx = cur + offsets[k];
        const cellCost = field.costField[nIdx];
        if (cellCost >= 250) continue;
        const nextCost = curCost + cellCost;
        if (nextCost < field.integrationField[nIdx]) {
          field.integrationField[nIdx] = nextCost;
          queue.push(nIdx);
        }
      }
    }

    // ۳. مشتق گرادیان میدان برای استخراج بردار حرکت نرم در هر سلول
    for (let gz = 0; gz < n; gz++) {
      for (let gx = 0; gx < n; gx++) {
        const idx = gz * n + gx;
        const left = gx > 0 ? field.integrationField[idx - 1] : field.integrationField[idx];
        const right = gx < n - 1 ? field.integrationField[idx + 1] : field.integrationField[idx];
        const down = gz > 0 ? field.integrationField[idx - n] : field.integrationField[idx];
        const up = gz < n - 1 ? field.integrationField[idx + n] : field.integrationField[idx];

        let vx = left - right;
        let vz = down - up;
        const len = Math.hypot(vx, vz);
        if (len > 1e-4) {
          vx /= len;
          vz /= len;
        } else {
          // بازگشت نرم به سمت میدان مرکزی (0,0) در صورت برابر بودن همسایه‌ها
          const wx = -field.worldHalfExtent + (gx + 0.5) * field.cellSize;
          const wz = -field.worldHalfExtent + (gz + 0.5) * field.cellSize;
          const d = Math.hypot(wx, wz) || 1;
          vx = -wx / d;
          vz = -wz / d;
        }
        field.dirX[idx] = vx;
        field.dirZ[idx] = vz;
      }
    }

    this.flowFields.set(fieldName, field);
    this.dirty = false;
  }

  public update(_dt: number): void {
    if (this.dirty) {
      this.generateFlowField();
    }
  }

  /** دریافت بردار جهت جریان در یک نقطه از شهر */
  public getFlowDirection(position: Vec3, fieldName = 'default'): Vec3 {
    const field = this.flowFields.get(fieldName);
    if (!field) {
      const len = Math.hypot(position.x, position.z) || 1;
      return this.tempDir.set(-position.x / len, 0, -position.z / len);
    }
    return field.sample(position, this.tempDir);
  }
}
