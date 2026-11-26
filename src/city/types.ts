import type { Vec3 } from '@/math/Vec3';
import type { WeatherType } from '@/weather/types';

/** شناسه‌های مناطق هشت‌گانه شهر */
export type DistrictId =
  | 'CENTRAL_SQUARE'
  | 'MAIN_STREET'
  | 'RESIDENTIAL'
  | 'COMMERCIAL'
  | 'MOSQUE'
  | 'SCHOOL'
  | 'HOSPITAL'
  | 'PARK';

/** نوع کاربری منطقه شهری */
export type DistrictKind =
  | 'square'
  | 'street'
  | 'residential'
  | 'commercial'
  | 'religious'
  | 'educational'
  | 'medical'
  | 'recreational';

/** فازهای پنج‌گانه تکامل تاریخی شهر در ۲۰۰ شب */
export type CityPhase = 'PHASE_1' | 'PHASE_2' | 'PHASE_3' | 'PHASE_4' | 'PHASE_5';

/** منابع مورد نیاز برای بازسازی شهر */
export interface Resources {
  materials: number;
  workers: number;
  time: number;
}

/** رکورد یک تغییر تکاملی در تاریخچه شهر */
export interface EvolutionRecord {
  readonly night: number;
  readonly phase: CityPhase;
  readonly title: string;
  readonly description: string;
  readonly timestamp: number;
}

/** رکورد یک تخریب ماندگار شهری */
export interface SerializedDestructionRecord {
  readonly id: string;
  readonly location: readonly [number, number, number];
  readonly night: number;
  readonly cause: string;
  readonly level: number;
  readonly isRepaired: boolean;
  readonly repairProgress: number;
}

/** ثبت تاریخچه آب‌وهوا در یک شب */
export interface WeatherHistoryEntry {
  readonly night: number;
  readonly weather: WeatherType;
  readonly timestamp: number;
  readonly durationSec: number;
}

/** خلاصه وضعیت یک منطقه برای نقشه شهر */
export interface DistrictSnapshot {
  readonly id: DistrictId;
  readonly name: string;
  readonly type: DistrictKind;
  readonly center: Vec3;
  readonly importance: number;
  readonly capacity: number;
  readonly population: number;
  readonly morale: number;
  readonly destructionLevel: number;
  readonly reconstructionProgress: number;
  readonly flagCount: number;
}
