import type { WeatherConfig } from '@/weather/types';

/**
 * پیکربندی کامل سیستم آب‌وهوای پویا شامل انواع آب‌وهوا، باران، برف، طوفان، مه، چرخه و تأثیرات گیم‌پلی
 */
const WEATHER_CONFIG: WeatherConfig = {
  // انواع آب‌وهوا
  TYPES: {
    CLEAR: {
      name: 'صاف',
      windStrength: 1.0,
      visibility: 1.0,
      moraleEffect: 0,
      flagEffect: 0,
    },
    CLOUDY: {
      name: 'ابری',
      windStrength: 1.5,
      visibility: 0.9,
      moraleEffect: -1,
      flagEffect: 0.1,
    },
    RAIN_LIGHT: {
      name: 'باران ملایم',
      windStrength: 2.0,
      visibility: 0.7,
      moraleEffect: -3,
      flagEffect: 0.3,
      rainIntensity: 0.3,
    },
    RAIN_HEAVY: {
      name: 'باران شدید',
      windStrength: 4.0,
      visibility: 0.5,
      moraleEffect: -8,
      flagEffect: 0.6,
      rainIntensity: 0.8,
    },
    STORM: {
      name: 'طوفان',
      windStrength: 8.0,
      visibility: 0.3,
      moraleEffect: -15,
      flagEffect: 1.0,
      rainIntensity: 1.0,
      lightning: true,
    },
    SNOW_LIGHT: {
      name: 'برف ملایم',
      windStrength: 1.5,
      visibility: 0.8,
      moraleEffect: -2,
      flagEffect: 0.2,
      snowIntensity: 0.3,
    },
    SNOW_HEAVY: {
      name: 'برف شدید',
      windStrength: 3.0,
      visibility: 0.5,
      moraleEffect: -10,
      flagEffect: 0.5,
      snowIntensity: 0.9,
    },
    BLIZZARD: {
      name: 'کولاک',
      windStrength: 7.0,
      visibility: 0.2,
      moraleEffect: -20,
      flagEffect: 0.9,
      snowIntensity: 1.0,
    },
    FOG: {
      name: 'مه',
      windStrength: 0.5,
      visibility: 0.4,
      moraleEffect: -5,
      flagEffect: 0,
      fogDensity: 0.8,
    },
  },

  // تنظیمات باران
  RAIN: {
    MAX_DROPS: 50000,
    DROP_SIZE: { min: 0.02, max: 0.05 },
    DROP_SPEED: { min: 8, max: 12 },
    SPLASH_DURATION: 0.3,
    SPLASH_RADIUS: 0.1,
    PUDDLE_FORM_TIME: 30,
    WETNESS_RATE: 0.1,
    DRYING_RATE: 0.02,
  },

  // تنظیمات برف
  SNOW: {
    MAX_FLAKES: 30000,
    FLAKE_SIZE: { min: 0.01, max: 0.03 },
    FLAKE_SPEED: { min: 0.5, max: 1.5 },
    ACCUMULATION_RATE: 0.001,
    MAX_ACCUMULATION: 0.3,
    MELT_RATE: 0.0005,
    SWAY_AMPLITUDE: 0.5,
    SWAY_FREQUENCY: 2.0,
  },

  // تنظیمات طوفان
  STORM: {
    LIGHTNING_INTERVAL: [5, 20],
    LIGHTNING_DURATION: 0.2,
    LIGHTNING_BRIGHTNESS: 5.0,
    THUNDER_DELAY: [0.5, 3.0],
    WIND_GUST_INTERVAL: [3, 8],
    WIND_GUST_STRENGTH: 12.0,
    RAIN_ANGLE: 30,
  },

  // تنظیمات مه
  FOG: {
    DENSITY_MIN: 0.1,
    DENSITY_MAX: 0.9,
    HEIGHT_FALLOFF: 2.0,
    COLOR: [0.1, 0.1, 0.15],
    MOVEMENT_SPEED: 0.5,
  },

  // چرخه آب‌وهوا
  CYCLE: {
    MIN_DURATION: 120,
    MAX_DURATION: 600,
    TRANSITION_TIME: 30,
    NIGHT_BIAS: 0.7,
  },

  // تأثیر بر گیم‌پلی
  GAMEPLAY: {
    SPEED_MULTIPLIER: {
      CLEAR: 1.0,
      CLOUDY: 1.0,
      RAIN_LIGHT: 0.9,
      RAIN_HEAVY: 0.7,
      STORM: 0.5,
      SNOW_LIGHT: 0.8,
      SNOW_HEAVY: 0.6,
      BLIZZARD: 0.4,
      FOG: 0.92,
    },
    VISIBILITY_MULTIPLIER: {
      CLEAR: 1.0,
      CLOUDY: 0.92,
      RAIN_LIGHT: 0.8,
      RAIN_HEAVY: 0.6,
      STORM: 0.4,
      SNOW_LIGHT: 0.7,
      SNOW_HEAVY: 0.5,
      BLIZZARD: 0.3,
      FOG: 0.4,
    },
    FLAG_WEIGHT_MULTIPLIER: {
      DRY: 1.0,
      WET: 1.5,
      SOAKED: 2.0,
    },
  },
};

export default WEATHER_CONFIG;
