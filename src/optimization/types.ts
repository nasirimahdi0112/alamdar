import type { Vec3 } from '@/math/Vec3';

/** موجودیت عمومی قابل ارزیابی برای Culling و LOD */
export interface CullableEntity {
  readonly id: string;
  readonly position: Vec3;
  readonly boundingRadius: number;
  readonly materialKey?: string;
  readonly vertexCount?: number;
  readonly isOccluder?: boolean;
}

/** تعریف یک سطح جزئیات (LOD) برای شیء */
export interface LODLevel {
  readonly level: number;
  readonly maxDistance: number;
  readonly triangleRatio: number;
  readonly label: string;
}

/** آمار سیستم حذف اشیاء غیرقابل مشاهده (Culling) */
export interface CullingStats {
  totalEntities: number;
  visibleEntities: number;
  frustumCulled: number;
  occlusionCulled: number;
  distanceCulled: number;
}

/** یک آیتم در صف بهینه‌سازی فراخوانی رندر */
export interface RenderItem {
  readonly id: string;
  readonly materialKey: string;
  readonly geometryKey: string;
  readonly vertexCount: number;
  readonly indexCount: number;
  readonly distanceSq: number;
  readonly instanced?: boolean;
}

/** دسته رندر ادغام‌شده توسط DrawCallOptimizer */
export interface RenderBatch {
  readonly materialKey: string;
  readonly geometryKey: string;
  readonly items: RenderItem[];
  readonly totalVertices: number;
  readonly totalTriangles: number;
  readonly isInstanced: boolean;
}

/** گروه نمونه‌های Instanced برای رندر در یک فراخوانی */
export interface InstancedGroup {
  readonly key: string;
  readonly count: number;
  readonly items: RenderItem[];
}

/** آمار کلی بهینه‌ساز جمعیت */
export interface OptimizationStats {
  readonly totalCrowd: number;
  readonly visibleCrowd: number;
  readonly activeAI: number;
  readonly impostorCount: number;
  readonly culledCount: number;
  readonly aiSliceRatio: number;
}

/** ذره سبک استخری برای ParticleOptimizer */
export interface PooledParticle {
  id: number;
  active: boolean;
  position: Vec3;
  velocity: Vec3;
  life: number;
  maxLife: number;
  size: number;
  lodLevel: number;
}

/** درخواست بارگذاری ناهمزمان با اولویت */
export interface LoadRequest<T = unknown> {
  readonly url: string;
  readonly priority: number;
  readonly loader?: () => Promise<T>;
  readonly resolve: (value: T) => void;
  readonly reject: (reason: unknown) => void;
  cancelled: boolean;
}
