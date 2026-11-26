/**
 * کش و بهینه‌ساز شیدرها: حذف تکرار کامپایل شادرها و مدیریت برچسب‌های نسخه کیفیت شیدر
 */
export class ShaderOptimizer {
  private readonly compiledCache: Map<string, string> = new Map();
  private cacheHits = 0;
  private cacheMisses = 0;

  /** فشرده‌سازی و کش کردن کد شیدر WGSL/GLSL بر اساس کلید و سطح کیفیت */
  public getOptimizedSource(key: string, rawSource: string, qualityTier: number): string {
    const cacheKey = `${key}_q${qualityTier}`;
    const hit = this.compiledCache.get(cacheKey);
    if (hit !== undefined) {
      this.cacheHits++;
      return hit;
    }
    this.cacheMisses++;
    const trimmed = rawSource
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '')
      .replace(/\n{2,}/g, '\n')
      .trim();
    this.compiledCache.set(cacheKey, trimmed);
    return trimmed;
  }

  public getStats(): { cached: number; hits: number; misses: number } {
    return { cached: this.compiledCache.size, hits: this.cacheHits, misses: this.cacheMisses };
  }

  public dispose(): void {
    this.compiledCache.clear();
  }
}
