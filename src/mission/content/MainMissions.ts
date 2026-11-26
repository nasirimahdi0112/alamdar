import { FLAG_POLE_POS, PLAZA_GATHER_SOUTH, getLandmarkPos } from '@/config/cityLandmarks';
import { EPISODE_MISSIONS } from '@/mission/content/EpisodeMissions';
import type { ChainConfig, MissionConfig } from '@/mission/types';

/**
 * مأموریت‌های ویژه زنجیره پرچم و زنجیره جمعیت به همراه تعریف زنجیره‌های اصلی بازی
 */
export const CORE_CHAIN_MISSIONS: readonly MissionConfig[] = [
  // زنجیره پرچم (۴ مأموریت)
  {
    id: 'chain_flag_1',
    title: 'پرچم را پیدا کن',
    description: 'نخستین پرچم محله را بر میله ۵ متری میدان مرکزی کشف کن.',
    type: 'MAIN',
    episode: 1,
    act: 1,
    location: FLAG_POLE_POS,
    unlocks: ['chain_flag_2'],
    tags: ['زنجیره_پرچم'],
    objectives: [{ id: 'cf1_o1', type: 'EXPLORE', description: 'به محل میله پرچم در مرکز میدان برس', targetValue: 1, location: FLAG_POLE_POS, radius: 8 }],
    rewards: [{ id: 'rw_cf1', type: 'xp', amount: 80, description: '۸۰ امتیاز تجربه', rarity: 'common' }],
  },
  {
    id: 'chain_flag_2',
    title: 'پرچم را به میدان ببر',
    description: 'پرچم را بر دوش بگذار و به نقطه مرکزی تجمع ببر.',
    type: 'MAIN',
    episode: 1,
    act: 2,
    prerequisites: ['chain_flag_1'],
    unlocks: ['chain_flag_3'],
    location: PLAZA_GATHER_SOUTH,
    tags: ['زنجیره_پرچم'],
    objectives: [{ id: 'cf2_o1', type: 'CARRY_FLAG', description: 'پرچم را به نقطه تجمع جنوبی میدان ببر', targetValue: 1, location: PLAZA_GATHER_SOUTH, radius: 7 }],
    rewards: [{ id: 'rw_cf2', type: 'xp', amount: 120, description: '۱۲۰ امتیاز تجربه', rarity: 'rare' }],
  },
  {
    id: 'chain_flag_3',
    title: 'پرچم را بالا نگه دار',
    description: 'در برابر باد شبانه پرچم را استوار بالا نگه دار.',
    type: 'MAIN',
    episode: 2,
    act: 2,
    prerequisites: ['chain_flag_2'],
    unlocks: ['chain_flag_4'],
    location: FLAG_POLE_POS,
    tags: ['زنجیره_پرچم'],
    objectives: [{ id: 'cf3_o1', type: 'CARRY_FLAG', description: 'پرچم را ۶۰ ثانیه برافراشته نگه دار', targetValue: 60, unitLabel: 'ثانیه' }],
    rewards: [
      { id: 'rw_cf3', type: 'xp', amount: 180, description: '۱۸۰ امتیاز تجربه', rarity: 'rare' },
      { id: 'rw_cf3_m', type: 'morale', amount: 10, description: '+۱۰ روحیه جمعی', rarity: 'common' },
    ],
  },
  {
    id: 'chain_flag_4',
    title: 'پرچم را به نسل بعد بسپار',
    description: 'علم افتخار ۲۰۰ شب را به دستان جوان نسل آینده در گذرگاه میدان بسپار.',
    type: 'MAIN',
    episode: 10,
    act: 1,
    prerequisites: ['chain_flag_3'],
    location: getLandmarkPos('loc_29'),
    tags: ['زنجیره_پرچم'],
    objectives: [{ id: 'cf4_o1', type: 'DELIVER', description: 'پرچم را به نوجوانان گذرگاه نسل فردا تحویل بده', targetValue: 1, location: getLandmarkPos('loc_29'), radius: 8 }],
    rewards: [
      { id: 'rw_cf4', type: 'xp', amount: 350, description: '۳۵۰ امتیاز تجربه', rarity: 'epic' },
      { id: 'rw_cf4_c', type: 'cosmetic', amount: 1, itemId: 'legacy_flag_emblem', description: 'نشان طلایی میراث پرچم', rarity: 'legendary' },
    ],
  },

  // زنجیره جمعیت (۵ مأموریت)
  {
    id: 'chain_crowd_1',
    title: 'اولین نفرات را جمع کن',
    description: 'نخستین همراهان شب را گرد هم بیاور.',
    type: 'MAIN',
    episode: 1,
    act: 1,
    location: [0, 0, 4],
    unlocks: ['chain_crowd_2'],
    tags: ['زنجیره_جمعیت'],
    objectives: [{ id: 'cc1_o1', type: 'GATHER_CROWD', description: '۱۵ نفر را جمع کن', targetValue: 15, unitLabel: 'نفر' }],
    rewards: [{ id: 'rw_cc1', type: 'xp', amount: 80, description: '۸۰ امتیاز تجربه', rarity: 'common' }],
  },
  {
    id: 'chain_crowd_2',
    title: 'شعار اول را شروع کن',
    description: 'صدای همبستگی مردم را در میدان طنین‌انداز کن.',
    type: 'MAIN',
    episode: 1,
    act: 2,
    prerequisites: ['chain_crowd_1'],
    unlocks: ['chain_crowd_3'],
    location: [0, 0, 0],
    tags: ['زنجیره_جمعیت'],
    objectives: [{ id: 'cc2_o1', type: 'CHANT', description: 'شعار جمعی را آغاز کن', targetValue: 1 }],
    rewards: [{ id: 'rw_cc2', type: 'xp', amount: 100, description: '۱۰۰ امتیاز تجربه', rarity: 'common' }],
  },
  {
    id: 'chain_crowd_3',
    title: '۱۰۰ نفر را جمع کن',
    description: 'تجمعی صد نفری در خیابان‌های بیدار تشکیل بده.',
    type: 'MAIN',
    episode: 3,
    act: 1,
    prerequisites: ['chain_crowd_2'],
    unlocks: ['chain_crowd_4'],
    location: [0, 0, 0],
    tags: ['زنجیره_جمعیت'],
    objectives: [{ id: 'cc3_o1', type: 'GATHER_CROWD', description: 'به ۱۰۰ نفر همراه برس', targetValue: 100, unitLabel: 'نفر' }],
    rewards: [{ id: 'rw_cc3', type: 'xp', amount: 200, description: '۲۰۰ امتیاز تجربه', rarity: 'rare' }],
  },
  {
    id: 'chain_crowd_4',
    title: '۱۰۰۰ نفر را جمع کن',
    description: 'موجی هزار نفری در قلب شهر به راه بینداز.',
    type: 'MAIN',
    episode: 5,
    act: 2,
    prerequisites: ['chain_crowd_3'],
    unlocks: ['chain_crowd_5'],
    location: [0, 0, 0],
    tags: ['زنجیره_جمعیت'],
    objectives: [{ id: 'cc4_o1', type: 'GATHER_CROWD', description: 'به ۱٬۰۰۰ نفر همراه برس', targetValue: 1000, unitLabel: 'نفر' }],
    rewards: [{ id: 'rw_cc4', type: 'xp', amount: 400, description: '۴۰۰ امتیاز تجربه', rarity: 'epic' }],
  },
  {
    id: 'chain_crowd_5',
    title: '۱۰۰۰۰ نفر را جمع کن',
    description: 'حماسه ده‌هزار نفری شب دویستم را رقم بزن.',
    type: 'MAIN',
    episode: 7,
    act: 2,
    prerequisites: ['chain_crowd_4'],
    location: [0, 0, 0],
    tags: ['زنجیره_جمعیت'],
    objectives: [{ id: 'cc5_o1', type: 'GATHER_CROWD', description: 'به ۱۰٬۰۰۰ نفر در شهر برس', targetValue: 10000, unitLabel: 'نفر' }],
    rewards: [
      { id: 'rw_cc5', type: 'xp', amount: 800, description: '۸۰۰ امتیاز تجربه', rarity: 'legendary' },
      { id: 'rw_cc5_m', type: 'morale', amount: 25, description: '+۲۵ روحیه جمعی', rarity: 'epic' },
    ],
  },
];

