import PERFORMANCE_CONFIG, { type QualityPresetName } from '@/config/performanceConfig';
import type { QualitySettings } from './types';

/**
 * تعریف پنج پریست استاندارد کیفیت گرافیکی:
 * Ultra (بسیار بالا)، High (بالا)، Medium (متوسط)، Low (پایین)، Minimum (حداقل)
 */
export class QualityPreset {
  private readonly presets: Map<QualityPresetName, QualitySettings> = new Map();

  public constructor() {
    this.presets.set('ultra', {
      name: 'ultra',
      labelFa: 'فوق‌العاده (Ultra)',
      resolution: 1.0,
      shadowQuality: 4,
      shadowResolution: 4096,
      antiAliasing: 8,
      textureQuality: 4,
      textureResolution: 4096,
      lodBias: 1.25,
      crowdDensity: 1.0,
      maxCrowd: 10000,
      particleDensity: 1.0,
      maxParticles: 100000,
      postProcessing: true,
      bloom: true,
      depthOfField: true,
      motionBlur: true,
      filmGrain: true,
      vignette: true,
      dynamicResolution: false,
    });

    this.presets.set('high', {
      name: 'high',
      labelFa: 'بالا (High)',
      resolution: 1.0,
      shadowQuality: 3,
      shadowResolution: 2048,
      antiAliasing: 4,
      textureQuality: 3,
      textureResolution: 2048,
      lodBias: 1.0,
      crowdDensity: 0.75,
      maxCrowd: 5000,
      particleDensity: 0.75,
      maxParticles: 50000,
      postProcessing: true,
      bloom: true,
      depthOfField: true,
      motionBlur: false,
      filmGrain: true,
      vignette: true,
      dynamicResolution: true,
    });

    this.presets.set('medium', {
      name: 'medium',
      labelFa: 'متوسط (Medium)',
      resolution: 1.0,
      shadowQuality: 2,
      shadowResolution: 1024,
      antiAliasing: 2,
      textureQuality: 2,
      textureResolution: 1024,
      lodBias: 0.85,
      crowdDensity: 0.5,
      maxCrowd: 2000,
      particleDensity: 0.5,
      maxParticles: 25000,
      postProcessing: true,
      bloom: true,
      depthOfField: false,
      motionBlur: false,
      filmGrain: false,
      vignette: true,
      dynamicResolution: true,
    });

    this.presets.set('low', {
      name: 'low',
      labelFa: 'پایین (Low)',
      resolution: 0.75,
      shadowQuality: 1,
      shadowResolution: 512,
      antiAliasing: 0,
      textureQuality: 1,
      textureResolution: 512,
      lodBias: 0.65,
      crowdDensity: 0.3,
      maxCrowd: 1000,
      particleDensity: 0.25,
      maxParticles: 10000,
      postProcessing: true,
      bloom: false,
      depthOfField: false,
      motionBlur: false,
      filmGrain: false,
      vignette: true,
      dynamicResolution: true,
    });

    this.presets.set('minimum', {
      name: 'minimum',
      labelFa: 'حداقل (Minimum)',
      resolution: 0.5,
      shadowQuality: 0,
      shadowResolution: 0,
      antiAliasing: 0,
      textureQuality: 0,
      textureResolution: 256,
      lodBias: 0.45,
      crowdDensity: 0.15,
      maxCrowd: 500,
      particleDensity: 0.1,
      maxParticles: 5000,
      postProcessing: false,
      bloom: false,
      depthOfField: false,
      motionBlur: false,
      filmGrain: false,
      vignette: false,
      dynamicResolution: true,
    });
  }

  public getPreset(name: string): QualitySettings {
    const normalized = name.toLowerCase() as QualityPresetName;
    return this.presets.get(normalized) ?? this.presets.get(this.getDefault())!;
  }

  public getAllPresets(): Map<QualityPresetName, QualitySettings> {
    return new Map(this.presets);
  }

  public getDefault(): QualityPresetName {
    return PERFORMANCE_CONFIG.QUALITY.DEFAULT_PRESET;
  }

  public isValidPreset(name: string): name is QualityPresetName {
    return this.presets.has(name.toLowerCase() as QualityPresetName);
  }

  public dispose(): void {
    this.presets.clear();
  }
}
