/**
 * پیکربندی جامع سیستم جمعیت پیشرفته، رندر Instanced، هوش مصنوعی جمعی، روحیه ملی و شعارها
 */
const CROWD_CONFIG = {
  // تنظیمات کلی
  GENERAL: {
    MAX_CROWD_SIZE: 10000, // حداکثر تعداد افراد همزمان
    INITIAL_CROWD_SIZE: 50, // تعداد اولیه در میدان مرکزی
    SPAWN_RATE: 10, // حداکثر تعداد ورود افراد در ثانیه
    DESPAWN_DISTANCE: 300, // فاصله حذف از دوربین/بازیکن (متر)
    UPDATE_RATE: 0.1, // نرخ به‌روزرسانی AI (۱۰ بار در ثانیه)
  },

  // تنظیمات رندر و سطوح جزئیات (LOD)
  RENDERING: {
    HIGH_DETAIL_DISTANCE: 30, // فاصله مدل کامل با انیمیشن کامل (متر)
    MEDIUM_DETAIL_DISTANCE: 80, // فاصله مدل متوسط (متر)
    LOW_DETAIL_DISTANCE: 150, // فاصله مدل ساده (متر)
    IMPOSTOR_DISTANCE: 300, // فاصله رندر بیلبورد دو‌بعدی (متر)
    SHADOW_DISTANCE: 50, // فاصله رندر سایه افراد نزدیک (متر)
    MAX_VISIBLE: 5000, // حداکثر افراد قابل مشاهده در هر فریم
    INSTANCE_BATCH_SIZE: 1000, // اندازه دسته‌های Instancing
    ANIMATION_BLEND_COUNT: 8, // تعداد کانال‌های ترکیب انیمیشن
  },

  // تنظیمات رفتار جمعی
  BEHAVIOR: {
    WANDER_RADIUS: 50, // شعاع پرسه زدن (متر)
    FOLLOW_DISTANCE: 3, // فاصله دنبال کردن رهبر/بازیکن (متر)
    GATHER_RADIUS: 20, // شعاع تجمع در میدان (متر)
    MARCH_SPEED: 1.5, // سرعت راهپیمایی هماهنگ (متر بر ثانیه)
    REACTION_RADIUS: 10, // شعاع واکنش به رویداد (متر)
    INFLUENCE_RADIUS: 15, // شعاع تأثیرگذاری پایه (متر)
  },

  // تنظیمات سیستم روحیه ملی
  MORALE: {
    INITIAL_MORALE: 50, // روحیه اولیه (۰ تا ۱۰۰)
    MORALE_BOOST_RATE: 0.5, // نرخ افزایش روحیه در ثانیه
    MORALE_DECAY_RATE: 0.2, // نرخ افت تدریجی روحیه در ثانیه
    CHARISMA_MULTIPLIER: 2.0, // ضریب تأثیر کاریزمای بازیکن
    CHANT_BOOST: 5, // افزایش روحیه هنگام شروع شعار
    FLAG_BOOST: 10, // افزایش روحیه هنگام بلند کردن پرچم
  },

  // تنظیمات سیستم شعار جمعی
  CHANT: {
    CHANT_INTERVAL: [15, 45] as readonly [number, number], // بازه زمانی بین شعارهای خودکار (ثانیه)
    CHANT_DURATION: 10, // مدت هر شعار (ثانیه)
    CHANT_THRESHOLD: 50, // حداقل تعداد افراد برای آغاز شعار خودکار
    PROPAGATION_SPEED: 5, // سرعت انتشار شعار (نفر در ثانیه)
    CHANT_RADIUS: 30, // شعاع شنیدن و پیوستن به شعار (متر)
  },

  // انواع افراد و توزیع جمعیتی واقع‌گرایانه
  CROWD_TYPES: {
    MALE_YOUNG: { weight: 0.25, height: [1.70, 1.85] as readonly [number, number], speed: [1.3, 1.7] as readonly [number, number] },
    MALE_MIDDLE: { weight: 0.20, height: [1.65, 1.80] as readonly [number, number], speed: [1.2, 1.5] as readonly [number, number] },
    MALE_ELDER: { weight: 0.10, height: [1.60, 1.75] as readonly [number, number], speed: [0.8, 1.2] as readonly [number, number] },
    FEMALE_YOUNG: { weight: 0.20, height: [1.55, 1.70] as readonly [number, number], speed: [1.2, 1.6] as readonly [number, number] },
    FEMALE_MIDDLE: { weight: 0.15, height: [1.55, 1.65] as readonly [number, number], speed: [1.1, 1.4] as readonly [number, number] },
    FEMALE_ELDER: { weight: 0.05, height: [1.50, 1.65] as readonly [number, number], speed: [0.7, 1.1] as readonly [number, number] },
    CHILD: { weight: 0.05, height: [1.20, 1.50] as readonly [number, number], speed: [1.0, 1.5] as readonly [number, number] },
  },

  // پالت لباس و سبک پوشاک شبانه
  CLOTHING: {
    COLORS: [
      [0.2, 0.2, 0.2], // مشکی
      [0.3, 0.3, 0.5], // سرمه‌ای
      [0.4, 0.4, 0.4], // خاکستری
      [0.5, 0.3, 0.2], // قهوه‌ای
      [0.2, 0.4, 0.2], // سبز تیره
      [0.6, 0.6, 0.6], // خاکستری روشن
    ] as ReadonlyArray<readonly [number, number, number]>,
    STYLES: ['casual', 'formal', 'traditional', 'religious'] as const,
  },
} as const;

export default CROWD_CONFIG;
