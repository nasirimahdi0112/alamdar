import type { GPUInfo } from './types';

/**
 * مانیتور GPU: شناسایی آداپتور گرافیکی، پایش فراخوانی‌های رندر، مثلث‌ها، حافظه تکسچر/بافر و گلوگاه GPU
 */
export class GPUMonitor {
  private gpuInfo: GPUInfo = {
    vendor: 'ناشناخته',
    architecture: 'استاندارد',
    description: 'کارت گرافیک مرورگر',
    backend: 'Unknown',
    maxTextureSize: 4096,
    maxTextures: 16,
    maxBuffers: 16,
    maxDrawCalls: 2000,
    supportsRayTracing: false,
    supportsCompute: false,
  };

  private readonly frameTimeHistory: number[] = [];
  private readonly drawCallHistory: number[] = [];
  private readonly triangleHistory: number[] = [];
  private textureMemoryUsage = 0;
  private bufferMemoryUsage = 0;
  private lastDrawCalls = 0;
  private lastTriangles = 0;
  private lastGpuFrameTime = 0;
  private estimatedUsagePercent = 35;

  /** شناسایی قابلیت‌های WebGPU یا WebGL2 بدون ایجاد خطا در مرورگرهای مختلف */
  public async init(backendName = 'WebGL2'): Promise<void> {
    if (typeof navigator !== 'undefined' && 'gpu' in navigator) {
      try {
        const gpuNav = navigator as Navigator & { gpu?: GPU };
        const adapter = await gpuNav.gpu?.requestAdapter();
        if (adapter) {
          const limits = adapter.limits;
          const info = (adapter as GPUAdapter & { info?: GPUAdapterInfo }).info;
          this.gpuInfo = {
            vendor: info?.vendor || 'WebGPU Adapter',
            architecture: info?.architecture || 'Modern GPU',
            description: info?.description || 'شتاب‌دهنده WebGPU',
            backend: 'WebGPU',
            maxTextureSize: limits.maxTextureDimension2D ?? 8192,
            maxTextures: limits.maxSampledTexturesPerShaderStage ?? 16,
            maxBuffers: limits.maxStorageBuffersPerShaderStage ?? 8,
            maxDrawCalls: 4000,
            supportsRayTracing: false,
            supportsCompute: true,
          };
          return;
        }
      } catch {
        // ادامه با مسیر پشتیبان WebGL2
      }
    }

    this.gpuInfo = {
      ...this.gpuInfo,
      backend: backendName.includes('WebGPU') ? 'WebGPU' : 'WebGL2',
      description: backendName.includes('WebGPU') ? 'شتاب‌دهنده WebGPU' : 'شتاب‌دهنده WebGL2',
    };
  }

  /** به‌روزرسانی متریک‌های GPU در هر فریم */
  public update(
    renderTimeMs: number,
    drawCalls: number,
    triangles: number,
    textureMemoryMB: number,
    bufferMemoryMB: number
  ): void {
    this.lastGpuFrameTime = Math.max(0.1, renderTimeMs);
    this.lastDrawCalls = drawCalls;
    this.lastTriangles = triangles;
    this.textureMemoryUsage = textureMemoryMB;
    this.bufferMemoryUsage = bufferMemoryMB;

    // برآورد درصد بار GPU نسبت به بودجه ۸ میلی‌ثانیه رندر و تعداد مثلث‌ها
    const timeLoad = (this.lastGpuFrameTime / 12.5) * 100;
    const triLoad = (triangles / 800000) * 65;
    const targetUsage = Math.min(100, Math.max(8, timeLoad * 0.7 + triLoad * 0.3));
    this.estimatedUsagePercent = this.estimatedUsagePercent * 0.88 + targetUsage * 0.12;

    this.pushHistory(this.frameTimeHistory, this.lastGpuFrameTime);
    this.pushHistory(this.drawCallHistory, drawCalls);
    this.pushHistory(this.triangleHistory, triangles);
  }

  public getGPUInfo(): GPUInfo {
    return this.gpuInfo;
  }

  public getFrameTime(): number {
    return this.lastGpuFrameTime;
  }

  public getGPUUsage(): number {
    return this.estimatedUsagePercent;
  }

  public getDrawCalls(): number {
    return this.lastDrawCalls;
  }

  public getTriangleCount(): number {
    return this.lastTriangles;
  }

  public getTextureMemory(): number {
    return this.textureMemoryUsage;
  }

  public getBufferMemory(): number {
    return this.bufferMemoryUsage;
  }

  /** شناسایی گلوگاه احتمالی GPU */
  public getGPUBottleneck(): string | null {
    if (this.lastDrawCalls > 650) return 'فراخوانی‌های رندر بالا (Draw Calls)';
    if (this.textureMemoryUsage > 460) return 'مصرف حافظه تکسچر بالا (VRAM)';
    if (this.lastGpuFrameTime > 12.0) return 'هزینه رندر فریم بالا (Fragment/Shadow)';
    return null;
  }

  public dispose(): void {
    this.frameTimeHistory.length = 0;
    this.drawCallHistory.length = 0;
    this.triangleHistory.length = 0;
  }

  private pushHistory(arr: number[], value: number): void {
    arr.push(value);
    if (arr.length > 120) arr.shift();
  }
}
