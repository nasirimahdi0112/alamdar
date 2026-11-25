import type { Vec3 } from '@/math/Vec3';

/**
 * انواع حالت‌های آب‌وهوای پویا در بازی علم‌دار
 */
export type WeatherType =
  | 'CLEAR'
  | 'CLOUDY'
  | 'RAIN_LIGHT'
  | 'RAIN_HEAVY'
  | 'STORM'
  | 'SNOW_LIGHT'
  | 'SNOW_HEAVY'
  | 'BLIZZARD'
  | 'FOG';

/** تعریف مشخصات پایه هر نوع آب‌وهوا */
export interface WeatherTypeDefinition {
  readonly name: string;
  readonly windStrength: number;
  readonly visibility: number;
  readonly moraleEffect: number;
  readonly flagEffect: number;
  readonly rainIntensity?: number;
  readonly snowIntensity?: number;
  readonly fogDensity?: number;
  readonly lightning?: boolean;
}

/** پیکربندی سراسری سیستم آب‌وهوا */
export interface WeatherConfig {
  readonly TYPES: Readonly<Record<WeatherType, WeatherTypeDefinition>>;
  readonly RAIN: {
    readonly MAX_DROPS: number;
    readonly DROP_SIZE: { readonly min: number; readonly max: number };
    readonly DROP_SPEED: { readonly min: number; readonly max: number };
    readonly SPLASH_DURATION: number;
    readonly SPLASH_RADIUS: number;
    readonly PUDDLE_FORM_TIME: number;
    readonly WETNESS_RATE: number;
    readonly DRYING_RATE: number;
  };
  readonly SNOW: {
    readonly MAX_FLAKES: number;
    readonly FLAKE_SIZE: { readonly min: number; readonly max: number };
    readonly FLAKE_SPEED: { readonly min: number; readonly max: number };
    readonly ACCUMULATION_RATE: number;
    readonly MAX_ACCUMULATION: number;
    readonly MELT_RATE: number;
    readonly SWAY_AMPLITUDE: number;
    readonly SWAY_FREQUENCY: number;
  };
  readonly STORM: {
    readonly LIGHTNING_INTERVAL: readonly [number, number];
    readonly LIGHTNING_DURATION: number;
    readonly LIGHTNING_BRIGHTNESS: number;
    readonly THUNDER_DELAY: readonly [number, number];
    readonly WIND_GUST_INTERVAL: readonly [number, number];
    readonly WIND_GUST_STRENGTH: number;
    readonly RAIN_ANGLE: number;
  };
  readonly FOG: {
    readonly DENSITY_MIN: number;
    readonly DENSITY_MAX: number;
    readonly HEIGHT_FALLOFF: number;
    readonly COLOR: readonly [number, number, number];
    readonly MOVEMENT_SPEED: number;
  };
  readonly CYCLE: {
    readonly MIN_DURATION: number;
    readonly MAX_DURATION: number;
    readonly TRANSITION_TIME: number;
    readonly NIGHT_BIAS: number;
  };
  readonly GAMEPLAY: {
    readonly SPEED_MULTIPLIER: Readonly<Record<WeatherType, number>>;
    readonly VISIBILITY_MULTIPLIER: Readonly<Record<WeatherType, number>>;
    readonly FLAG_WEIGHT_MULTIPLIER: {
      readonly DRY: number;
      readonly WET: number;
      readonly SOAKED: number;
    };
  };
}

/** ضرایب تأثیر آب‌وهوا روی گیم‌پلی */
export interface GameplayModifiers {
  readonly speedMultiplier: number;
  readonly visibilityMultiplier: number;
  readonly flagWeightMultiplier: number;
  readonly slipFactor: number;
  readonly fatigueRate: number;
  readonly moraleEffect: number;
}

/** اصلاح‌کننده رفتار جمعیت تحت تأثیر آب‌وهوا */
export interface CrowdBehaviorModifier {
  readonly moraleDeltaPerSec: number;
  readonly scatterStrength: number;
  readonly resistanceGatherBoost: number;
  readonly targetCountMultiplier: number;
  readonly weatherType: WeatherType;
}

/** پارامترهای مه حجمی برای ارسال به شیدرها */
export interface FogParameters {
  readonly density: number;
  readonly height: number;
  readonly heightFalloff: number;
  readonly color: readonly [number, number, number];
  readonly movementOffset: readonly [number, number, number];
  readonly mode: 'ground' | 'full' | 'drifting';
  readonly active: boolean;
}

/** ساختار تکسچر پروسیجرال سطحی (برف یا خیسی) */
export interface WeatherSurfaceTexture {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8Array;
  readonly canvas: HTMLCanvasElement;
  version: number;
}

/** بسته آماده رندر GPU برای تمامی افکت‌های آب‌وهوا در هر فریم */
export interface WeatherRenderBatch {
  /** بافرهای Instanced قطرات باران (8 float برای هر قطره: pos.xyz, size, vel.xyz, alpha) */
  readonly rainInstances: Float32Array;
  readonly rainCount: number;
  /** بافرهای Instanced حلقه‌های پاشش (8 float: pos.xyz, radius, ageRatio, intensity, 0, 0) */
  readonly splashInstances: Float32Array;
  readonly splashCount: number;
  /** بافرهای Instanced دانه‌های برف (8 float: pos.xyz, size, phase, rot, swayAmp, alpha) */
  readonly snowInstances: Float32Array;
  readonly snowCount: number;
  /** بافر خطوط رعد و برق (8 float برای هر راس سگمنت: pos.xyz, brightness, width, side, 0, 0) */
  readonly lightningVertices: Float32Array;
  readonly lightningVertexCount: number;
  /** بافر چاله‌های آب (8 float: pos.xyz, radius, depth, ripplePhase, wetness, 0) */
  readonly puddleInstances: Float32Array;
  readonly puddleCount: number;
  /** شدت فلش سراسری رعد و برق (0 تا 5) */
  readonly lightningFlash: number;
  /** پارامترهای مه و خیسی */
  readonly fog: FogParameters;
  readonly globalWetness: number;
  readonly snowCoverage: number;
  readonly flagWetness: number;
  readonly rainIntensity: number;
  readonly snowIntensity: number;
  readonly windVector: Vec3;
}

/** خلاصه وضعیت آب‌وهوا برای نمایش در HUD */
export interface WeatherHudSnapshot {
  readonly type: WeatherType;
  readonly name: string;
  readonly icon: string;
  readonly temperature: number;
  readonly windSpeedKmh: number;
  readonly windStrength: number;
  readonly visibilityPercent: number;
  readonly wetnessPercent: number;
  readonly snowDepthCm: number;
  readonly isTransitioning: boolean;
}

/** داده ذخیره‌سازی وضعیت آب‌وهوا در Save Game */
export interface SerializedWeatherState {
  readonly currentType: WeatherType;
  readonly nextType: WeatherType;
  readonly elapsed: number;
  readonly duration: number;
  readonly transitionProgress: number;
  readonly wetness: number;
  readonly snowDepth: number;
}
