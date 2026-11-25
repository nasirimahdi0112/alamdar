import CROWD_CONFIG from '@/config/crowdConfig';
import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import type { WorldManager } from '@/world/WorldManager';
import { CrowdAppearanceGenerator } from './appearances/CrowdAppearanceGenerator';
import type { CrowdDensity } from './CrowdDensity';
import type { CrowdFlow } from './CrowdFlow';
import type { CrowdSystem } from './CrowdSystem';

/**
 * مدیر ورود تدریجی و خروج افراد جمعیت از لبه‌های نقشه به سمت میدان مرکزی با کنترل تراکم و سقف جمعیت
 */
export class CrowdSpawner {
  private readonly crowdSystem: CrowdSystem;
  private readonly flow: CrowdFlow;
  private readonly density: CrowdDensity;
  private readonly worldManager: WorldManager | null;

  private spawnAccumulator = 0;
  private spawnRate: number = CROWD_CONFIG.GENERAL.SPAWN_RATE;
  private targetCrowdSize = 350;
  private readonly tempPos: Vec3 = new Vec3();

  public constructor(
    crowdSystem: CrowdSystem,
    flow: CrowdFlow,
    density: CrowdDensity,
    worldManager: WorldManager | null
  ) {
    this.crowdSystem = crowdSystem;
    this.flow = flow;
    this.density = density;
    this.worldManager = worldManager;
  }

  /** استقرار ۵۰ نفر اولیه به‌صورت طبیعی در اطراف میدان مرکزی و خیابان‌های پیرامون */
  public spawnInitialCrowd(count: number = CROWD_CONFIG.GENERAL.INITIAL_CROWD_SIZE): void {
    for (let i = 0; i < count; i++) {
      const pos = this.findSafePlazaPosition(i);
      const type = CrowdAppearanceGenerator.pickWeightedType();
      const entity = this.crowdSystem.spawn(type, pos);
      if (entity) {
        // جهت نگاه اولیه به سمت میدان مرکزی و پرچم
        entity.rotation = Math.atan2(-pos.x, -pos.z) + (Math.random() - 0.5) * 0.8;
      }
    }
  }

  /** تنظیم نرخ ورود افراد (نفر در ثانیه) */
  public setSpawnRate(rate: number): void {
    this.spawnRate = MathUtils.clamp(rate, 0, 120);
  }

  public getSpawnRate(): number {
    return this.spawnRate;
  }

  /** تنظیم اندازه هدف جمعیت برای رشد تدریجی یا تغییر با کلید F3 */
  public setTargetCrowdSize(target: number): void {
    this.targetCrowdSize = MathUtils.clamp(Math.floor(target), 20, CROWD_CONFIG.GENERAL.MAX_CROWD_SIZE);
  }

  public getTargetCrowdSize(): number {
    return this.targetCrowdSize;
  }

  /** تولید فوری یک موج جمعیتی برای تست عملکرد (کلید F3) */
  public spawnBurst(count: number, center: Vec3): void {
    for (let i = 0; i < count; i++) {
      if (this.crowdSystem.entities.length >= CROWD_CONFIG.GENERAL.MAX_CROWD_SIZE) break;
      const angle = Math.random() * Math.PI * 2;
      const radius = 14 + Math.random() * 105;
      const px = MathUtils.clamp(center.x + Math.cos(angle) * radius, -220, 220);
      const pz = MathUtils.clamp(center.z + Math.sin(angle) * radius, -220, 220);
      this.tempPos.set(px, 1.0, pz);
      if (this.worldManager?.checkCollision(this.tempPos, 0.8)) continue;

      this.tempPos.set(px, 0, pz);
      const type = CrowdAppearanceGenerator.pickWeightedType();
      this.crowdSystem.spawn(type, this.tempPos);
    }
  }

  /** کاهش سریع بخشی از جمعیت برای کلید F3 */
  public despawnBurst(count: number): void {
    const entities = this.crowdSystem.entities;
    const toRemove = Math.min(count, Math.max(0, entities.length - 30));
    for (let i = 0; i < toRemove; i++) {
      const target = entities[entities.length - 1];
      if (target) {
        this.crowdSystem.despawn(target);
      }
    }
  }

