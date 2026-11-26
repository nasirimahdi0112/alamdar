/**
 * پیکربندی مناطق هشت‌گانه شهر، سیستم تخریب ماندگار و بازسازی تدریجی
 */
const CITY_CONFIG = {
  // مناطق شهر
  DISTRICTS: {
    CENTRAL_SQUARE: {
      name: 'میدان مرکزی',
      type: 'square',
      importance: 5,
      capacity: 10000,
    },
    MAIN_STREET: {
      name: 'خیابان اصلی',
      type: 'street',
      importance: 4,
      capacity: 5000,
    },
    RESIDENTIAL: {
      name: 'محله مسکونی',
      type: 'residential',
      importance: 3,
      capacity: 2000,
    },
    COMMERCIAL: {
      name: 'بازار',
      type: 'commercial',
      importance: 3,
      capacity: 3000,
    },
    MOSQUE: {
      name: 'مسجد',
      type: 'religious',
      importance: 4,
      capacity: 1000,
    },
    SCHOOL: {
      name: 'مدرسه',
      type: 'educational',
      importance: 3,
      capacity: 500,
    },
    HOSPITAL: {
      name: 'بیمارستان',
      type: 'medical',
      importance: 4,
      capacity: 500,
    },
    PARK: {
      name: 'پارک',
      type: 'recreational',
      importance: 2,
      capacity: 1000,
    },
  },

  // تنظیمات تخریب
  DESTRUCTION: {
    LEVELS: 5,
    REPAIR_RATE: 0.01,
    PERMANENT_DAMAGE: true,
    VISUAL_DECAY: true,
  },

  // تنظیمات بازسازی
  RECONSTRUCTION: {
    ENABLED: true,
    RATE: 0.005,
    REQUIREMENTS: ['materials', 'workers', 'time'] as const,
  },
} as const;

export default CITY_CONFIG;
