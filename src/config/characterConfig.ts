import type { CharacterProfile, CharacterType, StatsConfig } from '@/character/types';

/**
 * پیکربندی جامع سیستم کاراکتر، حرکت، دوربین سوم‌شخص، انیمیشن، حمل پرچم و آمار شش شخصیت
 */
export const CHARACTER_CONFIG = {
  // تنظیمات حرکت
  MOVEMENT: {
    WALK_SPEED: 2.5, // متر بر ثانیه
    RUN_SPEED: 5.0,
    SPRINT_SPEED: 8.0,
    FLAG_CARRY_SPEED_FACTOR: 0.7, // ضریب سرعت هنگام حمل پرچم
    ACCELERATION: 10.0,
    DECELERATION: 15.0,
    TURN_SPEED: 8.0, // رادیان بر ثانیه
    JUMP_VELOCITY: 5.0,
    GRAVITY: -15.0,
  },

  // تنظیمات دوربین سوم‌شخص و اول‌شخص
  CAMERA: {
    DEFAULT_DISTANCE: 3.5,
    MIN_DISTANCE: 1.5,
    MAX_DISTANCE: 8.0,
    DEFAULT_HEIGHT: 1.8,
    SHOULDER_OFFSET: 0.3, // فاصله افقی از شانه
    SMOOTH_FACTOR: 0.15,
    PITCH_MIN: -30, // درجه
    PITCH_MAX: 75,
  },

  // تنظیمات انیمیشن و ترکیب
  ANIMATION: {
    BLEND_SPEED: 5.0,
    WALK_TO_RUN_THRESHOLD: 4.0,
    MIN_LOOP_SPEED: 0.8,
    SAMPLE_RATE: 30, // تولید کی‌فریم‌ها در ۳۰ فریم بر ثانیه
  },

  // تنظیمات حمل پرچم
  FLAG_CARRY: {
    POLE_ATTACH_OFFSET: { x: 0.3, y: 0.5, z: 0 },
    POLE_ANGLE: 15, // درجه نسبت به عمود
    WIND_EFFECT_ON_CHARACTER: 0.3, // تأثیر باد روی حرکت
    FATIGUE_RATE: 0.01, // خستگی در ثانیه
    PICKUP_RADIUS: 4.2, // شعاع مجاز برداشتن پرچم
  },

  // حداکثر محدودیت‌های بهینه‌سازی GPU
  LIMITS: {
    MAX_BONES: 64,
    MAX_BONES_PER_VERTEX: 4,
    MAX_NPCS: 50,
    DEFAULT_NPC_COUNT: 20,
    INTERACTION_RADIUS: 3.2,
  },

  // آمار شش کاراکتر قابل بازی
  STATS: {
    SARA: { stamina: 70, strength: 40, speed: 85, charisma: 75 },
    HAJREZA: { stamina: 50, strength: 30, speed: 40, charisma: 95 },
    MEHDI: { stamina: 90, strength: 95, speed: 80, charisma: 70 },
    FATEMEH: { stamina: 75, strength: 50, speed: 60, charisma: 90 },
    YOUSEF: { stamina: 85, strength: 70, speed: 100, charisma: 65 },
    DRNOURI: { stamina: 65, strength: 35, speed: 50, charisma: 80 },
  } as Readonly<Record<Uppercase<CharacterType>, StatsConfig>>,
} as const;

