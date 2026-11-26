import PERFORMANCE_CONFIG, { type QualityPresetName } from '@/config/performanceConfig';
import { AdaptiveQuality, type AdaptiveStatsInput } from './AdaptiveQuality';
import { DynamicResolution } from './DynamicResolution';
import { FrameLimiter } from './FrameLimiter';
import { GraphicsSettings } from './GraphicsSettings';
import { QualityPreset } from './QualityPreset';
import { ResolutionScaler } from './ResolutionScaler';
import type { GraphicsSettingKey, QualityApplyEvent } from './types';

const LEVEL_TO_PRESET: readonly QualityPresetName[] = ['minimum', 'low', 'medium', 'high', 'ultra'];

/**
 * مدیر جامع کیفیت گرافیکی: انتخاب خودکار پریست بر اساس سخت‌افزار، رزولوشن پویا، کیفیت تطبیقی و محدودکننده فریم
 */
export class QualityManager {
  public readonly presetRegistry: QualityPreset;
  public readonly settings: GraphicsSettings;
  public readonly resolutionScaler: ResolutionScaler;
  public readonly dynamicResolution: DynamicResolution;
  public readonly adaptiveQuality: AdaptiveQuality;
  public readonly frameLimiter: FrameLimiter;

  private currentPresetName: QualityPresetName = PERFORMANCE_CONFIG.QUALITY.DEFAULT_PRESET;
  private onApplyCallback: ((ev: QualityApplyEvent) => void) | null = null;
  private lastAppliedScale = 1.0;

  public constructor() {
    this.presetRegistry = new QualityPreset();
    this.settings = new GraphicsSettings();
    this.resolutionScaler = new ResolutionScaler(
      PERFORMANCE_CONFIG.QUALITY.MIN_RESOLUTION_SCALE,
      PERFORMANCE_CONFIG.QUALITY.MAX_RESOLUTION_SCALE
    );
    this.dynamicResolution = new DynamicResolution(
      PERFORMANCE_CONFIG.QUALITY.MIN_RESOLUTION_SCALE,
      PERFORMANCE_CONFIG.QUALITY.MAX_RESOLUTION_SCALE
    );
    this.adaptiveQuality = new AdaptiveQuality();
    this.frameLimiter = new FrameLimiter(PERFORMANCE_CONFIG.FRAME_RATE.TARGET_FPS);
  }

  public setOnApplyCallback(cb: (ev: QualityApplyEvent) => void): void {
    this.onApplyCallback = cb;
  }

  /** شناسایی سخت‌افزار سیستم و انتخاب خودکار مناسب‌ترین پریست کیفیت */
  public async init(): Promise<void> {
    this.dynamicResolution.init();
    this.adaptiveQuality.init();
    this.frameLimiter.init();

    const detected = this.autoDetect();
    const hasSaved = this.settings.load();
    if (!hasSaved) {
      this.setPreset(detected, false);
    } else {
      this.currentPresetName = this.presetRegistry.isValidPreset(this.settings.presetName)
        ? this.settings.presetName
        : detected;
      this.resolutionScaler.setScale(this.settings.resolution);
      this.frameLimiter.setTargetFPS(this.settings.frameLimit);
      this.emitApply();
    }
  }

  /** به‌روزرسانی کیفیت تطبیقی و رزولوشن پویا در طول اجرا */
  public update(dt: number, stats: AdaptiveStatsInput): void {
    this.dynamicResolution.update(dt, stats.frameTime);
    const effectiveScale = this.dynamicResolution.isEnabled()
      ? Math.min(this.settings.resolution, this.dynamicResolution.getScale())
      : this.settings.resolution;

    if (Math.abs(effectiveScale - this.lastAppliedScale) >= 0.03) {
      this.lastAppliedScale = effectiveScale;
      this.resolutionScaler.setScale(effectiveScale);
      this.emitApply();
    }

    const nextLevel = this.adaptiveQuality.update(dt, stats);
    if (nextLevel !== null) {
      const nextPreset = LEVEL_TO_PRESET[nextLevel] ?? 'medium';
      if (nextPreset !== this.currentPresetName) {
        this.setPreset(nextPreset, false);
      }
    }
  }

