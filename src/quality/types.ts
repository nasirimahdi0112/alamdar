import type { QualityPresetName } from '@/config/performanceConfig';

/** مقادیر کامل یک پریست کیفیت گرافیکی */
export interface QualitySettings {
  readonly name: QualityPresetName;
  readonly labelFa: string;
  readonly resolution: number;
  readonly shadowQuality: number;
  readonly shadowResolution: number;
  readonly antiAliasing: number;
  readonly textureQuality: number;
  readonly textureResolution: number;
  readonly lodBias: number;
  readonly crowdDensity: number;
  readonly maxCrowd: number;
  readonly particleDensity: number;
  readonly maxParticles: number;
  readonly postProcessing: boolean;
  readonly bloom: boolean;
  readonly depthOfField: boolean;
  readonly motionBlur: boolean;
  readonly filmGrain: boolean;
  readonly vignette: boolean;
  readonly dynamicResolution: boolean;
}

/** نمونه عملکرد برای سیستم کیفیت تطبیقی */
export interface PerformanceSample {
  readonly timestamp: number;
  readonly fps: number;
  readonly frameTime: number;
}

/** نام کلیدهای قابل تنظیم در GraphicsSettings */
export type GraphicsSettingKey =
  | 'resolution'
  | 'shadowQuality'
  | 'shadowResolution'
  | 'antiAliasing'
  | 'textureQuality'
  | 'lodBias'
  | 'crowdDensity'
  | 'particleDensity'
  | 'postProcessing'
  | 'bloom'
  | 'depthOfField'
  | 'motionBlur'
  | 'filmGrain'
  | 'vignette'
  | 'vsync'
  | 'frameLimit';

/** رویداد اعمال تغییر کیفیت روی موتور بازی */
export interface QualityApplyEvent {
  readonly preset: QualityPresetName;
  readonly resolutionScale: number;
  readonly lodBias: number;
  readonly maxCrowd: number;
  readonly maxParticles: number;
  readonly postProcessing: boolean;
  readonly frameLimit: number;
}
