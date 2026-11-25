import WORLD_CONFIG from '@/config/worldConfig';
import { Noise } from '@/math/Noise';
import { Vec3 } from '@/math/Vec3';
import type { BuildingConfig, BuildingType } from './types';

/**
 * بلوک شهری محصور بین چهار خیابان: تقسیم زمین به قطعات و جانمایی ۱ تا ۳ ساختمان ایرانی در هر بلوک
 */
export class CityBlock {
  public readonly gx: number;
  public readonly gz: number;
  public readonly centerX: number;
  public readonly centerZ: number;
  public readonly usableWidth: number;
  public readonly usableDepth: number;
  public readonly configs: BuildingConfig[] = [];

  public constructor(gx: number, gz: number, gridSize = WORLD_CONFIG.STREETS.GRID_SIZE) {
    this.gx = gx;
    this.gz = gz;
    this.centerX = (gx + 0.5) * gridSize;
    this.centerZ = (gz + 0.5) * gridSize;

    // کم کردن عرض خیابان و پیاده‌رو در حاشیه هر بلوک
    const marginX = (gx === 0 || gx === -1 ? WORLD_CONFIG.STREETS.MAIN_WIDTH : WORLD_CONFIG.STREETS.SECONDARY_WIDTH) * 0.5
      + WORLD_CONFIG.STREETS.SIDEWALK_WIDTH + 1.8;
    const marginZ = (gz === 0 || gz === -1 ? WORLD_CONFIG.STREETS.MAIN_WIDTH : WORLD_CONFIG.STREETS.SECONDARY_WIDTH) * 0.5
      + WORLD_CONFIG.STREETS.SIDEWALK_WIDTH + 1.8;

    this.usableWidth = Math.max(8, gridSize - marginX * 2);
    this.usableDepth = Math.max(8, gridSize - marginZ * 2);
  }

  /** تقسیم بلوک به ۱ تا ۳ قطعه و تولید پیکربندی ساختمان‌ها با رعایت حریم میدان مرکزی */
  public populate(nextBuildingId: () => number, baseSeed: number, maxRemaining: number): BuildingConfig[] {
    this.configs.length = 0;
    if (maxRemaining <= 0) {
      return this.configs;
    }

    const blockSeed = Math.floor(Noise.hash(this.gx * 19 + baseSeed, this.gz * 37 - baseSeed) * 1000000);
    const rng = Noise.random(blockSeed);
    const distFromCenter = Math.hypot(this.centerX, this.centerZ);

    // بلوک‌های همجوار میدان مرکزی دارای عقب‌نشینی بیشتر جهت دید باز به پرچم هستند
    const plazaExclusion = WORLD_CONFIG.STREETS.PLAZA_RADIUS + 4.5;
    const plotCount = Math.min(maxRemaining, rng() < 0.25 ? 1 : rng() < 0.72 ? 2 : 3);

    for (let i = 0; i < plotCount; i++) {
      const slotFrac = plotCount === 1 ? 0 : (i / (plotCount - 1) - 0.5) * 0.62;
      const splitHorizontal = (this.gx + this.gz) % 2 === 0;
      const offsetX = splitHorizontal ? slotFrac * this.usableWidth : (rng() - 0.5) * this.usableWidth * 0.14;
      const offsetZ = splitHorizontal ? (rng() - 0.5) * this.usableDepth * 0.14 : slotFrac * this.usableDepth;

      const maxW = splitHorizontal ? this.usableWidth / plotCount - 1.4 : this.usableWidth * 0.85;
      const maxD = splitHorizontal ? this.usableDepth * 0.85 : this.usableDepth / plotCount - 1.4;

      const width = Math.max(
        WORLD_CONFIG.BUILDINGS.MIN_WIDTH,
        Math.min(WORLD_CONFIG.BUILDINGS.MAX_WIDTH, maxW * (0.76 + rng() * 0.2))
      );
      const depth = Math.max(
        WORLD_CONFIG.BUILDINGS.MIN_DEPTH,
        Math.min(WORLD_CONFIG.BUILDINGS.MAX_DEPTH, maxD * (0.76 + rng() * 0.2))
      );

      const px = this.centerX + offsetX;
      const pz = this.centerZ + offsetZ;
      const cornerDist = Math.hypot(px, pz) - Math.hypot(width * 0.5, depth * 0.5);
      if (cornerDist < plazaExclusion) {
        continue;
      }

      const type = this.chooseBuildingType(distFromCenter, rng);
      const { floors, height } = this.chooseHeight(type, rng);
      const materialStyle = this.chooseMaterial(type, rng);
      const baseTint = this.chooseTint(materialStyle, rng);
      const rotationY = this.chooseFacingAngle(px, pz);

      this.configs.push({
        id: nextBuildingId(),
        position: new Vec3(px, 0, pz),
        width,
        depth,
        height,
        floors,
        rotationY,
        type,
        materialStyle,
        baseTint,
        hasDome: (type === 'old' && rng() < 0.28) || (type === 'commercial' && rng() < 0.08),
        hasCourtyardWall: type === 'old' && rng() < 0.55,
        hasTileEntry: rng() < 0.3,
        seed: blockSeed + i * 97 + 13,
      });
    }

    return this.configs;
  }

