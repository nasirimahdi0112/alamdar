import WORLD_CONFIG from '@/config/worldConfig';
import { Noise } from '@/math/Noise';
import { Vec3 } from '@/math/Vec3';
import { BuildingGenerator } from './BuildingGenerator';
import { CityBlock } from './CityBlock';
import { StreetFurniture } from './StreetFurniture';
import { StreetLamp } from './StreetLamp';
import { StreetNetwork } from './StreetNetwork';
import type { Building, CityData, Furniture, FurnitureType, Street } from './types';

/**
 * مولد جامع شهر پروسیجرال ایرانی: شبکه خیابان‌ها، میدان مرکزی، ساختمان‌ها، چراغ‌های خیابان و مبلمان شهری
 * با بذر قطعی (Seed) تا در هر اجرا ساختار شهر پایدار و قابل تکرار باشد
 */
export class CityGenerator {
  public readonly seed: number;
  public readonly streetNetwork: StreetNetwork;

  private readonly buildingGenerator: BuildingGenerator;
  private cityData: CityData | null = null;

  public constructor(seed = 12345) {
    this.seed = seed;
    this.streetNetwork = new StreetNetwork(WORLD_CONFIG.WORLD_SIZE, WORLD_CONFIG.STREETS.GRID_SIZE);
    this.buildingGenerator = new BuildingGenerator();
  }

  /** تولید کل شهر و بازگرداندن مجموعه ساختمان‌ها، خیابان‌ها، چراغ‌ها و مبلمان شهری */
  public generate(): CityData {
    const rng = Noise.random(this.seed);

    // ۱. تولید شبکه خیابان‌ها و میدان مرکزی
    this.streetNetwork.generateStreets();
    this.streetNetwork.buildMesh();
    this.streetNetwork.buildSidewalks();

    // ۲. پیمایش بلوک‌های شهری و تولید تا حداکثر ۵۰۰ ساختمان ایرانی
    const gridSize = WORLD_CONFIG.STREETS.GRID_SIZE;
    const halfBlocks = Math.floor((WORLD_CONFIG.WORLD_SIZE * 0.5) / gridSize);
    const blocks: CityBlock[] = [];
    const buildings: Building[] = [];
    let buildingId = 1;

    // اولویت تولید از بلوک‌های نزدیک مرکز شهر به بیرون تا مرکز شهر همیشه پرجزئیات باشد
    const blockCoords: Array<{ gx: number; gz: number; dist: number }> = [];
    for (let gx = -halfBlocks; gx < halfBlocks; gx++) {
      for (let gz = -halfBlocks; gz < halfBlocks; gz++) {
        const cx = (gx + 0.5) * gridSize;
        const cz = (gz + 0.5) * gridSize;
        blockCoords.push({ gx, gz, dist: Math.hypot(cx, cz) });
      }
    }
    blockCoords.sort((a, b) => a.dist - b.dist);

    for (const coord of blockCoords) {
      if (buildings.length >= WORLD_CONFIG.BUILDINGS.MAX_COUNT) {
        break;
      }
      const block = new CityBlock(coord.gx, coord.gz, gridSize);
      const remaining = WORLD_CONFIG.BUILDINGS.MAX_COUNT - buildings.length;
      const configs = block.populate(() => buildingId++, this.seed, remaining);
      blocks.push(block);

      for (const cfg of configs) {
        buildings.push(this.buildingGenerator.generate(cfg.type, cfg));
      }
    }

    // ۳. جانمایی حداکثر ۲۰۰ چراغ خیابان در پیاده‌روها و دور میدان مرکزی
    const lamps = this.generateStreetLamps();

    // ۴. جانمایی مبلمان شهری (درختان، نیمکت‌ها، سطل‌های زباله، چراغ راهنمایی، تابلو، جعبه برق، شیر آتش‌نشانی)
    const furniture = this.generateUrbanFurniture(rng);

    this.cityData = {
      buildings,
      streets: this.streetNetwork.streets,
      intersections: this.streetNetwork.intersections,
      lamps,
      furniture,
      blocks,
    };

    return this.cityData;
  }

