import type { MeshData } from '@/config/types';
import { Vec3 } from '@/math/Vec3';
import { BuildingMesh } from './BuildingMesh';
import type { FurnitureType } from './types';

/**
 * مولد مبلمان و جزئیات شهری ایران: نیمکت، سطل زباله، درخت چنار/کاج، چراغ راهنمایی، تابلو خیابان، جعبه برق و شیر آتش‌نشانی
 * تمامی مش‌ها کش می‌شوند تا با Instanced Rendering و بالاترین کارایی رندر شوند
 */
export class StreetFurniture {
  private static readonly meshCache: Map<FurnitureType, MeshData> = new Map();

  /** دریافت مش پایه (در فضای محلی) برای استفاده در Instanced Rendering */
  public static getSharedMesh(type: FurnitureType): MeshData {
    const existing = StreetFurniture.meshCache.get(type);
    if (existing) {
      return existing;
    }

    let mesh: MeshData;
    switch (type) {
      case 'bench':
        mesh = StreetFurniture.createBenchMesh();
        break;
      case 'trash_can':
        mesh = StreetFurniture.createTrashCanMesh();
        break;
      case 'tree':
        mesh = StreetFurniture.createTreeMesh();
        break;
      case 'traffic_light':
        mesh = StreetFurniture.createTrafficLightMesh();
        break;
      case 'street_sign':
        mesh = StreetFurniture.createStreetSignMesh();
        break;
      case 'electric_box':
        mesh = StreetFurniture.createElectricBoxMesh();
        break;
      case 'fire_hydrant':
        mesh = StreetFurniture.createFireHydrantMesh();
        break;
    }

    StreetFurniture.meshCache.set(type, mesh);
    return mesh;
  }

  /** تولید مش یک شیء شهری منتقل‌شده به موقعیت مشخص در صحنه */
  public generate(position: Vec3, type: FurnitureType, rotationY = 0): MeshData {
    const base = StreetFurniture.getSharedMesh(type);
    return BuildingMesh.transformMesh(base, position.x, position.y, position.z, rotationY);
  }

  /** ۱. نیمکت چوبی-فلزی ۲×۰.۵×۰.۸ متر */
  private static createBenchMesh(): MeshData {
    const b = new BuildingMesh();
    // پایه‌های فلزی
    b.addBox(-0.82, 0.22, 0, 0.08, 0.44, 0.48, 1.0, 0);
    b.addBox(0.82, 0.22, 0, 0.08, 0.44, 0.48, 1.0, 0);
    // تخته‌های نشیمن چوبی
    b.addBox(0, 0.46, 0.04, 2.0, 0.06, 0.44, 0.8, 0);
    // پشتی چوبی
    b.addBox(0, 0.72, -0.2, 2.0, 0.34, 0.06, 0.8, 0);
    return b.build();
  }

  /** ۲. سطل زباله فلزی شهری در کنار پیاده‌رو و تقاطع */
  private static createTrashCanMesh(): MeshData {
    const b = new BuildingMesh();
    b.addCylinder(0, 0, 0, 0.24, 0.28, 0.82, 8, 0);
    b.addCylinder(0, 0.82, 0, 0.3, 0.26, 0.1, 8, 0);
    return b.build();
  }

  /** ۳. درخت شهری (چنار / کاج ایرانی) با تنه قهوه‌ای و تاج چندلایه سبز شبانه */
  private static createTreeMesh(): MeshData {
    const b = new BuildingMesh();
    // تنه درخت (weight = 0 برای بافت چوب)
    b.addCylinder(0, 0, 0, 0.22, 0.14, 2.6, 7, 0);
    // شاخه‌ها و تاج برگ چندلایه (weight = 1 برای تشخیص شاخ‌وبرگ و نوسان ملایم در باد)
    b.addDome(0, 3.0, 0, 1.65, 1.05, 5, 9, true, 1.0);
    b.addDome(0.7, 3.7, 0.45, 1.15, 0.95, 4, 8, true, 1.0);
    b.addDome(-0.65, 3.85, -0.4, 1.2, 0.95, 4, 8, true, 1.0);
    b.addDome(0, 4.45, 0, 1.05, 0.9, 4, 8, true, 1.0);
    return b.build();
  }

  /** ۴. چراغ راهنمایی تقاطع با پایه فلزی و محفظه سه‌نوره (قرمز، زرد، سبز) */
  private static createTrafficLightMesh(): MeshData {
    const b = new BuildingMesh();
    b.addCylinder(0, 0, 0, 0.1, 0.08, 4.5, 8, 0);
    b.addBox(0, 4.1, 0.14, 0.36, 1.12, 0.26, 1.0, 0);
    // لنزهای نورانی (weight=2 قرمز، 3 زرد، 4 سبز)
    b.addDome(0, 4.42, 0.28, 0.1, 1.0, 4, 8, true, 2.0);
    b.addDome(0, 4.1, 0.28, 0.1, 1.0, 4, 8, true, 3.0);
    b.addDome(0, 3.78, 0.28, 0.1, 1.0, 4, 8, true, 4.0);
    return b.build();
  }

  /** ۵. تابلوی نام خیابان با پایه فلزی و صفحه آبی استاندارد شهری */
  private static createStreetSignMesh(): MeshData {
    const b = new BuildingMesh();
    b.addCylinder(0, 0, 0, 0.045, 0.045, 2.9, 6, 0);
    b.addBox(0, 2.75, 0, 1.05, 0.36, 0.06, 1.0, 1.0);
    return b.build();
  }

  /** ۶. جعبه برق شهری فلزی در پیاده‌رو همراه با پایه و لوله کابل */
  private static createElectricBoxMesh(): MeshData {
    const b = new BuildingMesh();
    b.addBox(0, 0.15, 0, 0.85, 0.3, 0.55, 1.0, 0);
    b.addBox(0, 0.9, 0, 0.78, 1.25, 0.48, 1.0, 0);
    b.addCylinder(0.28, 1.5, 0, 0.03, 0.03, 0.5, 6, 0);
    return b.build();
  }

  /** ۷. شیر آتش‌نشانی قرمز رنگ در لبه پیاده‌رو */
  private static createFireHydrantMesh(): MeshData {
    const b = new BuildingMesh();
    b.addCylinder(0, 0, 0, 0.16, 0.13, 0.72, 8, 1.0);
    b.addDome(0, 0.72, 0, 0.14, 0.8, 4, 8, false, 1.0);
    b.addBox(0, 0.48, 0, 0.38, 0.12, 0.12, 1.0, 1.0);
    return b.build();
  }
}
