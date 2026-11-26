/**
 * رکورد یک منبع کش‌شده در ResourceCache
 */
export interface CachedResource<T = unknown> {
  readonly id: string;
  readonly data: T;
  readonly size: number;
  lastAccess: number;
  refCount: number;
}

/**
 * کش منابع مبتنی بر الگوریتم LRU (حذف کم‌استفاده‌ترین منابع هنگام پر شدن بودجه حافظه)
 */
export class ResourceCache {
  private readonly cache: Map<string, CachedResource> = new Map();
  private readonly maxMemory: number;
  private usedMemory = 0;
  private readonly accessOrder: string[] = [];

  public constructor(maxMemoryBytes = 256 * 1024 * 1024) {
    this.maxMemory = Math.max(1024 * 1024, maxMemoryBytes);
  }

  public init(): void {
    this.clear();
  }

  /** دریافت منبع از کش و به‌روزرسانی ترتیب دسترسی LRU */
  public get<T = unknown>(id: string): T | null {
    const entry = this.cache.get(id);
    if (!entry) return null;
    entry.lastAccess = performance.now();
    this.touchOrder(id);
    return entry.data as T;
  }

  /** ذخیره منبع در کش و حذف خودکار قدیمی‌ترین منابع در صورت عبور از سقف حافظه */
  public set<T = unknown>(id: string, data: T, size: number): void {
    const safeSize = Math.max(0, Math.round(size));
    if (this.cache.has(id)) {
      this.remove(id);
    }

    while (this.usedMemory + safeSize > this.maxMemory && this.accessOrder.length > 0) {
      const oldestId = this.accessOrder.shift();
      if (oldestId) this.evict(oldestId);
    }

    this.cache.set(id, {
      id,
      data,
      size: safeSize,
      lastAccess: performance.now(),
      refCount: 1,
    });
    this.usedMemory += safeSize;
    this.accessOrder.push(id);
  }

  public has(id: string): boolean {
    return this.cache.has(id);
  }

  public remove(id: string): void {
    this.evict(id);
    const idx = this.accessOrder.indexOf(id);
    if (idx >= 0) this.accessOrder.splice(idx, 1);
  }

  public clear(): void {
    this.cache.clear();
    this.accessOrder.length = 0;
    this.usedMemory = 0;
  }

  public getUsedMemory(): number {
    return this.usedMemory;
  }

  public getCacheSize(): number {
    return this.cache.size;
  }

  public dispose(): void {
    this.clear();
  }

  private evict(id: string): void {
    const entry = this.cache.get(id);
    if (!entry) return;
    this.usedMemory = Math.max(0, this.usedMemory - entry.size);
    this.cache.delete(id);
  }

  private touchOrder(id: string): void {
    const idx = this.accessOrder.indexOf(id);
    if (idx >= 0) this.accessOrder.splice(idx, 1);
    this.accessOrder.push(id);
  }
}
