import type { MeshData } from '@/config/types';
import WORLD_CONFIG from '@/config/worldConfig';
import { Vec3 } from '@/math/Vec3';
import { ProceduralTextures } from '@/renderer/ProceduralTextures';
import { BuildingMesh } from './BuildingMesh';
import { RoadMesh } from './RoadMesh';
import { Sidewalk } from './Sidewalk';
import type { Intersection, Street } from './types';

const IRANIAN_STREET_NAMES: readonly string[] = [
  'بلوار آزادی',
  'خیابان انقلاب',
  'خیابان ولیعصر',
  'بلوار کشاورز',
  'خیابان فردوسی',
  'خیابان حافظ',
  'خیابان سعدی',
  'خیابان خیام',
  'خیابان مولوی',
  'خیابان شریعتی',
];

/**
 * شبکه خیابان‌های شهری: خیابان اصلی شرقی-غربی، خیابان‌های فرعی عمود، میدان مرکزی و پیاده‌روها
 */
export class StreetNetwork {
  public readonly worldSize: number;
  public readonly gridSize: number;
  public readonly streets: Street[] = [];
  public readonly intersections: Intersection[] = [];
  public readonly asphaltTexture: HTMLCanvasElement;
  public readonly sidewalkTexture: HTMLCanvasElement;

  private roadMeshes: RoadMesh[] = [];
  private sidewalks: Sidewalk[] = [];

  public constructor(
    worldSize = WORLD_CONFIG.WORLD_SIZE,
    gridSize = WORLD_CONFIG.STREETS.GRID_SIZE
  ) {
    this.worldSize = worldSize;
    this.gridSize = gridSize;
    this.asphaltTexture = ProceduralTextures.createTexture('asphalt', 512).canvas;
    this.sidewalkTexture = ProceduralTextures.createTexture('sidewalk', 512).canvas;
  }

  /** تولید شبکه منظم خیابان‌ها بر اساس ابعاد جهان و گام تقاطع‌ها */
  public generateGrid(worldSize: number, gridSize: number): Street[] {
    this.streets.length = 0;
    this.intersections.length = 0;

    const half = worldSize * 0.5;
    const countHalf = Math.floor((half - gridSize * 0.5) / gridSize);
    let nextId = 1;

    // خطوط افقی (شرقی-غربی): Z = 0 خیابان اصلی ۱۲ متری، بقیه ۶ متری
    for (let gz = -countHalf; gz <= countHalf; gz++) {
      const z = gz * gridSize;
      const isMain = gz === 0;
      const width = isMain ? WORLD_CONFIG.STREETS.MAIN_WIDTH : WORLD_CONFIG.STREETS.SECONDARY_WIDTH;
      const name = IRANIAN_STREET_NAMES[Math.abs(gz) % IRANIAN_STREET_NAMES.length];

      this.streets.push({
        id: nextId++,
        start: new Vec3(-half, 0, z),
        end: new Vec3(half, 0, z),
        width,
        type: isMain ? 'main' : 'secondary',
        name,
      });
    }

    // خطوط عمودی (شمالی-جنوبی): X = 0 خیابان اصلی ۱۲ متری، بقیه ۶ متری
    for (let gx = -countHalf; gx <= countHalf; gx++) {
      const x = gx * gridSize;
      const isMain = gx === 0;
      const width = isMain ? WORLD_CONFIG.STREETS.MAIN_WIDTH : WORLD_CONFIG.STREETS.SECONDARY_WIDTH;
      const name = IRANIAN_STREET_NAMES[(Math.abs(gx) + 3) % IRANIAN_STREET_NAMES.length];

      this.streets.push({
        id: nextId++,
        start: new Vec3(x, 0, -half),
        end: new Vec3(x, 0, half),
        width,
        type: isMain ? 'main' : 'secondary',
        name,
      });
    }

    // ثبت تقاطع‌ها و میدان مرکزی
    for (let gx = -countHalf; gx <= countHalf; gx++) {
      for (let gz = -countHalf; gz <= countHalf; gz++) {
        const x = gx * gridSize;
        const z = gz * gridSize;
        const isPlaza = gx === 0 && gz === 0;
        const onMainAxis = (gx === 0 || gz === 0) && !isPlaza && Math.abs(gx) <= 2 && Math.abs(gz) <= 2;

        this.intersections.push({
          position: new Vec3(x, 0, z),
          hasTrafficLight: onMainAxis,
          isPlaza,
        });
      }
    }

    return this.streets;
  }

