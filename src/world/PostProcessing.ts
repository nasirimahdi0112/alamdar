import { BloomPass } from '@/renderer/BloomPass';
import type { PostProcessOptions, Renderer } from '@/renderer/Renderer';
import { TonemapPass } from '@/renderer/TonemapPass';

/**
 * خط لوله پس‌پردازش صحنه شب: هماهنگ‌سازی BloomPass و TonemapPass (ACES، Color Grading، Vignette، Grain)
 */
export class PostProcessing {
  public readonly renderer: Renderer;
  public readonly bloomPass: BloomPass;
  public readonly tonemapPass: TonemapPass;

  private device: GPUDevice | null = null;
  private width = 1;
  private height = 1;
  private initialized = false;
  private postEnabled = true;
  private bloomEnabled = true;

  public constructor(renderer: Renderer) {
    this.renderer = renderer;
    this.bloomPass = new BloomPass();
    this.tonemapPass = new TonemapPass();
  }

  /** اعمال زنده تنظیمات پس‌پردازش، بلوم، حاشیه تیره و دانه فیلم */
  public setOptions(opts: PostProcessOptions): void {
    this.postEnabled = opts.enabled;
    this.bloomEnabled = opts.enabled && opts.bloom;
    this.tonemapPass.bloomIntensity = this.bloomEnabled ? 0.5 : 0;
    this.tonemapPass.vignetteIntensity = opts.enabled && opts.vignette ? 0.58 : 0;
    this.tonemapPass.grainIntensity = opts.enabled && opts.filmGrain ? 0.018 : 0;
  }

  /** مقداردهی اولیه تکسچرهای پس‌پردازش بر اساس ابعاد نمایشگر و دستگاه WebGPU */
  public init(
    width: number,
    height: number,
    device?: GPUDevice,
    sceneFormat: GPUTextureFormat = 'rgba8unorm',
    outputFormat: GPUTextureFormat = 'bgra8unorm'
  ): void {
    this.width = Math.max(1, Math.floor(width));
    this.height = Math.max(1, Math.floor(height));

    if (!device) {
      return;
    }

    this.device = device;
    this.bloomPass.init(device, this.width, this.height, sceneFormat);
    this.tonemapPass.init(device, outputFormat);
    this.initialized = true;
  }

  /** همگام‌سازی ابعاد بافرهای پس‌پردازش هنگام تغییر اندازه پنجره */
  public resize(width: number, height: number): void {
    this.width = Math.max(1, Math.floor(width));
    this.height = Math.max(1, Math.floor(height));
    if (this.initialized) {
      this.bloomPass.resize(this.width, this.height);
    }
  }

  /**
   * اجرای پس‌پردازش روی تکسچر صحنه (برای WebGPU) و خروجی روی swapchain یا تکسچر هدف
   */
  public render(
    inputTexture: GPUTexture,
    encoder?: GPUCommandEncoder,
    outputView?: GPUTextureView,
    elapsedTime = 0,
    lightningFlash = 0,
    fogHalo = 0,
    cinematicPost?: import('@/cinematic/types').CinematicPostState | null
  ): GPUTexture {
    if (!this.initialized || !this.device || !encoder || !outputView) {
      return inputTexture;
    }

    const bloomTex = this.postEnabled && this.bloomEnabled ? this.bloomPass.execute(encoder, inputTexture) : inputTexture;
    if (bloomTex) {
      this.tonemapPass.execute(encoder, inputTexture, bloomTex, outputView, elapsedTime, lightningFlash, fogHalo, cinematicPost);
    }
    return inputTexture;
  }

  public isReady(): boolean {
    return this.initialized;
  }

  public dispose(): void {
    this.bloomPass.dispose();
    this.tonemapPass.dispose();
    this.initialized = false;
    this.device = null;
  }
}