  /** تنظیم و اعمال فوری یک پریست کیفیت */
  public setPreset(preset: string, save = true): void {
    const cfg = this.presetRegistry.getPreset(preset);
    this.currentPresetName = cfg.name;
    this.settings.applyPreset(cfg);
    this.dynamicResolution.setEnabled(cfg.dynamicResolution);
    this.resolutionScaler.setScale(cfg.resolution);
    this.lastAppliedScale = cfg.resolution;
    this.adaptiveQuality.setCurrentLevel(LEVEL_TO_PRESET.indexOf(cfg.name));
    if (save) this.settings.save();
    this.emitApply();
  }

  /** جابه‌جایی چرخشی به پریست کیفیت بعدی (میانبر F2) */
  public cyclePreset(): QualityPresetName {
    const order = PERFORMANCE_CONFIG.QUALITY.PRESETS;
    const idx = order.indexOf(this.currentPresetName);
    const next = order[(idx + 1) % order.length];
    this.setPreset(next, true);
    return next;
  }

  public getPreset(): QualityPresetName {
    return this.currentPresetName;
  }

  public getPresetLabel(): string {
    return this.presetRegistry.getPreset(this.currentPresetName).labelFa;
  }

  public getSettings(): GraphicsSettings {
    return this.settings;
  }

  public setSetting(name: GraphicsSettingKey, value: number | boolean): void {
    this.settings.setSetting(name, value);
    if (name === 'resolution') {
      this.resolutionScaler.setScale(this.settings.resolution);
      this.lastAppliedScale = this.settings.resolution;
    } else if (name === 'frameLimit') {
      this.frameLimiter.setTargetFPS(this.settings.frameLimit);
    }
    this.settings.save();
    this.emitApply();
  }

  /** شناسایی خودکار سخت‌افزار مرورگر (تعداد هسته، حافظه دستگاه و پشتیبانی WebGPU) */
  public autoDetect(): QualityPresetName {
    if (!PERFORMANCE_CONFIG.QUALITY.AUTO_DETECT) {
      return this.presetRegistry.getDefault();
    }
    const cores = navigator.hardwareConcurrency ?? 4;
    const navWithMem = navigator as Navigator & { deviceMemory?: number };
    const deviceMem = navWithMem.deviceMemory ?? 8;
    const hasWebGPU = typeof navigator !== 'undefined' && 'gpu' in navigator;

    if (cores >= 12 && deviceMem >= 16 && hasWebGPU) return 'ultra';
    if (cores >= 6 && deviceMem >= 8) return 'high';
    if (cores >= 4 && deviceMem >= 4) return 'medium';
    if (cores >= 2) return 'low';
    return 'minimum';
  }

  public emitApply(): void {
    const presetCfg = this.presetRegistry.getPreset(this.currentPresetName);
    this.onApplyCallback?.({
      preset: this.currentPresetName,
      resolutionScale: this.resolutionScaler.getScale(),
      lodBias: this.settings.lodBias,
      maxCrowd: Math.round(presetCfg.maxCrowd * this.settings.crowdDensity),
      maxParticles: Math.round(presetCfg.maxParticles * this.settings.particleDensity),
      postProcessing: this.settings.postProcessing,
      frameLimit: this.settings.frameLimit,
    });
  }

  public dispose(): void {
    this.presetRegistry.dispose();
    this.settings.dispose();
    this.resolutionScaler.dispose();
    this.dynamicResolution.dispose();
    this.adaptiveQuality.dispose();
    this.frameLimiter.dispose();
    this.onApplyCallback = null;
  }
}