/** مشخصات داستانی، ظاهری و دیالوگ‌های شش شخصیت اصلی بازی علم‌دار */
export const CHARACTER_PROFILES: Readonly<Record<CharacterType, CharacterProfile>> = {
  sara: {
    type: 'sara',
    name: 'sara',
    displayName: 'سارا',
    age: 17,
    occupation: 'دانش‌آموز دبیرستان',
    heightMeters: 1.6,
    story: 'دانش‌آموزی پرانرژی که شب اول با کوله‌پشتی مدرسه به میدان آمد تا صدای هم‌نسلانش باشد.',
    specialAbility: 'سرعت چابک و عبور آسان از میان جمعیت شلوغ',
    limitation: 'قدرت بدنی کمتر هنگام وزش طوفان با پرچم بزرگ',
    accentColor: '#38bdf8',
    stats: CHARACTER_CONFIG.STATS.SARA,
    dialogues: [
      'شب عجیبیه... انگار همه پنجره‌های این شهر بیدارن و دارن ما رو تماشا می‌کنن.',
      'اگه پرچم رو ببری جلوتر، بچه‌های اون سر خیابون هم ما رو می‌بینن!',
      'کوله‌پشتیم پر از کتابه ولی امشب جای من همین‌جاست، وسط میدان.',
    ],
  },
  hajreza: {
    type: 'hajreza',
    name: 'hajreza',
    displayName: 'حاج‌رضا',
    age: 72,
    occupation: 'جانباز و پیشکسوت محله',
    heightMeters: 1.7,
    story: 'پیرمردی باوقار با عصای چوبی و انگشتر عقیق که حضورش به دل مردم گرما و آرامش می‌دهد.',
    specialAbility: 'کاریزمای بسیار بالا؛ مردم بیشتری به گرد او جمع می‌شوند',
    limitation: 'سرعت حرکت کمتر به دلیل کهولت سن',
    accentColor: '#f59e0b',
    stats: CHARACTER_CONFIG.STATS.HAJREZA,
    dialogues: [
      'پسرم، این پرچم رو سفت نگه دار؛ باد هرچقدر هم تند باشه، ریشه‌اش محکمه.',
      'پنجاه ساله این خیابون‌ها رو وجب به وجب می‌شناسم، هیچ شبی به این شکوه نبوده.',
      'عصام هنوز محکمه؛ تا وقتی نفس هست، کنار هم می‌ایستیم.',
    ],
  },
  mehdi: {
    type: 'mehdi',
    name: 'mehdi',
    displayName: 'مهدی',
    age: 35,
    occupation: 'آتش‌نشان شیفت شب',
    heightMeters: 1.85,
    story: 'آتش‌نشانی نیرومند با لباس نارنجی و چراغ‌قوه که از ایستگاه نزدیک میدان به جمع پیوسته است.',
    specialAbility: 'قدرت و استقامت فوق‌العاده در حمل پرچم‌های سنگین مقابل باد شدید',
    limitation: 'تجهیزات ایمنی سنگین‌تر در پیچ‌های سریع',
    accentColor: '#f97316',
    stats: CHARACTER_CONFIG.STATS.MEHDI,
    dialogues: [
      'لباس آتش‌نشانی سنگینه ولی برای نگه داشتن این پرچم کم نمی‌آره!',
      'چراغ‌قوه‌ام روشنه؛ اگه توی کوچه‌های تاریک رفتی حواست به پیچ‌ها باشه.',
      'توی باد شدید زانوهات رو کمی خم کن تا تعادلت حفظ بشه.',
    ],
  },
  fatemeh: {
    type: 'fatemeh',
    name: 'fatemeh',
    displayName: 'فاطمه',
    age: 45,
    occupation: 'معلم ادبیات',
    heightMeters: 1.65,
    story: 'معلمی باوقار و آرام که سال‌ها به نوجوانان این محله درس امید و ایستادگی داده است.',
    specialAbility: 'مدیریت جمعیت و افزایش روحیه و آرامش اطرافیان',
    limitation: 'سرعت دویدن متوسط',
    accentColor: '#a78bfa',
    stats: CHARACTER_CONFIG.STATS.FATEMEH,
    dialogues: [
      'وقتی با وقار و آرامش قدم برمی‌داری، دل همه محله قرص می‌شه.',
      'نصف شاگردهای قدیمیم همین اطرافن؛ صدای پای مردم خودش مثل شعره.',
      'مراقب نفست باش، راه درازی تا طلوع آفتاب داریم.',
    ],
  },
  yousef: {
    type: 'yousef',
    name: 'yousef',
    displayName: 'یوسف',
    age: 22,
    occupation: 'اسکیت‌باز خیابانی',
    heightMeters: 1.75,
    story: 'جوانی پرشور با کلاه قرمز برعکس و اسکیت که مانند باد از خیابان‌های شب می‌گذرد.',
    specialAbility: 'سریع‌ترین شخصیت بازی با حرکت لغزان و نمایشی روی آسفالت',
    limitation: 'حفظ تعادل با پرچم روی اسکیت نیازمند مهارت بیشتر است',
    accentColor: '#ef4444',
    stats: CHARACTER_CONFIG.STATS.YOUSEF,
    dialogues: [
      'آسفالت امشب جون می‌ده برای اسکیت! ببین چطور از کنار چراغ‌ها رد می‌شم.',
      'پرچم روی اسکیت سخته ولی وقتی تو باد باز می‌شه حس پرواز داره!',
      'اگه می‌خوای سریع به اون سر شهر برسی، باید ریتم پاهات رو تند کنی.',
    ],
  },
  drnouri: {
    type: 'drnouri',
    name: 'drnouri',
    displayName: 'دکتر نوری',
    age: 50,
    occupation: 'روانشناس و نویسنده',
    heightMeters: 1.78,
    story: 'روانشناسی متفکر با عینک گرد طلایی و کیف چرمی که روایت‌های پنهان شب را ثبت می‌کند.',
    specialAbility: 'کاهش استرس و مشاهده جزئیات و دیالوگ‌های پنهان شخصیت‌ها',
    limitation: 'قدرت فیزیکی کمتر در حمل طولانی پرچم',
    accentColor: '#10b981',
    stats: CHARACTER_CONFIG.STATS.DRNOURI,
    dialogues: [
      'در سکوت بین وزش‌های باد، صدای واقعی این شهر شنیده می‌شه.',
      'نفس عمیق بکش؛ آرامش تو مستقیم به جمعیتی که پشت سرت میاد منتقل می‌شه.',
      'همه‌چیز رو توی دفترچه‌ام یادداشت می‌کنم؛ این شب‌ها فراموش نمی‌شن.',
    ],
  },
};

export const CHARACTER_ORDER: readonly CharacterType[] = [
  'sara',
  'hajreza',
  'mehdi',
  'fatemeh',
  'yousef',
  'drnouri',
];

export default CHARACTER_CONFIG;
