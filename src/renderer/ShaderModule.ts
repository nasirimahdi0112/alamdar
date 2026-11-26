import { ShaderOptimizer } from '@/optimization/ShaderOptimizer';

/**
 * مدیریت بارگذاری، کش، بهینه‌سازی کد و کامپایل شیدرهای WGSL با گزارش دقیق خطاها
 */
export class ShaderModule {
  public readonly optimizer = new ShaderOptimizer();
  private readonly device: GPUDevice;
  private readonly cache: Map<string, GPUShaderModule> = new Map();
  private qualityTier = 3;

  public constructor(device: GPUDevice) {
    this.device = device;
  }

  public setQualityTier(tier: number): void {
    this.qualityTier = Math.max(0, Math.min(4, Math.round(tier)));
  }

  /**
   * بهینه‌سازی و کامپایل کد شیدر WGSL، کش کردن نتیجه و بررسی پیام‌های خطا
   */
  public async compile(label: string, code: string): Promise<GPUShaderModule> {
    const existing = this.cache.get(label);
    if (existing) {
      return existing;
    }

    const optimizedCode = this.optimizer.getOptimizedSource(label, code, this.qualityTier);
    const module = this.device.createShaderModule({
      label,
      code: optimizedCode,
    });

    const compilationInfo = await module.getCompilationInfo();
    const errors: string[] = [];

    for (const message of compilationInfo.messages) {
      if (message.type === 'error') {
        errors.push(`خط ${message.lineNum}، ستون ${message.linePos}: ${message.message}`);
      }
    }

    if (errors.length > 0) {
      throw new Error(`خطا در کامپایل شیدر ${label}:\n${errors.join('\n')}`);
    }

    this.cache.set(label, module);
    return module;
  }

  /** دریافت شیدر کش‌شده در صورت وجود */
  public get(label: string): GPUShaderModule | undefined {
    return this.cache.get(label);
  }

  /** پاک‌سازی کش شیدرها */
  public clear(): void {
    this.cache.clear();
    this.optimizer.dispose();
  }
}
