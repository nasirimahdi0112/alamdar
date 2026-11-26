/**
 * استخر حافظه (MemoryPool) مبتنی بر بلوک‌های ArrayBuffer برای جلوگیری از تخصیص‌های مکرر و نشت حافظه
 */
export class MemoryPool {
  private readonly pool: ArrayBuffer[] = [];
  private readonly freeList: number[] = [];
  private readonly indexByBuffer: Map<ArrayBuffer, number> = new Map();
  private readonly blockSize: number;
  private poolSize: number;
  private usedCount = 0;

  public constructor(blockSize = 4096, poolSize = 100) {
    this.blockSize = Math.max(64, Math.round(blockSize));
    this.poolSize = Math.max(1, Math.round(poolSize));
  }

  /** تخصیص اولیه تمام بلوک‌های استخر */
  public init(): void {
    if (this.pool.length > 0) return;
    for (let i = 0; i < this.poolSize; i++) {
      const buf = new ArrayBuffer(this.blockSize);
      this.pool.push(buf);
      this.indexByBuffer.set(buf, i);
      this.freeList.push(i);
    }
  }

  /** تخصیص یک بلوک آزاد؛ در صورت پر بودن استخر، یک بلوک جدید اضافه و برگردانده می‌شود */
  public allocate(): ArrayBuffer {
    if (this.pool.length === 0) this.init();
    if (this.freeList.length === 0) {
      const buf = new ArrayBuffer(this.blockSize);
      const idx = this.pool.length;
      this.pool.push(buf);
      this.indexByBuffer.set(buf, idx);
      this.poolSize = this.pool.length;
      this.usedCount++;
      return buf;
    }
    const idx = this.freeList.pop()!;
    this.usedCount++;
    return this.pool[idx];
  }

  /** بازگرداندن بلوک به فهرست آزاد بدون نیاز به Garbage Collector */
  public free(block: ArrayBuffer): void {
    const idx = this.indexByBuffer.get(block);
    if (idx === undefined) return;
    if (!this.freeList.includes(idx)) {
      this.freeList.push(idx);
      this.usedCount = Math.max(0, this.usedCount - 1);
    }
  }

  public getUsedCount(): number {
    return this.usedCount;
  }

  public getFreeCount(): number {
    return this.freeList.length;
  }

  public getUsagePercent(): number {
    if (this.poolSize <= 0) return 0;
    return (this.usedCount / this.poolSize) * 100;
  }

  public getTotalBytes(): number {
    return this.pool.length * this.blockSize;
  }

  public resize(newSize: number): void {
    const target = Math.max(this.usedCount, Math.round(newSize));
    while (this.pool.length < target) {
      const buf = new ArrayBuffer(this.blockSize);
      const idx = this.pool.length;
      this.pool.push(buf);
      this.indexByBuffer.set(buf, idx);
      this.freeList.push(idx);
    }
    this.poolSize = this.pool.length;
  }

  public dispose(): void {
    this.pool.length = 0;
    this.freeList.length = 0;
    this.indexByBuffer.clear();
    this.usedCount = 0;
  }
}
