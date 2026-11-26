import type { Vec3 } from '@/math/Vec3';

/** نوع منبع قابل بارگذاری */
export type AssetKind = 'texture' | 'audio' | 'json' | 'binary' | 'chunk';

/** یک قطعه (Chunk) مکانی قابل استریم در جهان شهری */
export interface WorldChunk {
  readonly id: string;
  readonly gridX: number;
  readonly gridZ: number;
  readonly center: Vec3;
  readonly radius: number;
  loadedAt: number;
  estimatedBytes: number;
}

/** درخواست بارگذاری یک چانک در صف استریمینگ */
export interface ChunkLoadRequest {
  readonly chunkId: string;
  readonly gridX: number;
  readonly gridZ: number;
  readonly priority: number;
}

/** وظیفه بارگذاری اولویت‌دار */
export interface PriorityLoadTask<T = unknown> {
  readonly id: string;
  readonly url: string;
  readonly kind: AssetKind;
  readonly priority: number;
  readonly estimatedBytes: number;
  readonly loader?: () => Promise<T>;
}

/** وضعیت خلاصه بارگذاری */
export interface LoadingSnapshot {
  readonly progress: number;
  readonly loadedItems: number;
  readonly totalItems: number;
  readonly activeLoads: number;
  readonly loadedChunks: number;
  readonly currentLabel: string;
}
