/**
 * پیکربندی جامع سیستم شب‌شمار ۲۰۰ شب، جو شبانه، رویدادها، انتقال بین شب‌ها و حافظه
 */
const NIGHT_CONFIG = {
  // تنظیمات کلی شب
  GENERAL: {
    TOTAL_NIGHTS: 200,
    NIGHT_DURATION: 300, // مدت هر شب در گیم‌پلی (ثانیه)
    REAL_TIME_PER_NIGHT: 300, // ۵ دقیقه واقعی برای هر شب
    SKIP_NIGHT_DELAY: 5, // تأخیر قبل از امکان رد کردن شب (ثانیه)
    NIGHT_START_TIME: 21, // ساعت شروع شب (۹ شب)
    NIGHT_END_TIME: 5, // ساعت پایان شب (۵ صبح)
  },

  // تنظیمات جو شب
  ATMOSPHERE: {
    MOON_PHASES: 8, // تعداد فازهای ماه
    STAR_DENSITY: 2000,
    AMBIENT_LIGHT_BASE: 0.05,
    CITY_LIGHT_INTENSITY: 0.8,
    FOG_NIGHT_FACTOR: 1.2,
  },

  // تنظیمات رویدادهای شب
  EVENTS: {
    MAX_EVENTS_PER_NIGHT: 10,
    EVENT_WEIGHTS: {
      EXPLOSION: 0.15,
      CHANT: 0.2,
      GATHERING: 0.25,
      ARRIVAL: 0.1,
      DEPARTURE: 0.1,
      WEATHER: 0.1,
      PERSONAL: 0.1,
    },
  },

  // تنظیمات انتقال شب
  TRANSITION: {
    FADE_DURATION: 3.0,
    SUMMARY_DURATION: 10.0,
    TITLE_CARD_DURATION: 5.0,
    MUSIC_FADE: 2.0,
  },

  // تنظیمات حافظه
  MEMORY: {
    MAX_ENTRIES: 1000,
    MAX_ENTRIES_PER_NIGHT: 50,
    DECAY_ENABLED: false,
    IMPORTANCE_LEVELS: 5,
    AUTO_SAVE_INTERVAL: 60, // ثانیه
  },
} as const;

export default NIGHT_CONFIG;
