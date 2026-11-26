import type { AudioManager } from '@/audio/AudioManager';
import WEATHER_CONFIG from '@/config/weatherConfig';
import { MathUtils } from '@/math/MathUtils';
import type { Vec3 } from '@/math/Vec3';
import type { Camera } from '@/renderer/Camera';
import { FogSystem } from './FogSystem';
import { PuddleSystem } from './PuddleSystem';
import { RainSystem } from './RainSystem';
import { SnowSystem } from './SnowSystem';
import { StormSystem } from './StormSystem';
import type {
  SerializedWeatherState,
  WeatherHudSnapshot,
  WeatherRenderBatch,
  WeatherType,
} from './types';
import { WeatherCycle } from './WeatherCycle';
import { WeatherEffects } from './WeatherEffects';
import { WeatherState } from './WeatherState';
import { WeatherSystem } from './WeatherSystem';
import { WetSurfaces } from './WetSurfaces';
import { WindSystem } from './WindSystem';

const WEATHER_SAVE_KEY = 'alamdar_weather_state_v1';

const WEATHER_ICONS: Readonly<Record<WeatherType, string>> = {
  CLEAR: '🌙',
  CLOUDY: '☁️',
  RAIN_LIGHT: '🌦️',
  RAIN_HEAVY: '🌧️',
  STORM: '⛈️',
  SNOW_LIGHT: '🌨️',
  SNOW_HEAVY: '❄️',
  BLIZZARD: '🌬️',
  FOG: '🌫️',
};

const CYCLE_ORDER: readonly WeatherType[] = [
  'CLEAR',
  'CLOUDY',
  'RAIN_LIGHT',
  'RAIN_HEAVY',
  'STORM',
  'SNOW_LIGHT',
  'SNOW_HEAVY',
  'BLIZZARD',
  'FOG',
];

/**
 * مدیر مرکزی سیستم آب‌وهوای پویا: هماهنگ‌سازی چرخه، باران، برف، طوفان، مه، باد، چاله‌ها، خیسی و گیم‌پلی
 */
export class WeatherManager {
  public readonly weatherSystem: WeatherSystem;
  public readonly rainSystem: RainSystem;
  public readonly snowSystem: SnowSystem;
  public readonly stormSystem: StormSystem;
  public readonly fogSystem: FogSystem;
  public readonly windSystem: WindSystem;
  public readonly puddleSystem: PuddleSystem;
  public readonly wetSurfaces: WetSurfaces;
  public readonly weatherCycle: WeatherCycle;
  public readonly effects: WeatherEffects;

  public currentState: WeatherState;
  public targetState: WeatherState;
  public transitionProgress = 1;

  private readonly camera: Camera;
  private readonly audioManager: AudioManager | null;
  private flagWetness = 0;
  private saveTimer = 0;
  private initialized = false;
  private onWeatherChanged: ((state: WeatherState) => void) | null = null;

  public constructor(camera: Camera, audioManager: AudioManager | null = null) {
    this.camera = camera;
    this.audioManager = audioManager;

    this.weatherSystem = new WeatherSystem();
    this.rainSystem = new RainSystem(WEATHER_CONFIG.RAIN.MAX_DROPS);
    this.snowSystem = new SnowSystem(WEATHER_CONFIG.SNOW.MAX_FLAKES);
    this.stormSystem = new StormSystem(this.rainSystem, this.audioManager);
    this.fogSystem = new FogSystem();
    this.windSystem = new WindSystem();
    this.puddleSystem = new PuddleSystem(72);
    this.wetSurfaces = new WetSurfaces(400, 64);
    this.weatherCycle = new WeatherCycle();
    this.effects = new WeatherEffects(this);

    this.stormSystem.bindWindSystem(this.windSystem);
    this.currentState = this.weatherSystem.activeState;
    this.targetState = this.weatherSystem.targetState;
  }

  public setOnWeatherChanged(cb: (state: WeatherState) => void): void {
    this.onWeatherChanged = cb;
  }

