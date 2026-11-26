/**
 * بهینه‌ساز بافرهای Instancing: نگهداری بافرهای از پیش تخصیص‌یافته Float32Array بدون تولید زباله حافظه (Zero-GC)
 */
export class InstancingOptimizer {
  private readonly buffers: Map<string, Float32Array> = new Map();
  private totalPackedInstances = 0;

  /** دریافت یا گسترش ایمن بافر Float32Array برای کلید مشخص */
  public getOrCreateBuffer(key: string, instanceCount: number, floatsPerInstance: number): Float32Array {
    const needed = Math.max(floatsPerInstance, instanceCount * floatsPerInstance);
    const existing = this.buffers.get(key);
    if (existing && existing.length >= needed) {
      return existing;
    }
    const nextCap = Math.ceil(needed * 1.25);
    const buf = new Float32Array(nextCap);
    this.buffers.set(key, buf);
    return buf;
  }

  public recordPackedCount(count: number): void {
    this.totalPackedInstances = Math.max(0, count);
  }

  public getTotalPackedInstances(): number {
    return this.totalPackedInstances;
  }

  public getAllocatedBytes(): number {
    let bytes = 0;
    this.buffers.forEach((b) => {
      bytes += b.byteLength;
    });
    return bytes;
  }

  public dispose(): void {
    this.buffers.clear();
    this.totalPackedInstances = 0;
  }
}
