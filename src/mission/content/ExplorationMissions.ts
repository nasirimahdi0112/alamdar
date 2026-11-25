import type { MissionConfig } from '@/mission/types';

export interface CityLandmarkSpec {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly location: readonly [number, number, number];
  readonly episode: number;
}

/**
 * ۳۰ نقطه مهم و خاطره‌انگیز شهر برای سیستم اکتشاف و مجموعه مکان‌ها
 */
export const CITY_LANDMARKS: readonly CityLandmarkSpec[] = [
  { id: 'loc_01', name: 'میدان اصلی علم‌دار', description: 'قلب تپنده ۲۰۰ شب حماسه و جایگاه برافراشتن پرچم', location: [0, 0, 0], episode: 1 },
  { id: 'loc_02', name: 'کوچه خانه سارا', description: 'آغاز شب اول و قدم‌های نخستین بیداری', location: [-16, 0, 14], episode: 1 },
  { id: 'loc_03', name: 'بلوار آزادی شمالی', description: 'خیابان اصلی با چراغ‌های گرم نارنجی', location: [0, 0, -28], episode: 1 },
  { id: 'loc_04', name: 'بلوار آزادی جنوبی', description: 'مسیر گردهمایی جوانان و اسکیت‌بازها', location: [0, 0, 32], episode: 1 },
  { id: 'loc_05', name: 'سرپناه باران اول', description: 'سایه‌بان قدیمی که پرچم را در اولین باران حفظ کرد', location: [-14, 0, -18], episode: 1 },
  { id: 'loc_06', name: 'چهارراه حاج‌رضا', description: 'گوشه‌ای که پیرمرد با عصایش منتظر نسل جدید بود', location: [22, 0, -12], episode: 1 },
  { id: 'loc_07', name: 'داروخانه شبانه‌روزی', description: 'چراغ روشن امید برای بیماران محله', location: [28, 0, 16], episode: 1 },
  { id: 'loc_08', name: 'پناهگاه محله غربی', description: 'جای امن خانواده‌ها در شب‌های پرالتهاب', location: [-28, 0, 22], episode: 1 },
  { id: 'loc_09', name: 'کارگاه خیاطی قدیم', description: 'جایی که پارچه‌های پرچم ۴ متری دوخته شد', location: [-32, 0, -14], episode: 2 },
  { id: 'loc_10', name: 'نانوایی سنگکی شبانه', description: 'بوی نان تازه در دل شب‌های سرد', location: [-24, 0, -32], episode: 2 },
  { id: 'loc_11', name: 'ایستگاه آتش‌نشانی شرق', description: 'پایگاه مهدی و تیم امداد داوطلب', location: [38, 0, 26], episode: 3 },
  { id: 'loc_12', name: 'تقاطع حریق شب سوم', description: 'محل فداکاری آتش‌نشان‌ها و مردم محله', location: [44, 0, -18], episode: 3 },
  { id: 'loc_13', name: 'مدرسه قدیمی فاطمه', description: 'جایی که کلاس درس امید در خیابان برگزار شد', location: [-36, 0, -26], episode: 4 },
  { id: 'loc_14', name: 'ایستگاه چای صلواتی', description: 'سماور جوشان شب‌های بارانی', location: [14, 0, 14], episode: 4 },
  { id: 'loc_15', name: 'پیست اسکیت یوسف', description: 'مسیر سریع بلوار جنوبی برای انتقال پیام‌ها', location: [12, 0, 46], episode: 5 },
  { id: 'loc_16', name: 'برج ارتباطی ۴۰۰ شهر', description: 'نقطه پیوند صدای شهرها در سراسر کشور', location: [52, 0, 0], episode: 5 },
  { id: 'loc_17', name: 'کلینیک آرامش دکتر نوری', description: 'پناهگاه گفتگو و بازیابی امید در شب‌های سخت', location: [-44, 0, -12], episode: 6 },
  { id: 'loc_18', name: 'دیوار یادداشت‌های امید', description: 'صدها جمله امیدبخش به خط مردم شهر', location: [14, 0, -28], episode: 6 },
  { id: 'loc_19', name: 'سکوی پرچم ۵۰ متری', description: 'جایگاه تاریخی شب دویستم', location: [0, 0, -10], episode: 7 },
  { id: 'loc_20', name: 'پارک شرقی همسرایی', description: 'محل تجمع حلقه‌های سرود شبانه', location: [32, 0, -30], episode: 3 },
  { id: 'loc_21', name: 'فواره پارک جنوبی', description: 'کنج آرام و خاطره‌انگیز ضلع جنوب‌غربی', location: [-42, 0, 52], episode: 4 },
  { id: 'loc_22', name: 'کتاب‌فروشی چراغ‌روشن', description: 'مغازه‌ای که هیچ شبی کرکره‌اش پایین نیامد', location: [52, 0, -34], episode: 3 },
  { id: 'loc_23', name: 'دیوارنگاره کوچه هنر', description: 'نقاشی دیواری نماد پایداری و نور', location: [-54, 0, -26], episode: 2 },
  { id: 'loc_24', name: 'بام تماشای شمال', description: 'بهترین چشم‌انداز از دریای نور شهر', location: [0, 0, -60], episode: 2 },
  { id: 'loc_25', name: 'زیرگذر خاطرات شرق', description: 'پناهگاه تاریخی با یادگارهای دو نسل', location: [60, 0, 22], episode: 6 },
  { id: 'loc_26', name: 'تقاطع سپیده‌دم غرب', description: 'نقطه تماشای اولین پرتوهای صبح پس از شب‌های طولانی', location: [-60, 0, 0], episode: 8 },
  { id: 'loc_27', name: 'باغچه یادبود محله', description: 'گلدان‌هایی که مردم پس از پایان جنگ کاشتند', location: [26, 0, 48], episode: 9 },
  { id: 'loc_28', name: 'چهارراه کتاب و نور', description: 'محل دیدار مجدد یاران پس از ۲۰۰ شب', location: [-26, 0, 46], episode: 9 },
  { id: 'loc_29', name: 'گذرگاه نسل فردا', description: 'خیابانی که نوجوانان پرچم را تحویل گرفتند', location: [16, 0, 18], episode: 10 },
  { id: 'loc_30', name: 'سکوی افق فردا', description: 'نقطه پایانی حماسه و آغاز فردایی روشن', location: [0, 0, -14], episode: 10 },
];

/** ۳۰ مأموریت اکتشافی برای کشف هر ۳۰ مکان مهم شهر */
export const EXPLORATION_MISSIONS: readonly MissionConfig[] = CITY_LANDMARKS.map((lm, index) => ({
  id: `exp_${lm.id}`,
  title: `کشف ${lm.name}`,
  description: lm.description,
  type: 'COLLECTION',
  episode: lm.episode,
  act: 1,
  category: 'exploration',
  location: lm.location,
  tags: ['اکتشاف', 'مکان‌ها'],
  objectives: [
    {
      id: `exp_${lm.id}_o1`,
      type: 'EXPLORE',
      description: `از «${lm.name}» بازدید کن`,
      targetValue: 1,
      location: lm.location,
      radius: 10,
      targetEntity: lm.id,
    },
  ],
  rewards: [
    {
      id: `rw_exp_${lm.id}_xp`,
      type: 'xp',
      amount: 45 + (index % 4) * 10,
      description: `${45 + (index % 4) * 10} امتیاز تجربه`,
      rarity: index >= 20 ? 'rare' : 'common',
    },
  ],
}));
