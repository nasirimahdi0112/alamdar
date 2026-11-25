import type { MeshData } from '@/config/types';
import type { Vec3 } from '@/math/Vec3';

/**
 * انواع معماری ساختمان‌های شهری ایران
 */
export type BuildingType = 'residential_small' | 'residential_medium' | 'commercial' | 'tower' | 'old';

/**
 * وضعیت روشنایی هر پنجره در شب
 */
export type WindowState = 'LIT' | 'DIM' | 'DARK' | 'FLICKERING';

/**
 * دسته‌بندی رنگ نور پنجره در شب
 */
export type WindowColorType = 'warm_yellow' | 'cool_white' | 'tv_blue' | 'decor_accent';

/**
 * انواع مبلمان و جزئیات شهری
 */
export type FurnitureType =
  | 'bench'
  | 'trash_can'
  | 'tree'
  | 'traffic_light'
  | 'street_sign'
  | 'electric_box'
  | 'fire_hydrant';

/**
 * نوع خیابان در شبکه شهری
 */
export type StreetType = 'main' | 'secondary';

/**
 * نوع منبع نور در سیستم نورپردازی صحنه
 */
export type LightType = 'directional' | 'point' | 'spot';

/**
 * سطح جزئیات (LOD) برای بهینه‌سازی رندر ساختمان‌ها
 */
export type LODLevel = 0 | 1 | 2 | 3 | 4;

/**
 * تعریف یک قطعه خیابان در شبکه شهری
 */
export interface Street {
  readonly id: number;
  readonly start: Vec3;
  readonly end: Vec3;
  readonly width: number;
  readonly type: StreetType;
  readonly name: string;
}

/**
 * نقطه تقاطع دو خیابان
 */
export interface Intersection {
  readonly position: Vec3;
  readonly hasTrafficLight: boolean;
  readonly isPlaza: boolean;
}

/**
 * پیکربندی هندسی و ظاهری یک ساختمان پروسیجرال
 */
export interface BuildingConfig {
  readonly id: number;
  readonly position: Vec3;
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  readonly floors: number;
  readonly rotationY: number;
  readonly type: BuildingType;
  readonly materialStyle: 'brick' | 'plaster' | 'concrete';
  readonly baseTint: readonly [number, number, number];
  readonly hasDome: boolean;
  readonly hasCourtyardWall: boolean;
  readonly hasTileEntry: boolean;
  readonly seed: number;
}

/**
 * اطلاعات یک پنجره روی نمای ساختمان برای انیمیشن و تکسچر emissive
 */
export interface WindowSlot {
  readonly wallSide: 'front' | 'back' | 'left' | 'right';
  readonly col: number;
  readonly row: number;
  state: WindowState;
  readonly colorType: WindowColorType;
  readonly colorRgb: readonly [number, number, number];
  nextToggleTime: number;
  flickerPhase: number;
}

/**
 * موجودیت ساختمان همراه با سطوح مختلف LOD و کادر برخورد
 */
export interface Building {
  readonly id: number;
  readonly config: BuildingConfig;
  readonly position: Vec3;
  readonly halfWidth: number;
  readonly halfDepth: number;
  readonly height: number;
  readonly boundingRadius: number;
  readonly lodMeshes: readonly MeshData[];
  readonly windowMesh: MeshData;
  readonly windows: WindowSlot[];
  currentLOD: LODLevel;
  emissiveIntensity: number;
}

/**
 * داده یک نمونه (Instance) برای Instanced Rendering چراغ‌ها و مبلمان شهری
 */
export interface InstanceTransform {
  readonly position: Vec3;
  readonly rotationY: number;
  readonly scale: number;
  readonly tint: readonly [number, number, number];
  emissiveBoost: number;
}

/**
 * تعریف یک شیء مبلمان شهری
 */
export interface Furniture {
  readonly id: number;
  readonly type: FurnitureType;
  readonly position: Vec3;
  readonly rotationY: number;
  readonly scale: number;
  readonly variant: number;
  readonly mesh: MeshData;
}

/**
 * داده منبع نور برای ارسال به سیستم نورپردازی و GPU
 */
export interface LightSource {
  id: number;
  type: LightType;
  position: Vec3;
  direction: Vec3;
  color: readonly [number, number, number];
  intensity: number;
  radius: number;
  baseIntensity: number;
  active: boolean;
}

/**
 * داده یونیفرم بسته‌بندی‌شده برای ۱۶ منبع نور فعال در شیدرها
 */
export interface LightUniformData {
  readonly count: number;
  /** هر نور ۸ عدد float (position.xyz + radius, color.rgb + intensity) */
  readonly buffer: Float32Array;
}

/**
 * پارامترهای سیستم مه خطی، نمایی، ارتفاعی و حجمی
 */
export interface FogParameters {
  readonly color: readonly [number, number, number];
  readonly start: number;
  readonly end: number;
  readonly density: number;
  readonly hazeHeight: number;
  readonly heightFalloff: number;
  readonly volumetricIntensity: number;
}

/**
 * داده هندسی دسته‌بندی‌شده شهر برای ارسال سریع و با کارایی بالا به رندرر
 */
export interface WorldRenderBatch {
  readonly asphaltMesh: MeshData;
  readonly sidewalkMesh: MeshData;
  readonly plazaMesh: MeshData;
  readonly brickBuildingsMesh: MeshData;
  readonly plasterBuildingsMesh: MeshData;
  readonly concreteBuildingsMesh: MeshData;
  readonly buildingWindowsMesh: MeshData;
  readonly lampPoleMesh: MeshData;
  readonly lampBulbMesh: MeshData;
  readonly lampInstances: Float32Array;
  readonly lampInstanceCount: number;
  readonly furnitureBatches: ReadonlyArray<{
    readonly type: FurnitureType;
    readonly mesh: MeshData;
    readonly instances: Float32Array;
    readonly count: number;
    readonly textureKey: 'wood' | 'metal' | 'foliage' | 'sign' | 'hydrant';
  }>;
  readonly particlePositions: Float32Array;
  readonly particleCount: number;
  readonly lights: LightUniformData;
  readonly fog: FogParameters;
  readonly timeOfDay: number;
  readonly textures: {
    readonly asphalt: HTMLCanvasElement;
    readonly sidewalk: HTMLCanvasElement;
    readonly brick: HTMLCanvasElement;
    readonly plaster: HTMLCanvasElement;
    readonly metal: HTMLCanvasElement;
    readonly wood: HTMLCanvasElement;
    readonly stone: HTMLCanvasElement;
    readonly windowLit: HTMLCanvasElement;
    readonly windowDark: HTMLCanvasElement;
  };
  readonly buildingCount: number;
  readonly lampCount: number;
  readonly visibleBuildings: number;
  readonly trafficLightPhase: number;
}

/**
 * خروجی کامل تولیدکننده شهر
 */
export interface CityData {
  readonly buildings: Building[];
  readonly streets: Street[];
  readonly intersections: Intersection[];
  readonly lamps: import('./StreetLamp').StreetLamp[];
  readonly furniture: Furniture[];
  readonly blocks: import('./CityBlock').CityBlock[];
}
