import type { GraphicsBackend, RenderSceneData } from '@/config/types';
import type { Camera } from './Camera';

export interface SkySphereGeometry {
  readonly positions: Float32Array;
  readonly indices: Uint32Array;
  readonly indexCount: number;
}

export interface PostProcessOptions {
  readonly enabled: boolean;
  readonly bloom: boolean;
  readonly vignette: boolean;
  readonly filmGrain: boolean;
}

/**
 * کلاس پایه انتزاعی رندرر با پشتیبانی از WebGPU به عنوان اولویت اول و WebGL2 به عنوان پشتیبان
 */
export abstract class Renderer {
  protected canvas: HTMLCanvasElement | null = null;
  protected width = 1;
  protected height = 1;
  protected initialized = false;
  protected shadowQuality = 3;
  protected postOptions: PostProcessOptions = { enabled: true, bloom: true, vignette: true, filmGrain: true };

  /** تنظیم کیفیت سایه‌ها (۰ = غیرفعال، ۱ تا ۴ = کم تا فوق‌العاده) */
  public setShadowQuality(level: number): void {
    this.shadowQuality = Math.max(0, Math.min(4, Math.round(level)));
  }

  /** تنظیم زنده گزینه‌های پس‌پردازش، بلوم، حاشیه تیره و دانه فیلم */
  public setPostProcessOptions(opts: Partial<PostProcessOptions>): void {
    this.postOptions = { ...this.postOptions, ...opts };
  }

  /** فعال یا غیرفعال کردن سیستم حذف اشیاء خارج از دید (Culling) در رندرر */
  public setCullingEnabled(_enabled: boolean): void {
    // در رندررهای پشتیبان با CullingSystem بازنویسی می‌شود
  }

  /** مقداردهی اولیه رندرر روی بوم هدف */
  public abstract init(canvas: HTMLCanvasElement): Promise<boolean>;

  /** تغییر اندازه بافرهای رندر هنگام تغییر ابعاد صفحه */
  public abstract resize(width: number, height: number): void;

  /** رندر یک فریم کامل از صحنه با دوربین مشخص */
  public abstract render(scene: RenderSceneData, camera: Camera): void;

  /** آزادسازی تمام منابع GPU برای جلوگیری از نشت حافظه */
  public abstract dispose(): void;

  /** نام موتور گرافیکی فعال (WebGPU یا WebGL2) */
  public abstract getBackendName(): GraphicsBackend;

  /** تشخیص قابلیت پشتیبانی مرورگر از WebGPU */
  public static isWebGPUSupported(): boolean {
    return typeof navigator !== 'undefined' && typeof navigator.gpu !== 'undefined';
  }

  /** ساخت هندسه مشترک کره آسمان برای هر دو رندرر WebGPU و WebGL2 */
  public static buildSkySphereGeometry(radius = 1, latBands = 24, lonBands = 32): SkySphereGeometry {
    const positions: number[] = [];
    const indices: number[] = [];

    for (let lat = 0; lat <= latBands; lat++) {
      const theta = (lat * Math.PI) / latBands;
      const sinTheta = Math.sin(theta);
      const cosTheta = Math.cos(theta);
      for (let lon = 0; lon <= lonBands; lon++) {
        const phi = (lon * 2 * Math.PI) / lonBands;
        positions.push(
          radius * Math.cos(phi) * sinTheta,
          radius * cosTheta,
          radius * Math.sin(phi) * sinTheta
        );
      }
    }

    for (let lat = 0; lat < latBands; lat++) {
      for (let lon = 0; lon < lonBands; lon++) {
        const first = lat * (lonBands + 1) + lon;
        const second = first + lonBands + 1;
        indices.push(first, second, first + 1, second, second + 1, first + 1);
      }
    }

    return {
      positions: new Float32Array(positions),
      indices: new Uint32Array(indices),
      indexCount: indices.length,
    };
  }
}