  private chooseBuildingType(distFromCenter: number, rng: () => number): BuildingType {
    const r = rng();
    // نزدیک مرکز شهر: ترکیبی از تجاری، مسکونی متوسط و برج‌ها
    if (distFromCenter < 75) {
      if (r < 0.34) return 'commercial';
      if (r < 0.68) return 'residential_medium';
      if (r < 0.84) return 'tower';
      return 'old';
    }
    if (distFromCenter < 150) {
      if (r < 0.3) return 'residential_small';
      if (r < 0.62) return 'residential_medium';
      if (r < 0.8) return 'commercial';
      if (r < 0.9) return 'old';
      return 'tower';
    }
    if (r < 0.48) return 'residential_small';
    if (r < 0.78) return 'residential_medium';
    if (r < 0.92) return 'old';
    return 'commercial';
  }

  private chooseHeight(type: BuildingType, rng: () => number): { floors: number; height: number } {
    switch (type) {
      case 'old': {
        const floors = 2;
        return { floors, height: Math.max(WORLD_CONFIG.BUILDINGS.MIN_HEIGHT, 8 + rng() * 1.6) };
      }
      case 'residential_small': {
        const floors = 3 + Math.floor(rng() * 2);
        return { floors, height: floors * (3.0 + rng() * 0.35) };
      }
      case 'residential_medium': {
        const floors = 5 + Math.floor(rng() * 2);
        return { floors, height: floors * (3.1 + rng() * 0.3) };
      }
      case 'commercial': {
        const floors = 4 + Math.floor(rng() * 2);
        return { floors, height: 4.0 + (floors - 1) * 3.25 };
      }
      case 'tower': {
        const floors = 10 + Math.floor(rng() * 3);
        const h = Math.min(WORLD_CONFIG.BUILDINGS.MAX_HEIGHT, floors * 3.15);
        return { floors, height: h };
      }
    }
  }

  private chooseMaterial(type: BuildingType, rng: () => number): 'brick' | 'plaster' | 'concrete' {
    if (type === 'old') return 'brick';
    if (type === 'tower') return rng() < 0.72 ? 'concrete' : 'plaster';
    if (type === 'commercial') return rng() < 0.45 ? 'concrete' : 'plaster';
    return rng() < 0.48 ? 'brick' : 'plaster';
  }

  private chooseTint(
    material: 'brick' | 'plaster' | 'concrete',
    rng: () => number
  ): readonly [number, number, number] {
    if (material === 'brick') {
      const warm = 0.88 + rng() * 0.16;
      return [warm, 0.78 + rng() * 0.12, 0.68 + rng() * 0.1];
    }
    if (material === 'plaster') {
      const cream = 0.86 + rng() * 0.14;
      return [cream, cream * 0.96, cream * 0.88];
    }
    const grey = 0.72 + rng() * 0.18;
    return [grey * 0.94, grey * 0.97, grey * 1.04];
  }

  /** جهت‌گیری نمای اصلی ساختمان رو به نزدیک‌ترین محور خیابان اصلی */
  private chooseFacingAngle(px: number, pz: number): number {
    if (Math.abs(pz) < Math.abs(px)) {
      return pz > 0 ? Math.PI : 0;
    }
    return px > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
  }
}