  /** فراخوانی استاندارد ساخت شبکه خیابان‌های مرکزی و فرعی */
  public generateStreets(): void {
    this.generateGrid(this.worldSize, this.gridSize);
  }

  /** تبدیل خیابان‌های شبکه به مش‌های سه‌بعدی آسفالت */
  public buildMesh(): RoadMesh[] {
    this.roadMeshes = this.streets.map((street, index) => {
      // ارتفاع بسیار اندک متفاوت برای خیابان اصلی جهت حذف کامل Z-Fighting در تقاطع‌ها
      const elevation = street.type === 'main' ? 0.032 : 0.02 + (index % 2) * 0.004;
      return new RoadMesh(street, elevation);
    });
    return this.roadMeshes;
  }

  /** تولید پیاده‌روها در دو طرف تمامی خیابان‌ها */
  public buildSidewalks(): Sidewalk[] {
    this.sidewalks = this.streets.map(
      (street) => new Sidewalk(street, WORLD_CONFIG.STREETS.SIDEWALK_WIDTH, 0.16)
    );
    return this.sidewalks;
  }

  /** ترکیب تمام قطعات آسفالت در یک مش واحد بهینه برای یک بار ارسال به GPU */
  public buildMergedRoadMesh(): MeshData {
    if (this.roadMeshes.length === 0) {
      this.buildMesh();
    }
    return BuildingMesh.mergeMeshes(this.roadMeshes.map((r) => r.mesh));
  }

  /** ترکیب تمام پیاده‌روها در یک مش واحد بهینه */
  public buildMergedSidewalkMesh(): MeshData {
    if (this.sidewalks.length === 0) {
      this.buildSidewalks();
    }
    return BuildingMesh.mergeMeshes(this.sidewalks.map((s) => s.mesh));
  }

  /** ساخت مش میدان مرکزی سنگفرش پیرامون پرچم ایران */
  public buildCentralPlazaMesh(): MeshData {
    return RoadMesh.createPlazaMesh(WORLD_CONFIG.STREETS.PLAZA_RADIUS, 0.065, 44);
  }

  /** بررسی اینکه آیا یک نقطه روی خیابان یا حریم میدان مرکزی قرار دارد یا خیر */
  public isOnStreetOrPlaza(x: number, z: number, extraMargin = 0): boolean {
    const plazaR = WORLD_CONFIG.STREETS.PLAZA_RADIUS + extraMargin;
    if (x * x + z * z < plazaR * plazaR) {
      return true;
    }

    const sidewalk = WORLD_CONFIG.STREETS.SIDEWALK_WIDTH;
    for (const street of this.streets) {
      const halfW = street.width * 0.5 + sidewalk + extraMargin;
      const isHorizontal = Math.abs(street.start.z - street.end.z) < 0.01;
      if (isHorizontal) {
        if (Math.abs(z - street.start.z) < halfW) {
          return true;
        }
      } else if (Math.abs(x - street.start.x) < halfW) {
        return true;
      }
    }
    return false;
  }

  /** یافتن نزدیک‌ترین خیابان به یک موقعیت مشخص در جهان */
  public getNearestStreet(position: Vec3): Street {
    let bestStreet = this.streets[0];
    let bestDistSq = Number.POSITIVE_INFINITY;

    for (const street of this.streets) {
      const isHorizontal = Math.abs(street.start.z - street.end.z) < 0.01;
      const d = isHorizontal ? position.z - street.start.z : position.x - street.start.x;
      const distSq = d * d;
      if (distSq < bestDistSq) {
        bestDistSq = distSq;
        bestStreet = street;
      }
    }
    return bestStreet;
  }
}
