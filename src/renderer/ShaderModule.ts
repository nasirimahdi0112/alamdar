/**
 * مدیریت بارگذاری، کش و کامپایل شیدرهای WGSL با گزارش دقیق خطاها
 */
export class ShaderModule {
  private readonly device: GPUDevice;
  private readonly cache: Map<string, GPUShaderModule> = new Map();

  public constructor(device: GPUDevice) {
    this.device = device;
  }

  /**
   * کامپایل کد شیدر WGSL، کش کردن نتیجه و بررسی پیام‌های خطا
   */
  public async compile(label: string, code: string): Promise<GPUShaderModule> {
    const existing = this.cache.get(label);
    if (existing) {
      return existing;
    }

    const module = this.device.createShaderModule({
      label,
      code,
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
  }
}
