import PERFORMANCE_CONFIG from '@/config/performanceConfig';

interface TrackedTextureEntry {
  readonly id: string;
  readonly width: number;
  readonly height: number;
  readonly bytes: number;
}

/**
 * بهینه‌ساز تکسچرها: مقیاس‌گذاری خودکار بوم‌های تکسچر مطابق بودجه حافظه و کیفیت فعلی
 */
export class TextureOptimizer {
  private readonly tracked: Map<string, TrackedTextureEntry> = new Map();
  private maxResolution = 2048;
  private maxMemoryBytes = PERFORMANCE_CONFIG.MEMORY.MAX_TEXTURE_MEMORY_MB * 1024 * 1024;

  public setMaxResolution(res: number): void {
    this.maxResolution = Math.max(128, Math.min(4096, Math.round(res)));
  }

  /** کاهش ابعاد بوم تکسچر در صورت فراتر رفتن از حداکثر رزولوشن پریست کیفیت */
  public optimizeCanvas(id: string, source: HTMLCanvasElement): HTMLCanvasElement {
    const w = source.width;
    const h = source.height;
    let output = source;
    if (w > this.maxResolution || h > this.maxResolution) {
      const ratio = Math.min(this.maxResolution / w, this.maxResolution / h);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(64, Math.floor(w * ratio));
      canvas.height = Math.max(64, Math.floor(h * ratio));
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(source, 0, 0, canvas.width, canvas.height);
      output = canvas;
    }
    // برآورد حافظه RGBA + Mipmap (حدود ۱.۳۳ برابر)
    const bytes = Math.round(output.width * output.height * 4 * 1.33);
    this.tracked.set(id, { id, width: output.width, height: output.height, bytes });
    return output;
  }

  public registerTexture(id: string, width: number, height: number): void {
    const bytes = Math.round(width * height * 4 * 1.33);
    this.tracked.set(id, { id, width, height, bytes });
  }

  public getEstimatedMemoryMB(): number {
    let total = 0;
    this.tracked.forEach((t) => {
      total += t.bytes;
    });
    return total / (1024 * 1024);
  }

  public isOverBudget(): boolean {
    return this.getEstimatedMemoryMB() * 1024 * 1024 > this.maxMemoryBytes;
  }

  public getTextureCount(): number {
    return this.tracked.size;
  }

  public dispose(): void {
    this.tracked.clear();
  }
}
