import PERFORMANCE_CONFIG from '@/config/performanceConfig';
import { Vec3 } from '@/math/Vec3';
import type { ChunkLoadRequest, WorldChunk } from './types';

/**
 * سیستم استریمینگ مکانی شهر:
 * بارگذاری تدریجی چانک‌های نزدیک بازیکن، پیش‌بارگذاری نواحی پیرامون و حذف نواحی دور برای آزادی حافظه
 */
export class StreamingSystem {
  public readonly loadedChunks: Map<string, WorldChunk> = new Map();
  public readonly pendingChunks: Map<string, ChunkLoadRequest> = new Map();
  public readonly unloadQueue: string[] = [];

  private readonly chunkSize = 80;
  private streamDistance = PERFORMANCE_CONFIG.LOADING.STREAM_DISTANCE;
  private preloadRadius = PERFORMANCE_CONFIG.LOADING.PRELOAD_RADIUS;
  private unloadDistance = PERFORMANCE_CONFIG.LOADING.UNLOAD_DISTANCE;
  private lastGridX = Number.NaN;
  private lastGridZ = Number.NaN;

  public init(): void {
    this.loadedChunks.clear();
    this.pendingChunks.clear();
    this.unloadQueue.length = 0;
    this.lastGridX = Number.NaN;
    this.lastGridZ = Number.NaN;
  }

  /** به‌روزرسانی چانک‌های فعال بر اساس مختصات لحظه‌ای بازیکن/دوربین */
  public update(playerPosition: Vec3): void {
    const gx = Math.floor(playerPosition.x / this.chunkSize);
    const gz = Math.floor(playerPosition.z / this.chunkSize);

    if (gx === this.lastGridX && gz === this.lastGridZ && this.pendingChunks.size === 0 && this.unloadQueue.length === 0) {
      return;
    }
    this.lastGridX = gx;
    this.lastGridZ = gz;

    const preloadCells = Math.max(1, Math.ceil((this.streamDistance + this.preloadRadius) / this.chunkSize));
    const maxRadiusSq = (this.streamDistance + this.preloadRadius) ** 2;

    // ۱. شناسایی و ثبت چانک‌های مورد نیاز اطراف بازیکن
    for (let dz = -preloadCells; dz <= preloadCells; dz++) {
      for (let dx = -preloadCells; dx <= preloadCells; dx++) {
        const cx = gx + dx;
        const cz = gz + dz;
        const centerX = (cx + 0.5) * this.chunkSize;
        const centerZ = (cz + 0.5) * this.chunkSize;
        const distSq = (centerX - playerPosition.x) ** 2 + (centerZ - playerPosition.z) ** 2;
        if (distSq > maxRadiusSq) continue;

        const id = `chunk_${cx}_${cz}`;
        if (!this.loadedChunks.has(id) && !this.pendingChunks.has(id)) {
          const priority = distSq <= this.preloadRadius * this.preloadRadius ? 5 : 3;
          this.pendingChunks.set(id, { chunkId: id, gridX: cx, gridZ: cz, priority });
        }
      }
    }

    // ۲. پردازش حداکثر ۴ چانک در هر گام برای جلوگیری از لگ فریم
    let processed = 0;
    const toComplete: ChunkLoadRequest[] = [];
    this.pendingChunks.forEach((req) => {
      if (processed < PERFORMANCE_CONFIG.LOADING.MAX_CONCURRENT_LOADS) {
        toComplete.push(req);
        processed++;
      }
    });
    for (let i = 0; i < toComplete.length; i++) {
      const req = toComplete[i];
      this.pendingChunks.delete(req.chunkId);
      const center = new Vec3((req.gridX + 0.5) * this.chunkSize, 0, (req.gridZ + 0.5) * this.chunkSize);
      this.loadedChunks.set(req.chunkId, {
        id: req.chunkId,
        gridX: req.gridX,
        gridZ: req.gridZ,
        center,
        radius: this.chunkSize * 0.72,
        loadedAt: performance.now(),
        estimatedBytes: 196608,
      });
    }

    // ۳. شناسایی و حذف چانک‌های دورتر از unloadDistance برای بازیابی حافظه
    const unloadSq = this.unloadDistance * this.unloadDistance;
    this.loadedChunks.forEach((chunk, id) => {
      const dSq = (chunk.center.x - playerPosition.x) ** 2 + (chunk.center.z - playerPosition.z) ** 2;
      if (dSq > unloadSq && !this.unloadQueue.includes(id)) {
        this.unloadQueue.push(id);
      }
    });

    while (this.unloadQueue.length > 0) {
      const id = this.unloadQueue.shift()!;
      this.loadedChunks.delete(id);
    }
  }

  public getLoadedChunks(): WorldChunk[] {
    return Array.from(this.loadedChunks.values());
  }

  public getLoadingProgress(): number {
    const total = this.loadedChunks.size + this.pendingChunks.size;
    if (total === 0) return 1;
    return this.loadedChunks.size / total;
  }

  public isChunkLoaded(chunkId: string): boolean {
    return this.loadedChunks.has(chunkId);
  }

  public getEstimatedMemoryBytes(): number {
    let bytes = 0;
    this.loadedChunks.forEach((c) => {
      bytes += c.estimatedBytes;
    });
    return bytes;
  }

  public dispose(): void {
    this.loadedChunks.clear();
    this.pendingChunks.clear();
    this.unloadQueue.length = 0;
  }
}
