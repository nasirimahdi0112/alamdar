/**
 * پیکربندی سیستم حافظه شهر، دسته‌بندی خاطرات، سطوح اهمیت و ذخیره‌سازی
 */
const MEMORY_CONFIG = {
  // انواع خاطرات
  CATEGORIES: {
    EVENT: {
      name: 'رویداد',
      color: '#FF5722',
      icon: 'bolt',
    },
    DIALOGUE: {
      name: 'دیالوگ',
      color: '#2196F3',
      icon: 'chat',
    },
    CHOICE: {
      name: 'انتخاب',
      color: '#9C27B0',
      icon: 'branch',
    },
    EMOTION: {
      name: 'احساس',
      color: '#E91E63',
      icon: 'heart',
    },
    LOCATION: {
      name: 'مکان',
      color: '#4CAF50',
      icon: 'map_pin',
    },
    PERSON: {
      name: 'شخص',
      color: '#FF9800',
      icon: 'person',
    },
    OBJECT: {
      name: 'شیء',
      color: '#795548',
      icon: 'box',
    },
    WEATHER: {
      name: 'آب‌وهوا',
      color: '#607D8B',
      icon: 'cloud',
    },
  },

  // سطوح اهمیت
  IMPORTANCE: {
    TRIVIAL: 1, // بی‌اهمیت
    MINOR: 2, // کم‌اهمیت
    MODERATE: 3, // متوسط
    SIGNIFICANT: 4, // مهم
    CRITICAL: 5, // بحرانی
  },

  // تنظیمات ذخیره‌سازی
  STORAGE: {
    AUTO_SAVE: true,
    SAVE_INTERVAL: 60,
    MAX_SAVES: 10,
    COMPRESSION: true,
  },
} as const;

export default MEMORY_CONFIG;
