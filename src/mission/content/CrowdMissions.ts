import type { MissionConfig } from '@/mission/types';

interface CrowdMissionSpec {
  readonly id: string;
  readonly title: string;
  readonly desc: string;
  readonly ep: number;
  readonly objType: 'GATHER_CROWD' | 'CHANT' | 'PROTECT' | 'DEFEND';
  readonly objText: string;
  readonly target: number;
  readonly unitLabel?: string;
  readonly loc: readonly [number, number, number];
  readonly xp: number;
  readonly morale: number;
}

const CROWD_SPECS: readonly CrowdMissionSpec[] = [
  { id: 'crowd_m_1', title: 'جرقه‌های همبستگی', desc: '۲۵ نفر از رهگذران شب را کنار پرچم همراه کن.', ep: 1, objType: 'GATHER_CROWD', objText: '۲۵ نفر را گرد هم بیاور', target: 25, unitLabel: 'نفر', loc: [0, 0, 8], xp: 80, morale: 6 },
  { id: 'crowd_m_2', title: 'پژواک کوچه به کوچه', desc: 'با سر دادن شعار، صدای همبستگی را به کوچه‌های اطراف برسان.', ep: 1, objType: 'CHANT', objText: '۱۵ ثانیه شعار جمعی بده', target: 15, unitLabel: 'ثانیه', loc: [8, 0, 12], xp: 90, morale: 8 },
  { id: 'crowd_m_3', title: 'حلقه پنجاه نفری', desc: 'جمعیت میدان را به ۵۰ نفر برسان تا گرمای جمع حفظ شود.', ep: 2, objType: 'GATHER_CROWD', objText: '۵۰ نفر را جمع کن', target: 50, unitLabel: 'نفر', loc: [0, 0, 0], xp: 110, morale: 8 },
  { id: 'crowd_m_4', title: 'سپر انسانی آرامش', desc: 'در برابر اضطراب شبانه کنار جمعیت بمان و آرامش ایجاد کن.', ep: 2, objType: 'PROTECT', objText: '۲۵ ثانیه در کنار جمعیت بمان', target: 25, unitLabel: 'ثانیه', loc: [-10, 0, 6], xp: 120, morale: 9 },
  { id: 'crowd_m_5', title: 'خروش خیابان اصلی', desc: '۱۵۰ نفر را در طول بلوار مرکزی همراه کن.', ep: 3, objType: 'GATHER_CROWD', objText: '۱۵۰ نفر را گرد هم بیاور', target: 150, unitLabel: 'نفر', loc: [0, 0, 24], xp: 150, morale: 10 },
  { id: 'crowd_m_6', title: 'سرود نیمه‌شب', desc: 'در اوج تاریکی شب، سرود امید را با همگان بخوان.', ep: 3, objType: 'CHANT', objText: '۲۵ ثانیه شعار و سرود را ادامه بده', target: 25, unitLabel: 'ثانیه', loc: [0, 0, 0], xp: 140, morale: 12 },
  { id: 'crowd_m_7', title: 'موج سیصد نفری', desc: 'میدان مرکزی را با حضور ۳۰۰ نفر روشن کن.', ep: 4, objType: 'GATHER_CROWD', objText: '۳۰۰ نفر را در میدان جمع کن', target: 300, unitLabel: 'نفر', loc: [0, 0, 0], xp: 190, morale: 12 },
  { id: 'crowd_m_8', title: 'پاسداری از میدان', desc: 'اجازه نده پراکندگی و خستگی باعث خالی شدن میدان شود.', ep: 5, objType: 'DEFEND', objText: '۳۰ ثانیه در قلب میدان استوار بمان', target: 30, unitLabel: 'ثانیه', loc: [0, 0, 0], xp: 200, morale: 14 },
  { id: 'crowd_m_9', title: 'اتحاد محله‌ها', desc: '۷۵۰ نفر از تمام محله‌های اطراف را به میدان پیوند بزن.', ep: 6, objType: 'GATHER_CROWD', objText: '۷۵۰ نفر را همراه کن', target: 750, unitLabel: 'نفر', loc: [0, 0, 0], xp: 260, morale: 15 },
  { id: 'crowd_m_10', title: 'فریاد ده‌هزار حنجره', desc: 'شعار بزرگ اتحاد را با جمعیتی عظیم در شهر طنین‌انداز کن.', ep: 7, objType: 'CHANT', objText: '۴۰ ثانیه شعار بزرگ را هدایت کن', target: 40, unitLabel: 'ثانیه', loc: [0, 0, 0], xp: 320, morale: 18 },
  { id: 'crowd_m_11', title: 'دریای دو هزار نفری', desc: 'جمعیت همراه را به ۲٬۰۰۰ نفر برسان.', ep: 7, objType: 'GATHER_CROWD', objText: '۲٬۰۰۰ نفر را جمع کن', target: 2000, unitLabel: 'نفر', loc: [0, 0, 0], xp: 360, morale: 20 },
  { id: 'crowd_m_12', title: 'پنج هزار دل بیدار', desc: 'نیمی از حماسه بزرگ را با ۵٬۰۰۰ نفر رقم بزن.', ep: 7, objType: 'GATHER_CROWD', objText: '۵٬۰۰۰ نفر را در شهر همراه کن', target: 5000, unitLabel: 'نفر', loc: [0, 0, 0], xp: 450, morale: 22 },
];

/** ۱۲ مأموریت تخصصی جمعیتی و شعارهای شبانه */
export const CROWD_MISSIONS: readonly MissionConfig[] = CROWD_SPECS.map((s) => ({
  id: s.id,
  title: s.title,
  description: s.desc,
  type: 'SIDE',
  episode: s.ep,
  act: 1,
  category: 'crowd',
  location: s.loc,
  tags: ['جمعیت', `اپیزود${s.ep}`],
  objectives: [
    {
      id: `${s.id}_o1`,
      type: s.objType,
      description: s.objText,
      targetValue: s.target,
      unitLabel: s.unitLabel,
      location: s.loc,
      radius: 12,
    },
  ],
  rewards: [
    {
      id: `rw_${s.id}_xp`,
      type: 'xp',
      amount: s.xp,
      description: `${s.xp} امتیاز تجربه`,
      rarity: s.xp >= 300 ? 'epic' : s.xp >= 150 ? 'rare' : 'common',
    },
    {
      id: `rw_${s.id}_mo`,
      type: 'morale',
      amount: s.morale,
      description: `+${s.morale} روحیه جمعی`,
      rarity: 'rare',
    },
  ],
}));
