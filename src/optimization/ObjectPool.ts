import PERFORMANCE_CONFIG from '@/config/performanceConfig';

/**
 * استخر شیء عمومی (ObjectPool<T>) برای بازیافت ذرات، اشیاء جمعیت و منابع موقت بدون فشار به GC
 */
export class ObjectPool<T> {
  private readonly pool: T[] = [];
  private readonly factory: () => T;
  private readonly resetFn: (obj: T) => void;
  private readonly initialSize: number;
  private maxSize: number;
  private activeCount = 0;

  public constructor(
    factory: () => T,
    reset: (obj: T) => void,
    initialSize: number = PERFORMANCE_CONFIG.MEMORY.POOL_INITIAL_SIZE,
    maxSize: number = PERFORMANCE_CONFIG.MEMORY.POOL_MAX_SIZE
  ) {
    this.factory = factory;
    this.resetFn = reset;
    this.initialSize = Math.max(0, Math.round(initialSize));
    this.maxSize = Math.max(this.initialSize, Math.round(maxSize));
  }

  public init(): void {
    while (this.pool.length < this.initialSize) {
      this.pool.push(this.factory());
    }
  }

  /** دریافت شیء آماده از استخر یا ساخت شیء جدید در صورت خالی بودن استخر */
  public acquire(): T {
    this.activeCount++;
    if (this.pool.length > 0) {
      return this.pool.pop()!;
    }
    return this.factory();
  }

  /** ریست کردن شیء و بازگرداندن آن به استخر برای استفاده مجدد */
  public release(obj: T): void {
    this.resetFn(obj);
    this.activeCount = Math.max(0, this.activeCount - 1);
    if (this.pool.length < this.maxSize) {
      this.pool.push(obj);
    }
  }

  public getActiveCount(): number {
    return this.activeCount;
  }

  public getPoolSize(): number {
    return this.pool.length;
  }

  public resize(newSize: number): void {
    this.maxSize = Math.max(1, Math.round(newSize));
    if (this.pool.length > this.maxSize) {
      this.pool.length = this.maxSize;
    }
  }

  public dispose(): void {
    this.pool.length = 0;
    this.activeCount = 0;
  }
}