  /** به‌روزرسانی چرخه ورود از لبه‌های نقشه و حذف افراد خارج‌شده یا دورتر از ۳۰۰ متر */
  public update(dt: number, referencePos: Vec3, morale: number): void {
    // ۱. حذف افرادی که بیش از حد دور شده‌اند یا از لبه نقشه خارج شدند
    const maxDistSq = CROWD_CONFIG.GENERAL.DESPAWN_DISTANCE * CROWD_CONFIG.GENERAL.DESPAWN_DISTANCE;
    const entities = this.crowdSystem.entities;
    let despawnedThisStep = 0;

    for (let i = entities.length - 1; i >= 0 && despawnedThisStep < 12; i--) {
      const e = entities[i];
      const dx = e.position.x - referencePos.x;
      const dz = e.position.z - referencePos.z;
      const distSq = dx * dx + dz * dz;

      if (e.flags.wantsDespawn || distSq > maxDistSq) {
        this.crowdSystem.despawn(e);
        despawnedThisStep++;
      } else if (entities.length > this.targetCrowdSize + 150 && this.density.shouldDespawn(e)) {
        this.crowdSystem.despawn(e);
        despawnedThisStep++;
      }
    }

    // ۲. ورود تدریجی افراد جدید از لبه‌های نقشه (متناسب با روحیه ملی و ظرفیت هدف)
    const effectiveTarget = Math.min(
      CROWD_CONFIG.GENERAL.MAX_CROWD_SIZE,
      Math.max(this.targetCrowdSize, Math.floor(80 + morale * 4.5))
    );
    if (entities.length >= effectiveTarget || this.spawnRate <= 0) {
      return;
    }

    const moraleFactor = 0.6 + (morale / 100) * 0.9;
    this.spawnAccumulator += dt * this.spawnRate * moraleFactor;
    const toSpawn = Math.min(Math.floor(this.spawnAccumulator), 15);
    if (toSpawn <= 0) return;
    this.spawnAccumulator -= toSpawn;

    for (let i = 0; i < toSpawn; i++) {
      if (entities.length >= effectiveTarget) break;
      const spawnPt = this.pickEntryPoint();
      if (!spawnPt) continue;
      const type = CrowdAppearanceGenerator.pickWeightedType();
      const spawned = this.crowdSystem.spawn(type, spawnPt);
      if (spawned) {
        // جهت حرکت اولیه به سمت مرکز میدان
        spawned.rotation = Math.atan2(-spawnPt.x, -spawnPt.z);
      }
    }
  }

  private pickEntryPoint(): Vec3 | null {
    const suggested = this.density.suggestSpawnPoint();
    if (suggested && Math.random() < 0.35) {
      return suggested;
    }

    const points = this.flow.spawnPoints;
    if (points.length === 0) {
      return new Vec3(0, 0, -90);
    }
    const base = points[Math.floor(Math.random() * points.length)];
    for (let attempt = 0; attempt < 6; attempt++) {
      const px = base.x + (Math.random() - 0.5) * 14;
      const pz = base.z + (Math.random() - 0.5) * 14;
      this.tempPos.set(px, 1.0, pz);
      if (!this.worldManager?.checkCollision(this.tempPos, 0.8)) {
        return new Vec3(px, 0, pz);
      }
    }
    return base.clone();
  }

  private findSafePlazaPosition(index: number): Vec3 {
    for (let attempt = 0; attempt < 18; attempt++) {
      const angle = (index * 2.399963 + attempt * 0.7) % (Math.PI * 2);
      const radius = 5.5 + (index % 12) * 2.1 + Math.random() * 14;
      const px = Math.cos(angle) * radius;
      const pz = Math.sin(angle) * radius;
      this.tempPos.set(px, 1.0, pz);
      if (!this.worldManager?.checkCollision(this.tempPos, 0.85)) {
        return new Vec3(px, 0, pz);
      }
    }
    return new Vec3(8 + (index % 6) * 1.8, 0, 8 + Math.floor(index / 6) * 1.8);
  }
}