  /** مقداردهی اولیه تمام زیرسیستم‌ها و شروع با آب‌وهوای صاف (با پشتیبانی از بازیابی ذخیره) */
  public async init(): Promise<void> {
    if (this.initialized) return;

    this.weatherSystem.init('CLEAR');
    this.rainSystem.init();
    this.snowSystem.init();
    this.stormSystem.init();
    this.fogSystem.init();
    this.windSystem.init();
    this.puddleSystem.init();
    this.wetSurfaces.init();
    this.weatherCycle.init();

    this.weatherCycle.setCallbacks(
      (_from, to) => {
        this.weatherSystem.beginTransition(to);
        this.targetState = this.weatherSystem.targetState;
      },
      (completed) => {
        this.weatherSystem.setImmediate(completed);
        this.currentState = this.weatherSystem.activeState;
        this.targetState = this.weatherSystem.targetState;
        this.onWeatherChanged?.(this.currentState);
        this.saveState();
      }
    );

    // شروع پیش‌فرض با آب‌وهوای صاف (بارگذاری وضعیت ذخیره فقط در صورت درخواست صریح)
    this.setWeather('CLEAR', true);
    this.initialized = true;
  }

  /** به‌روزرسانی کامل چرخه آب‌وهوا، انتقال نرم، تمام زیرسیستم‌ها، صدا و ضرایب گیم‌پلی */
  public update(dt: number): void {
    if (!this.initialized) return;

    this.weatherCycle.update(dt);
    this.transitionProgress = this.weatherCycle.getTransitionProgress();

    const globalWetness = this.wetSurfaces.getGlobalWetness();
    this.currentState = this.weatherSystem.update(dt, this.transitionProgress, globalWetness);
    this.targetState = this.weatherSystem.targetState;

    // همگام‌سازی باد پایه و محاسبه بردار مؤثر باد همراه با وزش‌ها
    this.windSystem.setBaseWind(this.currentState.windDirection, this.currentState.windStrength);
    this.windSystem.update(dt);
    const windVec = this.windSystem.getWindVector(this.camera.position);

    // به‌روزرسانی زیرسیستم‌های باران، برف، طوفان، مه، چاله‌ها و سطوح خیس
    this.rainSystem.setIntensity(this.currentState.rainIntensity);
    this.rainSystem.update(dt, windVec, this.camera.position);

    this.snowSystem.setIntensity(this.currentState.snowIntensity);
    this.snowSystem.update(dt, windVec, this.camera.position, this.currentState.temperature);

    const stormIntensity = this.currentState.lightningActive
      ? Math.max(0.45, this.currentState.rainIntensity)
      : 0;
    this.stormSystem.setIntensity(stormIntensity);
    this.stormSystem.update(dt, this.camera.position);

    this.fogSystem.setDensity(this.currentState.fogDensity);
    this.fogSystem.update(dt, windVec);

    this.wetSurfaces.update(dt, this.currentState.rainIntensity, this.currentState.temperature);
    this.puddleSystem.update(dt, this.currentState.rainIntensity, this.camera.position);

    // همگام‌سازی شدت صداهای پروسیجرال آب‌وهوا
    if (this.audioManager) {
      const stormWindRatio = MathUtils.clamp((this.windSystem.getWindStrength() - 3.5) / 6.0, 0, 1);
      const muffleAmount = MathUtils.clamp(
        this.currentState.snowIntensity * 0.55 + (this.currentState.type === 'BLIZZARD' ? 0.3 : 0),
        0,
        0.75
      );
      this.audioManager.updateWeatherAudio(
        dt,
        this.currentState.rainIntensity,
        this.currentState.snowIntensity,
        stormWindRatio,
        muffleAmount
      );
    }

    this.effects.update(dt);

    // ذخیره خودکار وضعیت آب‌وهوا هر ۱۵ ثانیه در Save Game
    this.saveTimer += dt;
    if (this.saveTimer >= 15) {
      this.saveTimer = 0;
      this.saveState();
    }
  }

  /** رندر آب‌وهوا از طریق Encoder یا آماده‌سازی بسته GPU */
  public render(_renderPass?: GPURenderPassEncoder, _camera?: Camera): void {
    // بسته داده‌های Instanced از طریق getRenderBatch() به WebGPUWeatherPass و WebGL2WeatherPass ارسال می‌شود
  }

