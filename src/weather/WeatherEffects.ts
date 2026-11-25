import type { Character } from '@/character/Character';
import type { CrowdManager } from '@/crowd/CrowdManager';
import type { Flag } from '@/entities/Flag';
import { MathUtils } from '@/math/MathUtils';
import type { CrowdBehaviorModifier } from './types';
import type { WeatherManager } from './WeatherManager';

/**
 * اعمال کامل تأثیرات آب‌وهوا بر گیم‌پلی: کاراکتر، فیزیک و سنگینی پرچم، روحیه و رفتار جمعیت و دید
 */
export class WeatherEffects {
  private readonly weatherManager: WeatherManager;
  private cachedSpeedMult = 1.0;
  private cachedVisibilityMult = 1.0;
  private cachedFlagWeightMult = 1.0;
  private cachedMoraleEffect = 0;

  public constructor(weatherManager: WeatherManager) {
    this.weatherManager = weatherManager;
  }

  /** به‌روزرسانی کش ضرایب گیم‌پلی در هر فریم */
  public update(_dt: number): void {
    const state = this.weatherManager.getCurrentWeather();
    const mods = state.getGameplayModifiers();

    // کاهش اضافی سرعت در برف عمیق انباشته‌شده روی زمین
    const avgSnow = this.weatherManager.snowSystem.accumulation.getAverageCoverage();
    const snowDrag = 1.0 - avgSnow * 0.22;

    this.cachedSpeedMult = MathUtils.clamp(mods.speedMultiplier * snowDrag, 0.32, 1.0);
    this.cachedVisibilityMult = mods.visibilityMultiplier;
    this.cachedFlagWeightMult = mods.flagWeightMultiplier;
    this.cachedMoraleEffect = mods.moraleEffect;
  }

  public getSpeedMultiplier(): number {
    return this.cachedSpeedMult;
  }

  public getVisibilityMultiplier(): number {
    return this.cachedVisibilityMult;
  }

  public getFlagWeightMultiplier(): number {
    return this.cachedFlagWeightMult;
  }

  public getMoraleEffect(): number {
    return this.cachedMoraleEffect;
  }

  /** محاسبه اصلاح‌کننده رفتار جمعیت بر اساس نوع آب‌وهوا (تجمع مقاومتی در باران، پراکندگی در طوفان و کولاک) */
  public getCrowdBehaviorModifier(): CrowdBehaviorModifier {
    const state = this.weatherManager.getCurrentWeather();
    const type = state.type;

    let scatterStrength = 0;
    let resistanceGatherBoost = 0;
    let targetCountMultiplier = 1.0;

    if (type === 'STORM') {
      scatterStrength = 0.75;
      targetCountMultiplier = 0.72;
    } else if (type === 'BLIZZARD') {
      scatterStrength = 0.85;
      targetCountMultiplier = 0.55;
    } else if (type === 'RAIN_LIGHT' || type === 'RAIN_HEAVY') {
      // تجمع در باران به عنوان نماد مقاومت کنار پرچم
      resistanceGatherBoost = type === 'RAIN_HEAVY' ? 0.65 : 0.4;
      targetCountMultiplier = 0.92;
    } else if (type === 'SNOW_HEAVY') {
      scatterStrength = 0.28;
      targetCountMultiplier = 0.78;
    }

    return {
      moraleDeltaPerSec: this.cachedMoraleEffect * 0.045,
      scatterStrength,
      resistanceGatherBoost,
      targetCountMultiplier,
      weatherType: type,
    };
  }

  /** اعمال تأثیرات آب‌وهوا بر کاراکتر: کاهش سرعت، لغزندگی، خستگی در طوفان و رد پا در برف */
  public applyToCharacter(character: Character, dt = 1 / 60): void {
    const state = this.weatherManager.getCurrentWeather();
    const mods = state.getGameplayModifiers();
    const localWet = this.weatherManager.wetSurfaces.getWetness(character.position);
    const localSnow = this.weatherManager.snowSystem.accumulation.getHeight(character.position);

    const snowSlow = 1.0 - MathUtils.clamp(localSnow / 0.3, 0, 1) * 0.28;
    character.setWeatherModifiers(
      MathUtils.clamp(this.cachedSpeedMult * snowSlow, 0.32, 1.0),
      MathUtils.clamp(Math.max(mods.slipFactor, localWet * 0.7), 0, 0.85),
      mods.fatigueRate
    );

    // ایجاد رد پا روی نقشه انباشت برف هنگام حرکت
    const speed = Math.hypot(character.velocity.x, character.velocity.z);
    if (localSnow > 0.01 && speed > 0.45 && character.onGround) {
      this.weatherManager.snowSystem.accumulation.imprintFootstep(character.position);
    }

    // مصرف تدریجی استامینا در طوفان و کولاک هنگام حرکت
    if (mods.fatigueRate > 1.3 && speed > 0.5) {
      character.useStamina((mods.fatigueRate - 1.0) * 3.8 * dt);
    }
  }

  /** اعمال تأثیرات باد، باران و برف بر پرچم ایران (خیسی، سنگینی پارچه و تکان شدید طوفان) */
  public applyToFlag(flag: Flag, dt = 1 / 60): void {
    const state = this.weatherManager.getCurrentWeather();
    const windStr = this.weatherManager.getWindStrength();
    const windDir = this.weatherManager.getWindDirection();

    // نگاشت کالیبره‌شده سرعت باد جوی به نیروی پارچه تا در هوای صاف پرچم افتاده نشود و در طوفان شدید بتازد
    const clothWind = MathUtils.clamp(1.75 + windStr * 1.15, 1.4, 13.5);
    flag.updateWetness(dt, state.rainIntensity, state.snowIntensity, state.temperature);
    flag.cloth.setWindDirection(windDir);
    flag.cloth.setWindStrength(clothWind);
    flag.cloth.setWetness(flag.wetness);
  }

  /** اعمال تأثیرات روحیه، پراکندگی طوفانی و تجمع مقاومتی باران بر جمعیت */
  public applyToCrowd(crowdManager: CrowdManager, dt = 1 / 60): void {
    crowdManager.applyWeatherEffect(this.getCrowdBehaviorModifier(), dt);
  }
}