/** تمام مأموریت‌های اصلی بازی (اپیزودها + زنجیره‌های اصلی) */
export const MAIN_MISSIONS: readonly MissionConfig[] = [
  ...EPISODE_MISSIONS.filter((m) => m.type === 'MAIN'),
  ...CORE_CHAIN_MISSIONS,
];

/** تعریف زنجیره‌های اصلی بازی: پرچم، جمعیت و مسیر داستانی ۱۰ اپیزود */
export const MAIN_CHAINS: readonly ChainConfig[] = [
  {
    id: 'chain_flag',
    name: 'زنجیره پرچم',
    missions: ['chain_flag_1', 'chain_flag_2', 'chain_flag_3', 'chain_flag_4'],
    rewards: [
      { id: 'rw_chain_flag_xp', type: 'xp', amount: 500, description: '۵۰۰ امتیاز تجربه زنجیره پرچم', rarity: 'epic' },
      { id: 'rw_chain_flag_item', type: 'item', amount: 1, itemId: 'eternal_flagpole', description: 'میله پرچم ماندگار', rarity: 'legendary' },
    ],
  },
  {
    id: 'chain_crowd',
    name: 'زنجیره جمعیت',
    missions: ['chain_crowd_1', 'chain_crowd_2', 'chain_crowd_3', 'chain_crowd_4', 'chain_crowd_5'],
    rewards: [
      { id: 'rw_chain_crowd_xp', type: 'xp', amount: 750, description: '۷۵۰ امتیاز تجربه زنجیره جمعیت', rarity: 'legendary' },
      { id: 'rw_chain_crowd_m', type: 'morale', amount: 20, description: '+۲۰ روحیه پایدار جمعیت', rarity: 'epic' },
    ],
  },
];
