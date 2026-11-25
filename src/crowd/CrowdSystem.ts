import CROWD_CONFIG from '@/config/crowdConfig';
import { Vec3 } from '@/math/Vec3';
import type { Camera } from '@/renderer/Camera';
import { CrowdAppearanceGenerator } from './appearances/CrowdAppearanceGenerator';
import { CrowdEntity } from './CrowdEntity';
import type { CrowdType } from './types';

/**
 * جدول درهم‌سازی فضایی (SpatialHash) با سلول‌های ۱۰×۱۰ متر برای جستجوی O(1) همسایگان در جمعیت‌های ۱۰,۰۰۰ نفری
 */
export class SpatialHash {
  public readonly cellSize: number;
  private readonly cells: Map<number, CrowdEntity[]> = new Map();
  private readonly queryResult: CrowdEntity[] = [];

  public constructor(cellSize = 10) {
    this.cellSize = cellSize;
  }

  private keyFromCell(cx: number, cz: number): number {
    // نگاشت بدون رشته به کلید عددی یکتا برای جلوگیری از GC در حلقه اصلی
    return ((cx + 512) << 11) | (cz + 512);
  }

  public insert(entity: CrowdEntity): void {
    const cx = Math.floor(entity.position.x / this.cellSize);
    const cz = Math.floor(entity.position.z / this.cellSize);
    entity.spatialCellX = cx;
    entity.spatialCellZ = cz;
    const key = this.keyFromCell(cx, cz);
    let bucket = this.cells.get(key);
    if (!bucket) {
      bucket = [];
      this.cells.set(key, bucket);
    }
    bucket.push(entity);
  }

  public remove(entity: CrowdEntity): void {
    const key = this.keyFromCell(entity.spatialCellX, entity.spatialCellZ);
    const bucket = this.cells.get(key);
    if (!bucket) return;
    const idx = bucket.indexOf(entity);
    if (idx !== -1) {
      const last = bucket.length - 1;
      if (idx !== last) {
        bucket[idx] = bucket[last];
      }
      bucket.pop();
    }
  }

  public update(entity: CrowdEntity): void {
    const cx = Math.floor(entity.position.x / this.cellSize);
    const cz = Math.floor(entity.position.z / this.cellSize);
    if (cx === entity.spatialCellX && cz === entity.spatialCellZ) {
      return;
    }
    this.remove(entity);
    entity.spatialCellX = cx;
    entity.spatialCellZ = cz;
    const key = this.keyFromCell(cx, cz);
    let bucket = this.cells.get(key);
    if (!bucket) {
      bucket = [];
      this.cells.set(key, bucket);
    }
    bucket.push(entity);
  }

  /**
   * جستجوی سریع افراد در شعاع مشخص؛ برای کاهش تخصیص حافظه می‌توان آرایه خروجی دلخواه پاس داد
   */
  public query(position: Vec3, radius: number, out?: CrowdEntity[]): CrowdEntity[] {
    const result = out ?? this.queryResult;
    result.length = 0;

    const minCx = Math.floor((position.x - radius) / this.cellSize);
    const maxCx = Math.floor((position.x + radius) / this.cellSize);
    const minCz = Math.floor((position.z - radius) / this.cellSize);
    const maxCz = Math.floor((position.z + radius) / this.cellSize);
    const rSq = radius * radius;

    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const bucket = this.cells.get(this.keyFromCell(cx, cz));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const e = bucket[i];
          if (!e.flags.active) continue;
          const dx = e.position.x - position.x;
          const dz = e.position.z - position.z;
          if (dx * dx + dz * dz <= rSq) {
            result.push(e);
          }
        }
      }
    }
    return result;
  }

  public clear(): void {
    for (const bucket of this.cells.values()) {
      bucket.length = 0;
    }
    this.cells.clear();
  }
}

/**
 * سیستم نگهداری و مدیریت کل افراد جمعیت با Object Pooling و Frustum Culling بدون تخصیص در حلقه اصلی
 */
export class CrowdSystem {
  public readonly entities: CrowdEntity[] = [];
  public readonly spatialHash: SpatialHash;
  public readonly entityPool: CrowdEntity[] = [];
  public readonly maxEntities: number;

  private readonly idLookup: Map<number, CrowdEntity> = new Map();
  private readonly frustumResult: CrowdEntity[] = [];
  private readonly tempCamForward: Vec3 = new Vec3();
  private nextEntityId = 1;

  public constructor(maxEntities: number = CROWD_CONFIG.GENERAL.MAX_CROWD_SIZE) {
    this.maxEntities = maxEntities;
    this.spatialHash = new SpatialHash(10);

    // پیش‌تخصیص اولیه استخر برای ۵۰۰ نفر و رشد تنبل تا سقف ۱۰,۰۰۰ نفر بدون فشار ناگهانی در شروع
    const warmCount = Math.min(500, maxEntities);
    for (let i = 0; i < warmCount; i++) {
      const type = CrowdAppearanceGenerator.pickWeightedType();
      this.entityPool.push(new CrowdEntity(0, type));
    }
  }

