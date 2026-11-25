import { ColorGrading } from './ColorGrading';
import { DepthOfField } from './DepthOfField';
import { FilmGrain } from './FilmGrain';
import { LensFlare } from './LensFlare';
import { MotionBlur } from './MotionBlur';
import { SlowMotion } from './SlowMotion';
import { Vignette } from './Vignette';
import type { CameraRig } from './CameraRig';
import type { CinematicPostState, ColorPreset } from './types';

/**
 * مدیر جامع افکت‌های سینمایی دوربین: عمق میدان، لنز فلر، وینیت، دانه فیلم، محو حرکتی، رنگ‌بندی و اسلوموشن
 */
export class CameraEffects {
  public readonly depthOfField: DepthOfField;
  public readonly lensFlare: LensFlare;
  public readonly vignette: Vignette;
  public readonly filmGrain: FilmGrain;
  public readonly motionBlur: MotionBlur;
  public readonly colorGrading: ColorGrading;
  public readonly slowMotion: SlowMotion;
  public readonly activeEffects: Set<string> = new Set();

  public constructor() {
    this.depthOfField = new DepthOfField();
    this.lensFlare = new LensFlare();
    this.vignette = new Vignette();
    this.filmGrain = new FilmGrain();
    this.motionBlur = new MotionBlur();
    this.colorGrading = new ColorGrading();
    this.slowMotion = new SlowMotion();
  }

  public async init(): Promise<void> {
    await Promise.all([
      this.depthOfField.init(),
      this.lensFlare.init(),
      this.vignette.init(),
      this.filmGrain.init(),
      this.motionBlur.init(),
      this.colorGrading.init(),
    ]);
    this.slowMotion.init();

    // افکت‌های پایه فعال در حالت سینمایی
    this.enableEffect('vignette');
    this.enableEffect('filmGrain');
    this.enableEffect('colorGrading');
    this.enableEffect('lensFlare');
    this.enableEffect('motionBlur');
  }

  /** به‌روزرسانی تمام افکت‌های فعال بر اساس وضعیت دوربین */
  public update(dt: number, camera: CameraRig): void {
    this.depthOfField.update(dt, camera);
    this.lensFlare.update(dt, camera);
    this.vignette.update(dt);
    this.filmGrain.update(dt);
    this.motionBlur.update(dt, camera);
    this.colorGrading.update(dt);
    this.slowMotion.update(dt);
  }

  public render(renderPass?: GPURenderPassEncoder): void {
    if (this.isEffectActive('dof')) this.depthOfField.render(renderPass);
    if (this.isEffectActive('lensFlare')) this.lensFlare.render(renderPass);
    if (this.isEffectActive('motionBlur')) this.motionBlur.render(renderPass);
    if (this.isEffectActive('colorGrading')) this.colorGrading.render(renderPass);
    if (this.isEffectActive('vignette')) this.vignette.render(renderPass);
    if (this.isEffectActive('filmGrain')) this.filmGrain.render(renderPass);
  }

  /** رندر تمام افکت‌های پس‌پردازش روی بوم کامپوزیتور سینمایی */
  public renderOverlay(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    if (this.isEffectActive('dof')) this.depthOfField.renderOverlay(ctx, width, height);
    if (this.isEffectActive('motionBlur')) this.motionBlur.renderOverlay(ctx, width, height);
    if (this.isEffectActive('lensFlare')) this.lensFlare.renderOverlay(ctx, width, height);
    if (this.isEffectActive('colorGrading')) this.colorGrading.renderOverlay(ctx, width, height);
    if (this.isEffectActive('vignette')) this.vignette.renderOverlay(ctx, width, height);
    if (this.isEffectActive('filmGrain')) this.filmGrain.renderOverlay(ctx, width, height);
  }

  public enableEffect(effectName: string): void {
    this.activeEffects.add(effectName);
    this.syncFlag(effectName, true);
  }

  public disableEffect(effectName: string): void {
    this.activeEffects.delete(effectName);
    this.syncFlag(effectName, false);
  }