  /** جانمایی چراغ‌های خیابان با فاصله منظم ۱۵ متری و حلقه نورپردازی اطراف میدان پرچم */
  private generateStreetLamps(): StreetLamp[] {
    const lamps: StreetLamp[] = [];
    const maxLamps = WORLD_CONFIG.LIGHTING.MAX_LAMPS;
    const spacing = WORLD_CONFIG.LIGHTING.LAMP_SPACING;
    const plazaR = WORLD_CONFIG.STREETS.PLAZA_RADIUS;
    let lampId = 1;

    // ۸ چراغ متقارن پیرامون میدان مرکزی رو به پرچم ایران
    const plazaLampCount = 8;
    for (let i = 0; i < plazaLampCount; i++) {
      const angle = (i / plazaLampCount) * Math.PI * 2 + Math.PI / 8;
      const r = plazaR - 1.1;
      const pos = new Vec3(Math.cos(angle) * r, 0.06, Math.sin(angle) * r);
      const towardCenter = Math.atan2(-pos.z, -pos.x);
      lamps.push(new StreetLamp(lampId++, pos, towardCenter, this.seed));
    }

    // چراغ‌های امتداد خیابان اصلی شرقی-غربی و شمالی-جنوبی
    const range = 165;
    const mainHalf = WORLD_CONFIG.STREETS.MAIN_WIDTH * 0.5 + 0.65;
    for (let d = plazaR + 7; d <= range && lamps.length < maxLamps; d += spacing) {
      for (const sign of [-1, 1] as const) {
        if (lamps.length + 4 > maxLamps) break;
        // خیابان شرقی-غربی (Z = ±mainHalf)
        lamps.push(new StreetLamp(lampId++, new Vec3(d * sign, 0.16, mainHalf), Math.PI * 0.5, this.seed));
        lamps.push(new StreetLamp(lampId++, new Vec3(d * sign, 0.16, -mainHalf), -Math.PI * 0.5, this.seed));
        // خیابان شمالی-جنوبی (X = ±mainHalf)
        lamps.push(new StreetLamp(lampId++, new Vec3(mainHalf, 0.16, d * sign), Math.PI, this.seed));
        lamps.push(new StreetLamp(lampId++, new Vec3(-mainHalf, 0.16, d * sign), 0, this.seed));
      }
    }

    // چراغ‌های خیابان‌های فرعی نزدیک مرکز شهر
    const secHalf = WORLD_CONFIG.STREETS.SECONDARY_WIDTH * 0.5 + 0.55;
    const grid = WORLD_CONFIG.STREETS.GRID_SIZE;
    for (const lane of [-grid, grid, -grid * 2, grid * 2]) {
      for (let posAlong = -120; posAlong <= 120 && lamps.length < maxLamps; posAlong += spacing * 2) {
        if (Math.abs(posAlong) < WORLD_CONFIG.STREETS.MAIN_WIDTH) continue;
        if (lamps.length < maxLamps) {
          lamps.push(new StreetLamp(lampId++, new Vec3(posAlong, 0.16, lane + secHalf), Math.PI * 0.5, this.seed));
        }
        if (lamps.length < maxLamps) {
          lamps.push(new StreetLamp(lampId++, new Vec3(lane + secHalf, 0.16, posAlong), Math.PI, this.seed));
        }
      }
    }

    return lamps;
  }