  /** تغییر وضعیت آب‌وهوا (با انتقال نرم یا فوری) */
  public setWeather(type: WeatherType, immediate = false): void {
    this.weatherCycle.forceWeather(type, immediate);
    if (immediate) {
      this.weatherSystem.setImmediate(type);
      this.currentState = this.weatherSystem.activeState;
      this.targetState = this.weatherSystem.targetState;
      this.transitionProgress = 1;
      if (type === 'RAIN_HEAVY' || type === 'STORM') {
        this.wetSurfaces.setUniformWetness(0.55);
      } else if (type === 'CLEAR') {
        this.wetSurfaces.setUniformWetness(0);
      }
    } else {
      this.weatherSystem.beginTransition(type);
      this.targetState = this.weatherSystem.targetState;
      this.transitionProgress = 0;
    }
    this.onWeatherChanged?.(this.currentState);
    this.saveState();
  }

  /** چرخش به وضعیت آب‌وهوایی بعدی */
  public cycleWeather(): WeatherType {
    const idx = CYCLE_ORDER.indexOf(this.currentState.type);
    const next = CYCLE_ORDER[(idx + 1) % CYCLE_ORDER.length];
    this.setWeather(next, false);
    return next;
  }

  /** اعمال سقف ذرات گرافیکی بر تعداد قطرات باران و دانه‌های برف فعال */
  public setParticleBudget(maxParticles: number): void {
    const ratio = MathUtils.clamp(maxParticles / 50000, 0.08, 1.0);
    this.rainSystem.drops.setRenderCap(Math.round(14000 * ratio));
    this.snowSystem.flakes.setRenderCap(Math.round(10000 * ratio));
  }

  public setFlagWetness(wetness: number): void {
    this.flagWetness = MathUtils.clamp(wetness, 0, 1);
  }

  /** اعمال کامل آب‌وهوا، سرعت و جهت باد تعیین‌شده توسط مرحله فعلی */
  public setStageEnvironment(
    type: WeatherType,
    windDirection: Vec3,
    windStrength: number,
    immediate = false
  ): void {
    this.weatherCycle.setStageLocked(true);
    this.setWeather(type, immediate);
    this.setManualWind(windDirection, windStrength);
  }

  /** همگام‌سازی سرعت و جهت باد با وضعیت فعلی و سیستم باد */
  public setManualWind(direction: Vec3, strength: number): void {
    this.weatherSystem.activeState.windDirection.copy(direction).normalize();
    this.weatherSystem.activeState.windStrength = strength;
    this.weatherSystem.fromState.windDirection.copy(direction).normalize();
    this.weatherSystem.fromState.windStrength = strength;
    this.weatherSystem.targetState.windDirection.copy(direction).normalize();
    this.weatherSystem.targetState.windStrength = strength;
    this.windSystem.setBaseWind(direction, strength);
  }

  public getCurrentWeather(): WeatherState {
    return this.currentState;
  }

  public getWeatherType(): WeatherType {
    return this.currentState.type;
  }

  public isRaining(): boolean {
    return this.currentState.type === 'RAIN_LIGHT' || this.currentState.type === 'RAIN_HEAVY' || this.currentState.type === 'STORM';
  }

  public isStorming(): boolean {
    return this.currentState.type === 'STORM';
  }

  public getWindStrength(): number {
    return this.windSystem.getWindStrength();
  }

  public getWindDirection(): Vec3 {
    return this.windSystem.getWindDirection();
  }

  public getVisibility(): number {
    return this.currentState.visibility;
  }

  public getMoraleEffect(): number {
    return WEATHER_CONFIG.TYPES[this.currentState.type].moraleEffect;
  }

  public getEffectiveFogDensity(): number {
    return this.weatherSystem.getEffectiveFogDensity();
  }

