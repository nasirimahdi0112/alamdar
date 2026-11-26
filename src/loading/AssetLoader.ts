import { AsyncLoader } from '@/optimization/AsyncLoader';
import { ResourceCache } from '@/optimization/ResourceCache';
import type { AssetKind } from './types';

/**
 * بارگذار هوشمند منابع بازی با کش LRU یکپارچه و بارگذاری ناهمزمان بدون مسدود کردن فریم‌ها
 */
export class AssetLoader {
  public readonly asyncLoader: AsyncLoader;
  public readonly cache: ResourceCache;

  public constructor(maxConcurrent = 4, maxCacheBytes = 256 * 1024 * 1024) {
    this.asyncLoader = new AsyncLoader(maxConcurrent);
    this.cache = new ResourceCache(maxCacheBytes);
  }

  public init(): void {
    this.asyncLoader.init();
    this.cache.init();
  }

  public async loadAsset<T = unknown>(
    id: string,
    url: string,
    kind: AssetKind,
    priority = 3,
    estimatedBytes = 65536,
    customLoader?: () => Promise<T>
  ): Promise<T> {
    const cached = this.cache.get<T>(id);
    if (cached !== null) return cached;

    const loader =
      customLoader ??
      (async (): Promise<T> => {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`خطا در دریافت منبع ${id}`);
        if (kind === 'json') return (await res.json()) as T;
        return (await res.arrayBuffer()) as T;
      });

    const data = await this.asyncLoader.load<T>(url, priority, loader);
    this.cache.set(id, data, estimatedBytes);
    return data;
  }

  public hasCached(id: string): boolean {
    return this.cache.has(id);
  }

  public releaseAsset(id: string): void {
    this.cache.remove(id);
  }

  public dispose(): void {
    this.asyncLoader.dispose();
    this.cache.dispose();
  }
}
