/**
 * پیکربندی جامع سیستم دیالوگ، حافظه، روابط و روایت اپیزودیک بازی «علم‌دار: ۲۰۰ شب حماسه»
 */
export interface CharacterDialogueProfile {
  readonly name: string;
  readonly color: string;
  readonly portrait: string;
  readonly voice: string;
}

export const DIALOGUE_CONFIG = {
  // تنظیمات نمایش
  DISPLAY: {
    TEXT_SPEED: 30, // کاراکتر در ثانیه
    TEXT_SKIP_DELAY: 0.5, // تأخیر قبل از امکان رد شدن
    MAX_CHOICES: 4, // حداکثر انتخاب در هر گره
    PORTRAIT_SIZE: 256, // اندازه پرتره (پیکسل)
    DIALOGUE_BOX_WIDTH: 0.8, // عرض جعبه نسبت به صفحه
    DIALOGUE_BOX_HEIGHT: 0.25, // ارتفاع جعبه نسبت به صفحه
  },

  // تنظیمات صوتی
  AUDIO: {
    TEXT_SOUND_INTERVAL: 0.03, // فاصله بین صدای تایپ
    TYPE_SOUND_VOLUME: 0.3,
    AMBIENT_DUCK: 0.4, // کاهش صدای محیط هنگام دیالوگ
    MUSIC_DUCK: 0.3, // کاهش صدای موسیقی هنگام دیالوگ
  },

  // تنظیمات حافظه
  MEMORY: {
    MAX_MEMORIES: 500, // حداکثر خاطرات ذخیره‌شده
    MEMORY_DECAY: false, // آیا خاطرات فراموش شوند؟
    RELATIONSHIP_LEVELS: 5, // تعداد سطوح رابطه
  },

  // تنظیمات روایت
  NARRATIVE: {
    TOTAL_EPISODES: 10, // تعداد کل اپیزودها
    TOTAL_ACTS: 7, // تعداد پرده‌ها
    EPISODES_PER_ACT: 5, // اپیزود در هر پرده
    TOTAL_ENDINGS: 3, // پایان‌بندی اصلی
    HIDDEN_ENDINGS: 1, // پایان‌بندی مخفی
    TOTAL_DIALOGUE_LINES: 12000, // تعداد کل خطوط دیالوگ
    TOTAL_CHOICES: 3000, // تعداد کل انتخاب‌ها
    TOTAL_BRANCHES: 500, // تعداد شاخه‌های اصلی
  },

  // شخصیت‌ها
  CHARACTERS: {
    SARA: {
      name: 'سارا',
      color: '#E91E63',
      portrait: 'sara',
      voice: 'female_young',
    },
    HAJREZA: {
      name: 'حاج‌رضا',
      color: '#795548',
      portrait: 'hajreza',
      voice: 'male_elder',
    },
    MEHDI: {
      name: 'مهدی',
      color: '#FF5722',
      portrait: 'mehdi',
      voice: 'male_middle',
    },
    FATEMEH: {
      name: 'فاطمه',
      color: '#9C27B0',
      portrait: 'fatemeh',
      voice: 'female_middle',
    },
    YOUSEF: {
      name: 'یوسف',
      color: '#00BCD4',
      portrait: 'yousef',
      voice: 'male_young',
    },
    DRNOURI: {
      name: 'دکتر نوری',
      color: '#607D8B',
      portrait: 'drnouri',
      voice: 'male_mature',
    },
    PLAYER: {
      name: 'شما',
      color: '#FFFFFF',
      portrait: 'player',
      voice: 'none',
    },
    NARRATOR: {
      name: 'راوی',
      color: '#FFD700',
      portrait: 'none',
      voice: 'narrator',
    },
  },
} as const;

export type DialogueCharacterKey = keyof typeof DIALOGUE_CONFIG.CHARACTERS;

export default DIALOGUE_CONFIG;