  /** بسته‌بندی کامل داده‌های Instanced باران، پاشش، برف، رعد و برق، چاله‌ها و مه برای GPU */
  public getRenderBatch(): WeatherRenderBatch {
    const rain = this.rainSystem.packRenderData(this.camera);
    const snow = this.snowSystem.packRenderData(this.camera);
    const bolt = this.stormSystem.lightning.packGeometry();
    const globalWetness = this.wetSurfaces.getGlobalWetness();
    const puddles = this.puddleSystem.packInstances(globalWetness);

    return {
      rainInstances: rain.rainInstances,
      rainCount: rain.rainCount,
      splashInstances: rain.splashInstances,
      splashCount: rain.splashCount,
      snowInstances: snow.snowInstances,
      snowCount: snow.snowCount,
      lightningVertices: bolt.vertices,
      lightningVertexCount: bolt.vertexCount,
      puddleInstances: puddles.data,
      puddleCount: puddles.count,
      lightningFlash: this.stormSystem.getLightningFlash(),
      fog: this.fogSystem.getFogParams(),
      globalWetness,
      snowCoverage: this.snowSystem.accumulation.getAverageCoverage(),
      flagWetness: this.flagWetness,
      rainIntensity: this.currentState.rainIntensity,
      snowIntensity: this.currentState.snowIntensity,
      windVector: this.windSystem.getWindVector(this.camera.position),
    };
  }

  /** خلاصه لحظه‌ای آب‌وهوا برای نمایش در HUD */
  public getHudSnapshot(): WeatherHudSnapshot {
    const def = WEATHER_CONFIG.TYPES[this.currentState.type];
    const windStr = this.windSystem.getWindStrength();
    return {
      type: this.currentState.type,
      name: def.name,
      icon: WEATHER_ICONS[this.currentState.type],
      temperature: Math.round(this.currentState.temperature),
      windSpeedKmh: Math.round(windStr * 6.5),
      windStrength: windStr,
      visibilityPercent: Math.round(this.currentState.visibility * 100),
      wetnessPercent: Math.round(this.wetSurfaces.getGlobalWetness() * 100),
      snowDepthCm: Math.round(this.snowSystem.accumulation.getAverageDepth() * 100),
      isTransitioning: this.weatherCycle.isTransitioning(),
    };
  }

  /** ذخیره وضعیت آب‌وهوا در حافظه محلی Save Game */
  public saveState(): void {
    try {
      const payload: SerializedWeatherState = {
        currentType: this.weatherCycle.getCurrentType(),
        nextType: this.weatherCycle.getTargetType(),
        elapsed: this.weatherCycle.elapsed,
        duration: this.weatherCycle.duration,
        transitionProgress: this.weatherCycle.getTransitionProgress(),
        wetness: this.wetSurfaces.getGlobalWetness(),
        snowDepth: this.snowSystem.accumulation.getAverageDepth(),
      };
      window.localStorage.setItem(WEATHER_SAVE_KEY, JSON.stringify(payload));
    } catch {
      // در صورت محدودیت مرورگر ذخیره نادیده گرفته می‌شود
    }
  }

  /** بازیابی وضعیت ذخیره‌شده آب‌وهوا در صورت نیاز */
  public loadSavedState(): boolean {
    try {
      const raw = window.localStorage.getItem(WEATHER_SAVE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw) as Partial<SerializedWeatherState>;
      if (!parsed.currentType || !(parsed.currentType in WEATHER_CONFIG.TYPES)) return false;
      const nextType = parsed.nextType && parsed.nextType in WEATHER_CONFIG.TYPES ? parsed.nextType : parsed.currentType;
      this.weatherCycle.restoreState(
        parsed.currentType,
        nextType,
        parsed.elapsed ?? 0,
        parsed.duration ?? WEATHER_CONFIG.CYCLE.MIN_DURATION,
        parsed.transitionProgress ?? 1
      );
      this.weatherSystem.setImmediate(parsed.currentType);
      if (parsed.wetness !== undefined) this.wetSurfaces.setUniformWetness(parsed.wetness);
      if (parsed.snowDepth !== undefined) this.snowSystem.accumulation.setUniformDepth(parsed.snowDepth);
      return true;
    } catch {
      return false;
    }
  }

  public dispose(): void {
    this.saveState();
    this.rainSystem.dispose();
    this.snowSystem.dispose();
    this.stormSystem.dispose();
    this.fogSystem.dispose();
    this.windSystem.dispose();
    this.puddleSystem.dispose();
    this.wetSurfaces.dispose();
    this.weatherCycle.dispose();
    this.weatherSystem.dispose();
    this.initialized = false;
  }
}
