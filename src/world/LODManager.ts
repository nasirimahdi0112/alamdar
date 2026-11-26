import WORLD_CONFIG from '@/config/worldConfig';
import type { Vec3 } from '@/math/Vec3';
import type { Building, LODLevel } from './types';

/**
 * مدیر سطح جزئیات (LOD) برای بهینه‌سازی رندر شهر با ۵ سطح:
 * LOD 0 (<50m)، LOD 1 (50-100m)، LOD 2 (100-200m)، LOD 3 Impostor (200-400m) و حذف (>400m)
 */
export class LODManager {
  public readonly highDetailDist: number;
  public readonly mediumDetailDist: number;
  public readonly lowDetailDist: number;
  public readonly cullDist: number;

  private visibleCount = 0;
  private lodBias = 1.0;
  private cullingEnabled = true;

  public constructor() {
    this.highDetailDist = WORLD_CONFIG.LOD.HIGH_DETAIL_DISTANCE;
    this.mediumDetailDist = WORLD_CONFIG.LOD.MEDIUM_DETAIL_DISTANCE;
    this.lowDetailDist = WORLD_CONFIG.LOD.LOW_DETAIL_DISTANCE;
    this.cullDist = WORLD_CONFIG.LOD.CULL_DISTANCE;
  }

  public setLODBias(bias: number): void {
    this.lodBias = Math.max(0.35, Math.min(2.0, bias));
  }

  public getLODBias(): number {
    return this.lodBias;
  }

  public setCullingEnabled(enabled: boolean): void {
    this.cullingEnabled = enabled;
  }

  /** محاسبه سطح LOD مناسب بر اساس فاصله اقلیدسی از دوربین و ضریب کیفیت (LOD Bias) */
  public getLODLevel(distance: number): LODLevel {
    const effDist = distance / this.lodBias;
    if (effDist < this.highDetailDist) {
      return 0;
    }
    if (effDist < this.mediumDetailDist) {
      return 1;
    }
    if (effDist < this.lowDetailDist) {
      return 2;
    }
    if (effDist < this.cullDist || !this.cullingEnabled) {
      return 3;
    }
    return 4; // خارج از محدوده دید (Cull)
  }

  /**
   * به‌روزرسانی سطح LOD همه ساختمان‌ها نسبت به موقعیت دوربین
   * بازگشت true به معنی تغییر حداقل یک سطح LOD و نیاز به بازسازی دسته مش‌هاست
   */
  public update(cameraPosition: Vec3, buildings: Building[]): boolean {
    let changed = false;
    let visible = 0;

    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      const dx = b.position.x - cameraPosition.x;
      const dz = b.position.z - cameraPosition.z;
      const dist = Math.hypot(dx, dz);
      const nextLod = this.getLODLevel(dist);

      if (nextLod < 4) {
        visible += 1;
      }
      if (b.currentLOD !== nextLod) {
        b.currentLOD = nextLod;
        changed = true;
      }
    }

    this.visibleCount = visible;
    return changed;
  }

  /** تعداد ساختمان‌های قابل مشاهده در فریم فعلی */
  public getVisibleCount(): number {
    return this.visibleCount;
  }
}
