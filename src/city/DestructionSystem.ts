import CITY_CONFIG from '@/config/cityConfig';
import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import type { SerializedDestructionRecord } from './types';

const DESTRUCTION_STORAGE_KEY = 'alamdar_city_destruction_v1';
let destructionSeq = 1;

/**
 * رکورد یک نقطه تخریب ماندگار در شهر (مکان، شب وقوع، علت، سطح ۱ تا ۵ و پیشرفت تعمیر)
 */
export class DestructionRecord {
  public readonly id: string;
  public readonly location: Vec3;
  public readonly night: number;
  public readonly cause: string;
  public level: number;
  public isRepaired: boolean;
  public repairProgress: number;

  public constructor(params: {
    id?: string;
    location: Vec3;
    night: number;
    cause: string;
    level: number;
    isRepaired?: boolean;
    repairProgress?: number;
  }) {
    this.id = params.id ?? `dest_${String(destructionSeq++).padStart(4, '0')}`;
    this.location = params.location.clone();
    this.night = params.night;
    this.cause = params.cause;
    this.level = MathUtils.clamp(Math.round(params.level), 1, CITY_CONFIG.DESTRUCTION.LEVELS);
    this.isRepaired = params.isRepaired ?? false;
    this.repairProgress = MathUtils.clamp(params.repairProgress ?? 0, 0, 1);
  }

  public serialize(): SerializedDestructionRecord {
    return {
      id: this.id,
      location: [this.location.x, this.location.y, this.location.z],
      night: this.night,
      cause: this.cause,
      level: this.level,
      isRepaired: this.isRepaired,
      repairProgress: this.repairProgress,
    };
  }
}

/**
 * سیستم تخریب‌های ماندگار شهری (DestructionSystem):
 * ثبت ترک، دود، آوار، آسیب ساختمان‌ها و نشانه‌های شهری با ذخیره پایدار در طول ۲۰۰ شب
 */
export class DestructionSystem {
  public readonly destructionMap: Map<string, DestructionRecord> = new Map();
  public readonly affectedBuildings: Set<string> = new Set();
  public readonly affectedLandmarks: Set<string> = new Set();
  private currentNight = 1;

  public init(): void {
    this.load();
  }

  public setCurrentNight(night: number): void {
    this.currentNight = night;
  }

  /** ثبت تخریب جدید در یک مختصات مشخص و ثبت ساختمان‌ها/نشانه‌های متأثر */
  public addDestruction(location: Vec3, cause: string, level: number, night?: number): DestructionRecord {
    const rec = new DestructionRecord({
      location,
      night: night ?? this.currentNight,
      cause,
      level,
    });
    this.destructionMap.set(rec.id, rec);

    const gridTag = `bldg_${Math.round(location.x / 18)}_${Math.round(location.z / 18)}`;
    this.affectedBuildings.add(gridTag);
    if (Math.hypot(location.x, location.z) < 42) {
      this.affectedLandmarks.add('central_square_plaza');
    }

    this.save();
    return rec;
  }

  /** محاسبه سطح تخریب مؤثر در شعاع ۳۵ متری یک مکان */
  public getDestructionLevel(location: Vec3): number {
    let maxLevel = 0;
    for (const rec of this.destructionMap.values()) {
      if (rec.isRepaired) continue;
      const dist = Math.hypot(rec.location.x - location.x, rec.location.z - location.z);
      if (dist <= 35) {
        const effective = rec.level * (1 - rec.repairProgress * 0.85);
        if (effective > maxLevel) maxLevel = effective;
      }
    }
    return Number(maxLevel.toFixed(2));
  }

  public getAverageDestruction(): number {
    if (this.destructionMap.size === 0) return 0;
    let sum = 0;
    let active = 0;
    for (const rec of this.destructionMap.values()) {
      if (!rec.isRepaired) {
        sum += rec.level * (1 - rec.repairProgress);
        active++;
      }
    }
    return active > 0 ? MathUtils.clamp(sum / active, 0, CITY_CONFIG.DESTRUCTION.LEVELS) : 0;
  }

  public getAffectedBuildings(): string[] {
    return Array.from(this.affectedBuildings);
  }

  public getAffectedLandmarks(): string[] {
    return Array.from(this.affectedLandmarks);
  }

  /** تعمیر تدریجی تخریب نزدیک یک موقعیت */
  public repair(location: Vec3, amount: number): boolean {
    let repairedAny = false;
    for (const rec of this.destructionMap.values()) {
      if (rec.isRepaired) continue;
      const dist = Math.hypot(rec.location.x - location.x, rec.location.z - location.z);
      if (dist <= 38) {
        rec.repairProgress = MathUtils.clamp(rec.repairProgress + amount, 0, 1);
        if (rec.repairProgress >= 1) {
          rec.isRepaired = true;
        }
        repairedAny = true;
      }
    }
    if (repairedAny) this.save();
    return repairedAny;
  }

  public isRepaired(location: Vec3): boolean {
    for (const rec of this.destructionMap.values()) {
      const dist = Math.hypot(rec.location.x - location.x, rec.location.z - location.z);
      if (dist <= 35 && !rec.isRepaired) return false;
    }
    return true;
  }

  public getDestructionMap(): Map<string, DestructionRecord> {
    return this.destructionMap;
  }

  public save(): void {
    try {
      const data = Array.from(this.destructionMap.values()).map((r) => r.serialize());
      window.localStorage.setItem(DESTRUCTION_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // خطای فضای ذخیره‌سازی نادیده گرفته می‌شود
    }
  }

  public load(): void {
    try {
      const raw = window.localStorage.getItem(DESTRUCTION_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as SerializedDestructionRecord[];
      if (!Array.isArray(parsed)) return;
      this.destructionMap.clear();
      for (const item of parsed) {
        if (!item || typeof item.id !== 'string' || !Array.isArray(item.location)) continue;
        const rec = new DestructionRecord({
          id: item.id,
          location: new Vec3(item.location[0], item.location[1], item.location[2]),
          night: item.night,
          cause: item.cause,
          level: item.level,
          isRepaired: item.isRepaired,
          repairProgress: item.repairProgress,
        });
        this.destructionMap.set(rec.id, rec);
      }
    } catch {
      // داده نامعتبر نادیده گرفته می‌شود
    }
  }

  public dispose(): void {
    this.save();
    this.destructionMap.clear();
    this.affectedBuildings.clear();
    this.affectedLandmarks.clear();
  }
}