  public setEffectParams(effectName: string, params: Record<string, number>): void {
    switch (effectName) {
      case 'dof':
        if (params.aperture !== undefined) this.depthOfField.setAperture(params.aperture);
        if (params.focusDistance !== undefined) this.depthOfField.setFocusDistance(params.focusDistance);
        if (params.maxBlur !== undefined) this.depthOfField.maxBlur = params.maxBlur;
        break;
      case 'lensFlare':
        if (params.intensity !== undefined) this.lensFlare.setIntensity(params.intensity);
        break;
      case 'vignette':
        if (params.intensity !== undefined) this.vignette.setIntensity(params.intensity);
        if (params.radius !== undefined) this.vignette.setRadius(params.radius);
        if (params.softness !== undefined) this.vignette.setSoftness(params.softness);
        break;
      case 'filmGrain':
        if (params.intensity !== undefined) this.filmGrain.setIntensity(params.intensity);
        if (params.size !== undefined) this.filmGrain.setSize(params.size);
        break;
      case 'motionBlur':
        if (params.intensity !== undefined) this.motionBlur.setIntensity(params.intensity);
        if (params.samples !== undefined) this.motionBlur.setSamples(params.samples);
        break;
      case 'colorGrading':
        if (params.contrast !== undefined) this.colorGrading.setContrast(params.contrast);
        if (params.saturation !== undefined) this.colorGrading.setSaturation(params.saturation);
        if (params.temperature !== undefined) this.colorGrading.setTemperature(params.temperature);
        if (params.tint !== undefined) this.colorGrading.setTint(params.tint);
        break;
      case 'slowMotion':
        if (params.factor !== undefined) {
          this.slowMotion.start(params.factor, params.duration ?? 3.5);
        }
        break;
    }
  }

  public applyColorPreset(preset: ColorPreset): void {
    this.enableEffect('colorGrading');
    this.colorGrading.applyPreset(preset);
    if (preset === 'memory') {
      this.vignette.setIntensity(0.68);
      this.filmGrain.setIntensity(0.09);
    } else if (preset === 'storm') {
      this.vignette.setIntensity(0.52);
      this.filmGrain.setIntensity(0.06);
    } else {
      this.vignette.setIntensity(0.4);
      this.filmGrain.setIntensity(0.05);
    }
  }

  public isEffectActive(effectName: string): boolean {
    return this.activeEffects.has(effectName);
  }

  /** ساخت تصویر لحظه‌ای از پارامترهای پس‌پردازش برای ارسال به رندرر WebGPU */
  public getPostState(active: boolean, letterboxRatio: number): CinematicPostState {
    return {
      active,
      vignetteIntensity: this.isEffectActive('vignette') ? this.vignette.intensity : 0,
      vignetteRadius: this.vignette.radius,
      vignetteSoftness: this.vignette.softness,
      vignetteColor: [this.vignette.color.x / 255, this.vignette.color.y / 255, this.vignette.color.z / 255],
      grainIntensity: this.isEffectActive('filmGrain') ? this.filmGrain.intensity : 0,
      grainSize: this.filmGrain.size,
      contrast: this.isEffectActive('colorGrading') ? this.colorGrading.contrast : 1,
      saturation: this.isEffectActive('colorGrading') ? this.colorGrading.saturation : 1,
      temperature: this.isEffectActive('colorGrading') ? this.colorGrading.temperature : 0,
      tint: this.isEffectActive('colorGrading') ? this.colorGrading.tint : 0,
      shadows: [this.colorGrading.shadows.x, this.colorGrading.shadows.y, this.colorGrading.shadows.z],
      highlights: [this.colorGrading.highlights.x, this.colorGrading.highlights.y, this.colorGrading.highlights.z],
      dofBlur: this.isEffectActive('dof') ? this.depthOfField.getCurrentBlur() : 0,
      dofFocusDistance: this.depthOfField.focusDistance,
      motionBlurAmount: this.isEffectActive('motionBlur') ? this.motionBlur.getCurrentAmount() : 0,
      motionBlurAngle: this.motionBlur.getMotionAngle(),
      letterboxRatio,
      timeScale: this.slowMotion.getTimeScale(),
    };
  }

  public resetToDefault(): void {
    this.depthOfField.isActive = false;
    this.activeEffects.delete('dof');
    this.slowMotion.stop();
    this.applyColorPreset('cold_night');
  }

  private syncFlag(effectName: string, active: boolean): void {
    switch (effectName) {
      case 'dof':
        this.depthOfField.isActive = active;
        break;
      case 'lensFlare':
        this.lensFlare.isActive = active;
        break;
      case 'vignette':
        this.vignette.isActive = active;
        break;
      case 'filmGrain':
        this.filmGrain.isActive = active;
        break;
      case 'motionBlur':
        this.motionBlur.isActive = active;
        break;
      case 'colorGrading':
        this.colorGrading.isActive = active;
        break;
      case 'slowMotion':
        if (!active) this.slowMotion.stop();
        break;
    }
  }

  public dispose(): void {
    this.depthOfField.dispose();
    this.lensFlare.dispose();
    this.vignette.dispose();
    this.filmGrain.dispose();
    this.motionBlur.dispose();
    this.colorGrading.dispose();
    this.slowMotion.dispose();
    this.activeEffects.clear();
  }
}
