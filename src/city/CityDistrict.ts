import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import type { DistrictId, DistrictKind, DistrictSnapshot } from './types';

/**
 * مدل یک منطقه شهری (میدان مرکزی، خیابان اصلی، محله مسکونی، بازار، مسجد، مدرسه، بیمارستان، پارک)
 */
export class CityDistrict {
  public readonly id: DistrictId;
  public readonly name: string;
  public readonly type: DistrictKind;
  public readonly center: Vec3;
  public readonly radius: number;
  public readonly importance: number;
  public readonly capacity: number;

  public population: number;
  public morale: number;
  public destructionLevel: number;
  public reconstructionProgress: number;
  public flagCount: number;
  public lightsIntensity: number;

  public constructor(params: {
    id: DistrictId;
    name: string;
    type: DistrictKind;
    center: Vec3;
    radius: number;
    importance: number;
    capacity: number;
    initialPopulation: number;
  }) {
    this.id = params.id;
    this.name = params.name;
    this.type = params.type;
    this.center = params.center.clone();
    this.radius = params.radius;
    this.importance = params.importance;
    this.capacity = params.capacity;
    this.population = params.initialPopulation;
    this.morale = 55;
    this.destructionLevel = 0;
    this.reconstructionProgress = 1;
    this.flagCount = params.id === 'CENTRAL_SQUARE' ? 1 : 0;
    this.lightsIntensity = 0.7;
  }

  public applyDamage(amount: number): void {
    this.destructionLevel = MathUtils.clamp(this.destructionLevel + amount, 0, 5);
    this.reconstructionProgress = MathUtils.clamp(1 - this.destructionLevel / 5, 0, 1);
    this.morale = MathUtils.clamp(this.morale - amount * 6, 10, 100);
  }

  public applyRepair(amount: number): void {
    this.destructionLevel = MathUtils.clamp(this.destructionLevel - amount, 0, 5);
    this.reconstructionProgress = MathUtils.clamp(1 - this.destructionLevel / 5, 0, 1);
    this.morale = MathUtils.clamp(this.morale + amount * 4, 10, 100);
  }

  public getDistanceTo(point: Vec3): number {
    return Math.hypot(point.x - this.center.x, point.z - this.center.z);
  }

  public toSnapshot(): DistrictSnapshot {
    return {
      id: this.id,
      name: this.name,
      type: this.type,
      center: this.center.clone(),
      importance: this.importance,
      capacity: this.capacity,
      population: Math.round(this.population),
      morale: Math.round(this.morale),
      destructionLevel: Number(this.destructionLevel.toFixed(2)),
      reconstructionProgress: Number(this.reconstructionProgress.toFixed(2)),
      flagCount: this.flagCount,
    };
  }
}
