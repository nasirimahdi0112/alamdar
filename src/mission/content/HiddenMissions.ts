import type { MissionConfig } from '@/mission/types';

/**
 * ۴ مأموریت مخفی بازی که با برآورده شدن شرایط ویژه شب، باران و ایستادگی کشف می‌شوند:
 * ۱. نیمه‌شب
 * ۲. صدای باران
 * ۳. آخرین نفر
 * ۴. ۲۰۱ شب
 */
export const HIDDEN_MISSIONS: readonly MissionConfig[] = [
  {
    id: 'hidden_midnight',
    title: 'نیمه‌شب',
    description: 'در سکوت نیمه‌شب در مرکز میدان اصلی بایست و به ضربان شهر گوش بسپار.',
    type: 'HIDDEN',
    episode: 1,
    act: 2,
    isHidden: true,
    canFail: false,
    location: [0, 0, 0],
    tags: ['مخفی', 'نیمه‌شب'],
    objectives: [
      {
        id: 'hm1_o1',
        type: 'SURVIVE',
        description: 'در نیمه‌شب با آرامش و سکوت در میدان بایست',
        targetValue: 30,
        unitLabel: 'ثانیه',
        location: [0, 0, 0],
        radius: 14,
        targetEntity: 'midnight_silence',
      },
    ],
    rewards: [
      { id: 'rw_hm1_xp', type: 'xp', amount: 300, description: '۳۰۰ امتیاز تجربه', rarity: 'epic' },
      { id: 'rw_hm1_mo', type: 'morale', amount: 50, description: '+۵۰ روحیه جمعی', rarity: 'epic' },
      { id: 'rw_hm1_it', type: 'item', amount: 1, itemId: 'midnight_lantern', description: 'فانوس سکوت نیمه‌شب', rarity: 'legendary' },
    ],
  },
  {
    id: 'hidden_rain_voice',
    title: 'صدای باران',
    description: 'در زیر باران شدید بدون سرپناه بایست و به موسیقی باران شب گوش بده.',
    type: 'HIDDEN',
    episode: 4,
    act: 1,
    isHidden: true,
    canFail: false,
    location: [0, 0, 4],
    tags: ['مخفی', 'باران'],
    objectives: [
      {
        id: 'hm2_o1',
        type: 'SURVIVE',
        description: 'در باران شدید بایست و به صدای باران گوش بده',
        targetValue: 35,
        unitLabel: 'ثانیه',
        targetEntity: 'rain',
      },
    ],
    rewards: [
      { id: 'rw_hm2_xp', type: 'xp', amount: 280, description: '۲۸۰ امتیاز تجربه', rarity: 'epic' },
      { id: 'rw_hm2_mo', type: 'morale', amount: 30, description: '+۳۰ روحیه جمعی', rarity: 'rare' },
      { id: 'rw_hm2_un', type: 'unlock', amount: 1, itemId: 'unlock_dialogue_rain_memory', description: 'دیالوگ ویژه زیر باران', rarity: 'epic' },
    ],
  },
  {
    id: 'hidden_last_standing',
    title: 'آخرین نفر',
    description: 'حتی وقتی شب به انتها می‌رسد و میدان خلوت می‌شود، آخرین نفری باش که می‌ماند.',
    type: 'HIDDEN',
    episode: 8,
    act: 2,
    isHidden: true,
    canFail: false,
    location: [0, 0, -4],
    tags: ['مخفی', 'ایستادگی'],
    objectives: [
      {
        id: 'hm3_o1',
        type: 'PROTECT',
        description: 'به عنوان آخرین نگهبان میدان استوار بمان',
        targetValue: 40,
        unitLabel: 'ثانیه',
        location: [0, 0, -4],
        radius: 16,
      },
    ],
    rewards: [
      { id: 'rw_hm3_xp', type: 'xp', amount: 450, description: '۴۵۰ امتیاز تجربه', rarity: 'legendary' },
      { id: 'rw_hm3_mo', type: 'morale', amount: 100, description: '+۱۰۰ روحیه جمعی', rarity: 'legendary' },
      { id: 'rw_hm3_un', type: 'unlock', amount: 1, itemId: 'unlock_ending_last_keeper', description: 'پایان‌بندی ویژه آخرین نگهبان', rarity: 'legendary' },
    ],
  },
  {
    id: 'hidden_201_nights',
    title: '۲۰۱ شب',
    description: 'پس از کشف تمام رازهای ۲۰۰ شب، قدم به شب دویست‌ویکم و سپیده فردا بگذار.',
    type: 'HIDDEN',
    episode: 10,
    act: 2,
    isHidden: true,
    canFail: false,
    prerequisites: ['hidden_midnight', 'hidden_rain_voice', 'hidden_last_standing'],
    location: [0, 0, -14],
    tags: ['مخفی', 'پایان_مخفی', '۲۰۱_شب'],
    objectives: [
      {
        id: 'hm4_o1',
        type: 'REACH_LOCATION',
        description: 'شب دویست‌ویکم را در سکوی افق فردا تجربه کن',
        targetValue: 1,
        location: [0, 0, -14],
        radius: 7,
      },
    ],
    rewards: [
      { id: 'rw_hm4_xp', type: 'xp', amount: 1000, description: '۱۰۰۰ امتیاز تجربه افسانه‌ای', rarity: 'legendary' },
      { id: 'rw_hm4_it', type: 'cosmetic', amount: 1, itemId: 'legendary_201_standard', description: 'علم افسانه‌ای ۲۰۱ شب', rarity: 'legendary' },
      { id: 'rw_hm4_un', type: 'unlock', amount: 1, itemId: 'unlock_mode_night_201', description: 'پایان مخفی بازی', rarity: 'legendary' },
    ],
  },
];
