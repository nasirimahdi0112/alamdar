import { MathUtils } from '@/math/MathUtils';
import type { GraphicsSettingKey, QualitySettings } from './types';

const STORAGE_KEY = 'alamdar_graphics_settings_v11';

/**
 * نگهداری، ذخیره و بازیابی تنظیمات جزئی گرافیک و عملکرد
 */
export class GraphicsSettings {
  public presetName = 'high';
  public resolution = 1.0;
  public shadowQuality = 3;
  public shadowResolution = 2048;
  public antiAliasing = 4;
  public textureQuality = 3;
  public lodBias = 1.0;
  public crowdDensity = 0.75;
  public particleDensity = 0.75;
  public postProcessing = true;
  public bloom = true;
  public depthOfField = true;
  public motionBlur = false;
  public filmGrain = true;
  public vignette = true;
  public vsync = true;
  public frameLimit = 60;

  public applyPreset(preset: QualitySettings): void {
    this.presetName = preset.name;
    this.resolution = preset.resolution;
    this.shadowQuality = preset.shadowQuality;
    this.shadowResolution = preset.shadowResolution;
    this.antiAliasing = preset.antiAliasing;
    this.textureQuality = preset.textureQuality;
    this.lodBias = preset.lodBias;
    this.crowdDensity = preset.crowdDensity;
    this.particleDensity = preset.particleDensity;
    this.postProcessing = preset.postProcessing;
    this.bloom = preset.bloom;
    this.depthOfField = preset.depthOfField;
    this.motionBlur = preset.motionBlur;
    this.filmGrain = preset.filmGrain;
    this.vignette = preset.vignette;
  }

  public getSetting(name: GraphicsSettingKey): number | boolean {
    return this[name];
  }

  public setSetting(name: GraphicsSettingKey, value: number | boolean): void {
    switch (name) {
      case 'resolution':
        this.resolution = MathUtils.clamp(Number(value), 0.5, 1.0);
        break;
      case 'shadowQuality':
        this.shadowQuality = MathUtils.clamp(Math.round(Number(value)), 0, 4);
        this.shadowResolution = [0, 512, 1024, 2048, 4096][this.shadowQuality] ?? 1024;
        break;
      case 'shadowResolution':
        this.shadowResolution = Math.max(0, Math.round(Number(value)));
        break;
      case 'antiAliasing':
        this.antiAliasing = [0, 2, 4, 8].includes(Number(value)) ? Number(value) : 4;
        break;
      case 'textureQuality':
        this.textureQuality = MathUtils.clamp(Math.round(Number(value)), 0, 4);
        break;
      case 'lodBias':
        this.lodBias = MathUtils.clamp(Number(value), 0.35, 1.5);
        break;
      case 'crowdDensity':
        this.crowdDensity = MathUtils.clamp(Number(value), 0.1, 1.0);
        break;
      case 'particleDensity':
        this.particleDensity = MathUtils.clamp(Number(value), 0.1, 1.0);
        break;
      case 'frameLimit':
        this.frameLimit = Math.max(0, Math.min(240, Math.round(Number(value))));
        break;
      case 'postProcessing':
      case 'bloom':
      case 'depthOfField':
      case 'motionBlur':
      case 'filmGrain':
      case 'vignette':
      case 'vsync':
        this[name] = Boolean(value);
        break;
    }
  }

  public getFormattedSettings(): string {
    return [
      `رزولوشن: ${Math.round(this.resolution * 100)}٪`,
      `سایه: ${this.shadowResolution > 0 ? `${this.shadowResolution}px` : 'غیرفعال'}`,
      `ضدالیاس: ${this.antiAliasing > 0 ? `${this.antiAliasing}x` : 'غیرفعال'}`,
      `تراکم جمعیت: ${Math.round(this.crowdDensity * 100)}٪`,
      `ذرات: ${Math.round(this.particleDensity * 100)}٪`,
      `محدودیت فریم: ${this.frameLimit > 0 ? `${this.frameLimit} FPS` : 'نامحدود'}`,
    ].join(' | ');
  }

  public save(): void {
    try {
      const payload = {
        presetName: this.presetName,
        resolution: this.resolution,
        shadowQuality: this.shadowQuality,
        shadowResolution: this.shadowResolution,
        antiAliasing: this.antiAliasing,
        textureQuality: this.textureQuality,
        lodBias: this.lodBias,
        crowdDensity: this.crowdDensity,
        particleDensity: this.particleDensity,
        postProcessing: this.postProcessing,
        bloom: this.bloom,
        depthOfField: this.depthOfField,
        motionBlur: this.motionBlur,
        filmGrain: this.filmGrain,
        vignette: this.vignette,
        vsync: this.vsync,
        frameLimit: this.frameLimit,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // محیط بدون دسترسی ذخیره‌سازی محلی
    }
  }

  public load(): boolean {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw) as Partial<Record<GraphicsSettingKey | 'presetName', number | boolean | string>>;
      if (typeof parsed.presetName === 'string') this.presetName = parsed.presetName;
      const keys: readonly GraphicsSettingKey[] = [
        'resolution', 'shadowQuality', 'shadowResolution', 'antiAliasing', 'textureQuality',
        'lodBias', 'crowdDensity', 'particleDensity', 'postProcessing', 'bloom',
        'depthOfField', 'motionBlur', 'filmGrain', 'vignette', 'vsync', 'frameLimit',
      ];
      for (const k of keys) {
        const val = parsed[k];
        if (val !== undefined && typeof val !== 'string') this.setSetting(k, val);
      }
      return true;
    } catch {
      return false;
    }
  }

  public dispose(): void {
    // منبع خارجی برای آزادسازی ندارد
  }
}