  /** جانمایی منظم مبلمان شهری در پیاده‌روها و تقاطع‌ها بدون مسدود کردن مسیر خیابان */
  private generateUrbanFurniture(rng: () => number): Furniture[] {
    const items: Furniture[] = [];
    let nextId = 1;
    const plazaR = WORLD_CONFIG.STREETS.PLAZA_RADIUS;
    const mainWalk = WORLD_CONFIG.STREETS.MAIN_WIDTH * 0.5 + 1.1;

    const pushItem = (type: FurnitureType, pos: Vec3, rotationY: number, scale = 1): void => {
      items.push({
        id: nextId++,
        type,
        position: pos,
        rotationY,
        scale,
        variant: Math.floor(rng() * 3),
        mesh: StreetFurniture.getSharedMesh(type),
      });
    };

    // ۵۰ درخت چنار و کاج در طول خیابان اصلی و اطراف میدان مرکزی
    for (let i = 0; i < WORLD_CONFIG.FURNITURE.TREE_COUNT; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const axisMainX = i < 34;
      const step = Math.floor(i / 2) % 17;
      const dist = plazaR + 5 + step * 9.5;
      const sign = i % 4 < 2 ? 1 : -1;
      const pos = axisMainX
        ? new Vec3(dist * sign, 0.16, side * (mainWalk + 0.35))
        : new Vec3(side * (mainWalk + 0.35), 0.16, dist * sign);
      const scale = 0.78 + rng() * 0.65;
      pushItem('tree', pos, rng() * Math.PI * 2, scale);
    }

    // ۲۰ نیمکت در میدان مرکزی و پیاده‌روهای عریض
    for (let i = 0; i < WORLD_CONFIG.FURNITURE.BENCH_COUNT; i++) {
      if (i < 8) {
        const ang = (i / 8) * Math.PI * 2;
        const r = plazaR - 3.0;
        pushItem('bench', new Vec3(Math.cos(ang) * r, 0.065, Math.sin(ang) * r), -ang + Math.PI * 0.5, 1);
      } else {
        const idx = i - 8;
        const d = plazaR + 10 + (idx % 6) * 20;
        const s = idx < 6 ? 1 : -1;
        pushItem('bench', new Vec3(d * s, 0.16, mainWalk + 0.35), s > 0 ? Math.PI : 0, 1);
      }
    }

    // ۳۰ سطل زباله در گوشه تقاطع‌ها و پیاده‌روها
    for (let i = 0; i < WORLD_CONFIG.FURNITURE.TRASH_CAN_COUNT; i++) {
      const inter = this.streetNetwork.intersections[i % this.streetNetwork.intersections.length];
      const offX = (i % 2 === 0 ? 1 : -1) * (inter.isPlaza ? plazaR - 2.2 : 5.2);
      const offZ = (i % 3 === 0 ? 1 : -1) * (inter.isPlaza ? 3.5 : 5.2);
      pushItem('trash_can', new Vec3(inter.position.x + offX, 0.16, inter.position.z + offZ), 0, 1);
    }

    // ۸ چراغ راهنمایی در تقاطع‌های اصلی پیرامون مرکز شهر
    let tlCount = 0;
    for (const inter of this.streetNetwork.intersections) {
      if (!inter.hasTrafficLight || tlCount >= WORLD_CONFIG.FURNITURE.TRAFFIC_LIGHT_COUNT) {
        continue;
      }
      pushItem('traffic_light', new Vec3(inter.position.x + 6.8, 0.16, inter.position.z + 6.8), Math.PI, 1);
      tlCount++;
    }

    // تابلوهای راهنمای خیابان، جعبه‌های برق و شیرهای آتش‌نشانی
    for (let i = 0; i < WORLD_CONFIG.FURNITURE.SIGN_COUNT; i++) {
      const inter = this.streetNetwork.intersections[(i * 2 + 1) % this.streetNetwork.intersections.length];
      if (inter.isPlaza) continue;
      pushItem('street_sign', new Vec3(inter.position.x - 5.5, 0.16, inter.position.z + 5.5), 0, 1);
    }
    for (let i = 0; i < WORLD_CONFIG.FURNITURE.ELECTRIC_BOX_COUNT; i++) {
      const d = plazaR + 14 + i * 14;
      const sign = i % 2 === 0 ? 1 : -1;
      pushItem('electric_box', new Vec3(d * sign, 0.16, -(mainWalk + 0.4)), 0, 1);
    }
    for (let i = 0; i < WORLD_CONFIG.FURNITURE.HYDRANT_COUNT; i++) {
      const d = plazaR + 9 + i * 16;
      const sign = i % 2 === 0 ? 1 : -1;
      pushItem('fire_hydrant', new Vec3(-(mainWalk - 0.1), 0.16, d * sign), 0, 1);
    }

    return items;
  }

  /** بررسی وجود ساختمان در یک مختصات جهانی (برای برخورد بازیکن و محاسبه پناهگاه باد) */
  public getBuildingAt(position: Vec3, padding = 0.6): Building | null {
    if (!this.cityData) {
      return null;
    }
    for (const b of this.cityData.buildings) {
      if (
        Math.abs(position.x - b.position.x) <= b.halfWidth + padding &&
        Math.abs(position.z - b.position.z) <= b.halfDepth + padding &&
        position.y <= b.height + 0.5
      ) {
        return b;
      }
    }
    return null;
  }

  /** یافتن نزدیک‌ترین خیابان به یک موقعیت مشخص */
  public getNearestStreet(position: Vec3): Street {
    return this.streetNetwork.getNearestStreet(position);
  }

  /** محاسبه ضریب محصورشدگی شهری (۰ در میدان باز، نزدیک ۱ در کوچه‌های پر از ساختمان بلند) برای صدای باد و اکو */
  public getUrbanEnclosureFactor(position: Vec3): number {
    if (!this.cityData) {
      return 0;
    }
    let shelter = 0;
    for (const b of this.cityData.buildings) {
      const dx = position.x - b.position.x;
      const dz = position.z - b.position.z;
      const dist = Math.hypot(dx, dz) - Math.max(b.halfWidth, b.halfDepth);
      if (dist < 28) {
        const proximity = Math.max(0, 1 - Math.max(0, dist) / 28);
        const heightWeight = Math.min(1.2, b.height / 20);
        shelter += proximity * heightWeight * 0.34;
      }
    }
    return Math.min(0.85, shelter);
  }
}
