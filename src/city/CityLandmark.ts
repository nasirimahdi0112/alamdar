import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import type { DistrictId } from './types';

/**
 * نشانه شاخص شهری (میدان پرچم، گلدسته مسجد جامع، سردر بازار، درمانگاه مرکزی، یادمان شهدای میدان)
 */
export class CityLandmark {
  public readonly id: string;
  public readonly name: string;
  public readonly districtId: DistrictId;
  public readonly position: Vec3;
  public readonly description: string;

  public integrity = 100;
  public isMemorial = false;
  public hasFlag = false;
  public visitedNights: number[] = [];

  public constructor(params: {
    id: string;
    name: string;
    districtId: DistrictId;
    position: Vec3;
    description: string;
    hasFlag?: boolean;
  }) {
    this.id = params.id;
    this.name = params.name;
    this.districtId = params.districtId;
    this.position = params.position.clone();
    this.description = params.description;
    this.hasFlag = params.hasFlag ?? false;
  }

  public damage(points: number): void {
    this.integrity = MathUtils.clamp(this.integrity - points, 10, 100);
  }

  public repair(points: number): void {
    this.integrity = MathUtils.clamp(this.integrity + points, 10, 100);
  }

  public markVisited(night: number): void {
    if (!this.visitedNights.includes(night)) {
      this.visitedNights.push(night);
    }
  }

  public getStatusLabel(): string {
    if (this.isMemorial) return 'یادمان ماندگار';
    if (this.integrity >= 85) return 'سالم';
    if (this.integrity >= 55) return 'آسیب‌دیده جزئی';
    if (this.integrity >= 30) return 'آسیب‌دیده شدید';
    return 'نیازمند بازسازی فوری';
  }
}
