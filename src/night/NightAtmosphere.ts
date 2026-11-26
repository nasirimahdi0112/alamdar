import NIGHT_CONFIG from '@/config/nightConfig';
import { MathUtils } from '@/math/MathUtils';
import type { AtmosphereState, NightPhase } from './types';

/**
 * مدیریت جو بصری شب (NightAtmosphere):
 * فاز ماه، تراکم ستاره‌ها، روشنایی محیط، نور شهر، ضریب مه و دمای رنگ در طول ۲۰۰ شب
 */
export class NightAtmosphere {
  public moonPhase = 0;
  public starDensity: number = NIGHT_CONFIG.ATMOSPHERE.STAR_DENSITY;
  public ambientLight: number = NIGHT_CONFIG.ATMOSPHERE.AMBIENT_LIGHT_BASE;
  public cityLights: number = NIGHT_CONFIG.ATMOSPHERE.CITY_LIGHT_INTENSITY;
  public fogDensity = 0.008;
  public colorTemperature = 4400;
  private skyDarkness = 0.92;
  private currentPhase: NightPhase = 'EARLY_NIGHT';

  public init(): void {
    this.moonPhase = 0;
    this.starDensity = NIGHT_CONFIG.ATMOSPHERE.STAR_DENSITY;
    this.ambientLight = NIGHT_CONFIG.ATMOSPHERE.AMBIENT_LIGHT_BASE;
    this.cityLights = NIGHT_CONFIG.ATMOSPHERE.CITY_LIGHT_INTENSITY;
    this.fogDensity = 0.008 * NIGHT_CONFIG.ATMOSPHERE.FOG_NIGHT_FACTOR;
  }

  /**
   * به‌روزرسانی نرم جو شب بر اساس شماره شب (۱ تا ۲۰۰) و فاز زمانی شب
   * شب‌های اول: تاریکی و تنش بیشتر -> شب‌های میانی: نور مقاومت -> شب ۲۰۰: نور کامل و حماسه
   */
  public update(dt: number, nightNumber: number, phase: NightPhase): void {
    this.currentPhase = phase;
    const progress200 = MathUtils.clamp((nightNumber - 1) / Math.max(1, NIGHT_CONFIG.GENERAL.TOTAL_NIGHTS - 1), 0, 1);

    // محاسبه فاز ماه (چرخه ۲۸ شبه روی ۸ فاز اصلی)
    this.moonPhase = ((nightNumber - 1) % 28) / 28;
    const moonBrightness = Math.sin(this.moonPhase * Math.PI) * 0.04;

    // تأثیر فاز زمانی شب بر نور، مه و دمای رنگ
    let phaseLight = 0;
    let phaseTemp = 4500;
    let phaseFog = 1.0;
    if (phase === 'EARLY_NIGHT') {
      phaseLight = 0.025;
      phaseTemp = 4300;
      phaseFog = 1.0;
    } else if (phase === 'MIDNIGHT') {
      phaseLight = 0.0;
      phaseTemp = 4000;
      phaseFog = 1.12;
    } else if (phase === 'LATE_NIGHT') {
      phaseLight = -0.01;
      phaseTemp = 3800;
      phaseFog = 1.25;
    } else {
      // PRE_DAWN: سپیده‌دم و امید
      phaseLight = 0.065;
      phaseTemp = 5400;
      phaseFog = 1.15;
    }

    const targetAmbient = MathUtils.clamp(
      NIGHT_CONFIG.ATMOSPHERE.AMBIENT_LIGHT_BASE + progress200 * 0.08 + moonBrightness + phaseLight,
      0.03,
      0.26
    );
    const targetCityLights = MathUtils.clamp(
      0.55 + progress200 * 0.45 + (nightNumber === 200 ? 0.15 : 0),
      0.45,
      1.15
    );
    const targetFog = 0.007 * NIGHT_CONFIG.ATMOSPHERE.FOG_NIGHT_FACTOR * phaseFog;
    const targetDarkness = MathUtils.clamp(0.95 - progress200 * 0.2 - (phase === 'PRE_DAWN' ? 0.22 : 0), 0.35, 0.96);

    const alpha = Math.min(1, dt * 1.4);
    this.ambientLight = MathUtils.lerp(this.ambientLight, targetAmbient, alpha);
    this.cityLights = MathUtils.lerp(this.cityLights, targetCityLights, alpha);
    this.fogDensity = MathUtils.lerp(this.fogDensity, targetFog, alpha);
    this.colorTemperature = MathUtils.lerp(this.colorTemperature, phaseTemp + progress200 * 500, alpha);
    this.skyDarkness = MathUtils.lerp(this.skyDarkness, targetDarkness, alpha);
  }

  public setMoonPhase(phase: number): void {
    this.moonPhase = ((phase % 1) + 1) % 1;
  }

  public setStarDensity(density: number): void {
    this.starDensity = Math.max(0, Math.round(density));
  }

  public setAmbientLight(level: number): void {
    this.ambientLight = MathUtils.clamp(level, 0.01, 1);
  }

  public setCityLights(intensity: number): void {
    this.cityLights = MathUtils.clamp(intensity, 0, 1.5);
  }

  public setFogDensity(density: number): void {
    this.fogDensity = MathUtils.clamp(density, 0, 0.2);
  }

  public getAtmosphereState(): AtmosphereState {
    return {
      moonPhase: this.moonPhase,
      starDensity: this.starDensity,
      ambientLight: this.ambientLight,
      cityLights: this.cityLights,
      fogDensity: this.fogDensity,
      colorTemperature: this.colorTemperature,
      skyDarkness: this.skyDarkness,
      phase: this.currentPhase,
    };
  }

  public dispose(): void {
    // فاقد منابع بیرونی
  }
}