  /** ایجاد یا بازیافت یک فرد جدید از Object Pool و ثبت در SpatialHash */
  public spawn(type: CrowdType, position: Vec3): CrowdEntity | null {
    if (this.entities.length >= this.maxEntities) {
      return null;
    }

    let entity: CrowdEntity;
    if (this.entityPool.length > 0) {
      entity = this.entityPool.pop()!;
      entity.id = this.nextEntityId++;
      entity.type = type;
      entity.init(CrowdAppearanceGenerator.generate(type));
    } else {
      entity = new CrowdEntity(this.nextEntityId++, type);
      entity.init(CrowdAppearanceGenerator.generate(type));
    }

    entity.position.set(position.x, 0, position.z);
    this.entities.push(entity);
    this.idLookup.set(entity.id, entity);
    this.spatialHash.insert(entity);
    return entity;
  }

  /** حذف فرد و بازگرداندن فوری به Object Pool بدون Garbage Collection */
  public despawn(entity: CrowdEntity): void {
    if (!entity.flags.active) return;

    this.spatialHash.remove(entity);
    this.idLookup.delete(entity.id);

    const idx = this.entities.indexOf(entity);
    if (idx !== -1) {
      const last = this.entities.length - 1;
      if (idx !== last) {
        this.entities[idx] = this.entities[last];
      }
      this.entities.pop();
    }

    entity.reset();
    this.entityPool.push(entity);
  }

  public getEntity(id: number): CrowdEntity | null {
    return this.idLookup.get(id) ?? null;
  }

  public getEntitiesInRadius(position: Vec3, radius: number, out?: CrowdEntity[]): CrowdEntity[] {
    return this.spatialHash.query(position, radius, out);
  }

  /**
   * انتخاب افراد داخل مخروط دید دوربین (Frustum Culling) و درون حداکثر فاصله Impostor
   */
  public getEntitiesInFrustum(camera: Camera): CrowdEntity[] {
    this.frustumResult.length = 0;
    const camX = camera.position.x;
    const camZ = camera.position.z;
    camera.getFlatForward(this.tempCamForward);
    const fx = this.tempCamForward.x;
    const fz = this.tempCamForward.z;

    const maxDist = CROWD_CONFIG.RENDERING.IMPOSTOR_DISTANCE;
    const maxDistSq = maxDist * maxDist;
    // کسینوس زاویه مخروط دید افقی (با حاشیه امن برای عریض‌ترین نسبت تصویر)
    const minDot = Math.cos(((camera.fov * Math.max(1.2, camera.aspect)) * 0.55 * Math.PI) / 180);

    for (let i = 0; i < this.entities.length; i++) {
      const e = this.entities[i];
      if (!e.flags.active) continue;

      const dx = e.position.x - camX;
      const dz = e.position.z - camZ;
      const dSq = dx * dx + dz * dz;
      if (dSq > maxDistSq) continue;

      // افراد بسیار نزدیک (< ۸ متر) همیشه بدون برش زاویه‌ای رندر شوند تا سایه و گوشه تصویر کامل بماند
      if (dSq > 64) {
        const invD = 1 / Math.sqrt(dSq);
        const dot = (dx * fx + dz * fz) * invD;
        if (dot < minDot) continue;
      }

      e.cameraDistSq = dSq;
      this.frustumResult.push(e);
    }
    return this.frustumResult;
  }

  /** به‌روزرسانی حرکت و SpatialHash همه افراد فعال در هر گام */
  public update(dt: number, collisionCheck?: (pos: Vec3, radius: number) => boolean): void {
    const probe = new Vec3();
    for (let i = this.entities.length - 1; i >= 0; i--) {
      const e = this.entities[i];
      if (!e.flags.active) continue;

      const prevX = e.position.x;
      const prevZ = e.position.z;
      e.update(dt);

      // جلوگیری از ورود افراد جمعیت به داخل بدنه ساختمان‌ها
      if (collisionCheck) {
        probe.set(e.position.x, 1.0, e.position.z);
        if (collisionCheck(probe, 0.48)) {
          e.position.x = prevX;
          e.position.z = prevZ;
          e.velocity.x *= -0.4;
          e.velocity.z *= -0.4;
          e.rotation += Math.PI * 0.55;
        }
      }

      this.spatialHash.update(e);
    }
  }

  public clear(): void {
    for (let i = this.entities.length - 1; i >= 0; i--) {
      const e = this.entities[i];
      e.reset();
      this.entityPool.push(e);
    }
    this.entities.length = 0;
    this.idLookup.clear();
    this.spatialHash.clear();
  }
}
