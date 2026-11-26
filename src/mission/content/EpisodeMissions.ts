import {
  FIRE_HYDRANT_SOUTH_POS,
  FLAG_POLE_POS,
  PLAZA_GATHER_SOUTH,
  SOUTH_AVENUE_GREETER_POS,
  getLandmarkPos,
} from '@/config/cityLandmarks';
import type { MissionConfig } from '@/mission/types';

/**
 * تمام مأموریت‌های داستانی اپیزودهای ۱ تا ۱۰ بازی «علم‌دار: ۲۰۰ شب حماسه»
 * همگام ۱۰۰٪ با هندسه واقعی شهر سه‌بعدی، میله پرچم، مبلمان شهری و استقرار ۶ شخصیت اصلی
 */

const EPISODE_1_MISSIONS: readonly MissionConfig[] = [
  {
    id: 'ep1_main_1',
    title: 'بیداری',
    description: 'از کنار میدان قدم به خیابان اصلی شب اول بگذار و با نخستین همسایه گفتگو کن.',
    type: 'MAIN',
    episode: 1,
    act: 1,
    location: [0, 0, 12],
    unlocks: ['ep1_main_2', 'ep1_side_1', 'ep1_side_2'],
    tags: ['اپیزود۱', 'آغاز'],
    objectives: [
      { id: 'ep1_m1_o1', type: 'REACH_LOCATION', description: 'از حاشیه میدان به سمت بلوار جنوبی حرکت کن', targetValue: 1, location: [0, 0, 12], radius: 6 },
      { id: 'ep1_m1_o2', type: 'REACH_LOCATION', description: 'به خیابان اصلی بلوار آزادی جنوبی برو', targetValue: 1, location: [0, 0, 24], radius: 7 },
      { id: 'ep1_m1_o3', type: 'TALK_TO', description: 'با اولین همسایه کنار پیاده‌رو صحبت کن (کلید E)', targetValue: 1, targetEntity: 'ANY_NPC', location: SOUTH_AVENUE_GREETER_POS, radius: 7 },
    ],
    rewards: [{ id: 'rw_ep1_m1_xp', type: 'xp', amount: 50, description: '۵۰ امتیاز تجربه', rarity: 'common' }],
  },
  {
    id: 'ep1_main_2',
    title: 'اولین پرچم',
    description: 'میله ۵ متری پرچم ایران را در مرکز میدان پیدا کن، بر دوش بگذار و به نقطه تجمع ببر.',
    type: 'MAIN',
    episode: 1,
    act: 1,
    location: FLAG_POLE_POS,
    prerequisites: ['ep1_main_1'],
    unlocks: ['ep1_main_3', 'char_hajreza_1'],
    tags: ['اپیزود۱', 'پرچم'],
    objectives: [
      { id: 'ep1_m2_o1', type: 'EXPLORE', description: 'به پای میله پرچم در مرکز میدان برو', targetValue: 1, location: FLAG_POLE_POS, radius: 9 },
      { id: 'ep1_m2_o2', type: 'COLLECT', description: 'پرچم ایران را بردار (کلید Q)', targetValue: 1, targetEntity: 'flag_pickup', location: FLAG_POLE_POS, radius: 6 },
      { id: 'ep1_m2_o3', type: 'CARRY_FLAG', description: 'پرچم را به نقطه تجمع جنوبی میدان ببر', targetValue: 1, location: PLAZA_GATHER_SOUTH, radius: 7 },
    ],
    rewards: [
      { id: 'rw_ep1_m2_xp', type: 'xp', amount: 100, description: '۱۰۰ امتیاز تجربه', rarity: 'rare' },
      { id: 'rw_ep1_m2_un', type: 'unlock', amount: 1, itemId: 'unlock_hajreza_missions', description: 'باز شدن مأموریت‌های حاج‌رضا', rarity: 'rare' },
    ],
  },
  {
    id: 'ep1_main_3',
    title: 'اولین تجمع',
    description: 'مردم محله را دور پرچم جمع کن و نخستین شعار شب را با کلید F7 آغاز کن.',
    type: 'MAIN',
    episode: 1,
    act: 2,
    location: FLAG_POLE_POS,
    prerequisites: ['ep1_main_2'],
    unlocks: ['ep2_main_1'],
    tags: ['اپیزود۱', 'جمعیت'],
    objectives: [
      { id: 'ep1_m3_o1', type: 'GATHER_CROWD', description: '۱۰ نفر را دور خود جمع کن', targetValue: 10, unitLabel: 'نفر' },
      { id: 'ep1_m3_o2', type: 'CHANT', description: 'شعار اول را شروع کن (کلید F7)', targetValue: 1, unitLabel: '' },
      { id: 'ep1_m3_o3', type: 'SURVIVE', description: 'شعار و حضور در میدان را ادامه بده', targetValue: 20, unitLabel: 'ثانیه', targetEntity: 'chant' },
    ],
    rewards: [
      { id: 'rw_ep1_m3_xp', type: 'xp', amount: 150, description: '۱۵۰ امتیاز تجربه', rarity: 'rare' },
      { id: 'rw_ep1_m3_mo', type: 'morale', amount: 10, description: '+۱۰ روحیه جمعی', rarity: 'common' },
    ],
  },
  {
    id: 'ep1_side_1',
    title: 'کمک به خانواده',
    description: 'در ضلع جنوب‌غربی میدان با سارا و خانواده‌اش گفتگو کن و مسیر پناهگاه محله غربی را امن کن.',
    type: 'SIDE',
    episode: 1,
    act: 1,
    giver: 'SARA',
    location: getLandmarkPos('loc_02'),
    prerequisites: ['ep1_main_1'],
    tags: ['اپیزود۱', 'خانواده'],
    objectives: [
      { id: 'ep1_s1_o1', type: 'TALK_TO', description: 'در کوچه خانه سارا با او یا خانواده‌اش صحبت کن', targetValue: 1, targetEntity: 'SARA', location: getLandmarkPos('loc_02') },
      { id: 'ep1_s1_o2', type: 'ESCORT', description: 'آن‌ها را به پناهگاه محله غربی ببر', targetValue: 1, location: getLandmarkPos('loc_08'), radius: 8 },
    ],
    rewards: [
      { id: 'rw_ep1_s1_xp', type: 'xp', amount: 50, description: '۵۰ امتیاز تجربه', rarity: 'common' },
      { id: 'rw_ep1_s1_rel', type: 'relationship', amount: 5, targetCharacter: 'SARA', description: '+۵ رابطه با خانواده سارا', rarity: 'common' },
    ],
  },
  {
    id: 'ep1_side_2',
    title: 'پیدا کردن حاج‌رضا',
    description: 'پیرمردی با ریش سفید و عصای چوبی در ضلع شمال‌شرقی میدان ایستاده؛ به او کمک کن.',
    type: 'SIDE',
    episode: 1,
    act: 1,
    giver: 'HAJREZA',
    location: getLandmarkPos('loc_06'),
    prerequisites: ['ep1_main_1'],
    tags: ['اپیزود۱', 'حاج‌رضا'],
    objectives: [
      { id: 'ep1_s2_o1', type: 'EXPLORE', description: 'حاج‌رضا را در ضلع شمال‌شرقی میدان پیدا کن', targetValue: 1, location: getLandmarkPos('loc_06'), radius: 9 },
      { id: 'ep1_s2_o2', type: 'TALK_TO', description: 'با حاج‌رضا صحبت کن', targetValue: 1, targetEntity: 'HAJREZA', location: getLandmarkPos('loc_06') },
      { id: 'ep1_s2_o3', type: 'COLLECT', description: 'کیف یادگار حاج‌رضا را کنار بلوار شرقی پیدا کن', targetValue: 1, location: [26, 0, -4], radius: 7 },
    ],
    rewards: [
      { id: 'rw_ep1_s2_xp', type: 'xp', amount: 75, description: '۷۵ امتیاز تجربه', rarity: 'common' },
      { id: 'rw_ep1_s2_rel', type: 'relationship', amount: 10, targetCharacter: 'HAJREZA', description: '+۱۰ رابطه با حاج‌رضا', rarity: 'rare' },
    ],
  },
  {
    id: 'ep1_dyn_1',
    title: 'باران اول',
    description: 'باران شروع شده است؛ پرچم را زیر سرپناه شمال‌غربی میدان ببر و خشک نگه دار.',
    type: 'DYNAMIC',
    episode: 1,
    act: 2,
    timeLimit: 300,
    canFail: true,
    location: getLandmarkPos('loc_05'),
    tags: ['اپیزود۱', 'باران'],
    objectives: [
      { id: 'ep1_d1_o1', type: 'CARRY_FLAG', description: 'پرچم را به سرپناه باران اول ببر', targetValue: 1, location: getLandmarkPos('loc_05'), radius: 8 },
      { id: 'ep1_d1_o2', type: 'SURVIVE', description: 'زیر سرپناه صبر کن تا باران آرام شود', targetValue: 25, unitLabel: 'ثانیه' },
    ],
    rewards: [
      { id: 'rw_ep1_d1_xp', type: 'xp', amount: 50, description: '۵۰ امتیاز تجربه', rarity: 'common' },
      { id: 'rw_ep1_d1_mo', type: 'morale', amount: 5, description: '+۵ روحیه جمعی', rarity: 'common' },
    ],
  },
];

interface SimpleEpSpec {
  readonly id: string;
  readonly title: string;
  readonly desc: string;
  readonly type: MissionConfig['type'];
  readonly ep: number;
  readonly act: number;
  readonly pre?: readonly string[];
  readonly unlocks?: readonly string[];
  readonly objType: MissionConfig['objectives'][number]['type'];
  readonly objText: string;
  readonly target: number;
  readonly loc: readonly [number, number, number];
  readonly xp: number;
  readonly morale?: number;
  readonly timeLimit?: number;
  readonly giver?: MissionConfig['giver'];
  readonly targetEntity?: string;
}

function buildEpMission(s: SimpleEpSpec): MissionConfig {
  const rewards: MissionConfig['rewards'][number][] = [
    {
      id: `rw_${s.id}_xp`,
      type: 'xp',
      amount: s.xp,
      description: `${s.xp} امتیاز تجربه`,
      rarity: s.xp >= 300 ? 'epic' : s.xp >= 150 ? 'rare' : 'common',
    },
  ];
  if (s.morale) {
    rewards.push({
      id: `rw_${s.id}_mo`,
      type: 'morale',
      amount: s.morale,
      description: `+${s.morale} روحیه جمعی`,
      rarity: 'rare',
    });
  }
  return {
    id: s.id,
    title: s.title,
    description: s.desc,
    type: s.type,
    episode: s.ep,
    act: s.act,
    prerequisites: s.pre,
    unlocks: s.unlocks,
    location: s.loc,
    giver: s.giver ?? null,
    timeLimit: s.timeLimit ?? null,
    tags: [`اپیزود${s.ep}`],
    objectives: [
      {
        id: `${s.id}_o1`,
        type: s.objType,
        description: s.objText,
        targetValue: s.target,
        location: s.loc,
        radius: 8,
        targetEntity: s.targetEntity,
      },
    ],
    rewards,
  };
}

const EPISODE_2_TO_10_SPECS: readonly SimpleEpSpec[] = [
  // اپیزود ۲: «اولین پرچم» (هوای ابری و باد ۳.۴، محوریت حاج‌رضا)
  { id: 'ep2_main_1', title: 'ملاقات با حاج‌رضا', desc: 'در ضلع شمال‌شرقی میدان با حاج‌رضا دیدار کن و درباره تاریخ پرچم بپرس.', type: 'MAIN', ep: 2, act: 1, pre: ['ep1_main_3'], unlocks: ['ep2_main_2', 'ep2_side_1'], objType: 'TALK_TO', objText: 'با حاج‌رضا ملاقات کن', target: 1, loc: getLandmarkPos('loc_06'), xp: 120, giver: 'HAJREZA', targetEntity: 'HAJREZA' },
  { id: 'ep2_main_2', title: 'داستان جنگ اول', desc: 'پای خاطرات حاج‌رضا از روزهای ایستادگی در جنگ اول بنشین.', type: 'MAIN', ep: 2, act: 1, pre: ['ep2_main_1'], unlocks: ['ep2_main_3', 'ep2_side_2'], objType: 'TALK_TO', objText: 'داستان جنگ اول را از حاج‌رضا بشنو', target: 1, loc: getLandmarkPos('loc_06'), xp: 140, giver: 'HAJREZA', targetEntity: 'HAJREZA' },
  { id: 'ep2_main_3', title: 'پرچم افراشته میدان', desc: 'پرچم ایران را در باد ابری میدان مرکزی بر دوش بگذار و استوار نگه دار.', type: 'MAIN', ep: 2, act: 2, pre: ['ep2_main_2'], unlocks: ['ep3_main_1', 'ep2_chal_1'], objType: 'CARRY_FLAG', objText: 'پرچم را ۳۰ ثانیه در میدان بالا نگه دار', target: 30, loc: FLAG_POLE_POS, xp: 200, morale: 10 },
  { id: 'ep2_side_1', title: 'پیدا کردن پارچه', desc: 'پارچه‌های سه‌رنگ را از کارگاه خیاطی خیابان غربی جمع کن.', type: 'SIDE', ep: 2, act: 1, pre: ['ep2_main_1'], objType: 'COLLECT', objText: 'پارچه سه‌رنگ را از کارگاه خیاطی بردار', target: 1, loc: getLandmarkPos('loc_09'), xp: 90, giver: 'HAJREZA' },
  { id: 'ep2_side_2', title: 'دوخت پرچم', desc: 'پارچه‌ها را به کوچه خانه سارا برسان تا مادران محله پرچم را بدوزند.', type: 'SIDE', ep: 2, act: 2, pre: ['ep2_side_1'], objType: 'DELIVER', objText: 'پارچه‌ها را به کوچه خانه سارا برسان', target: 1, loc: getLandmarkPos('loc_02'), xp: 110, giver: 'SARA' },
  { id: 'ep2_chal_1', title: 'پرچم را ۱۰ دقیقه بالا نگه دار', desc: 'پایداری علم‌دار را با نگه داشتن مداوم پرچم ثابت کن.', type: 'CHALLENGE', ep: 2, act: 2, pre: ['ep2_main_3'], objType: 'CARRY_FLAG', objText: 'پرچم را به مدت ۶۰۰ ثانیه بالا نگه دار', target: 600, loc: FLAG_POLE_POS, xp: 250, morale: 12 },

  // اپیزود ۳: «خیابان‌های بیدار» (مه شبانه، محوریت مهدی آتش‌نشان با لباس نارنجی و کلاه زرد)
  { id: 'ep3_main_1', title: 'معرفی مهدی', desc: 'مهدی آتش‌نشان با لباس نارنجی و کلاه زرد را در ایستگاه آتش‌نشانی شرق ملاقات کن.', type: 'MAIN', ep: 3, act: 1, pre: ['ep2_main_3'], unlocks: ['ep3_main_2', 'ep3_side_1'], objType: 'TALK_TO', objText: 'با مهدی در ایستگاه آتش‌نشانی شرق صحبت کن', target: 1, loc: getLandmarkPos('loc_11'), xp: 150, giver: 'MEHDI', targetEntity: 'MEHDI' },
  { id: 'ep3_main_2', title: 'نجات خانواده', desc: 'به همراه مهدی خانواده گرفتار را به پناهگاه محله غربی برسان.', type: 'MAIN', ep: 3, act: 1, pre: ['ep3_main_1'], unlocks: ['ep3_main_3', 'ep3_side_2'], objType: 'ESCORT', objText: 'خانواده را به پناهگاه محله غربی اسکورت کن', target: 1, loc: getLandmarkPos('loc_08'), xp: 200, morale: 10 },
  { id: 'ep3_main_3', title: 'خاموش کردن آتش', desc: 'در تقاطع حریق شب سوم در محور شرقی به تیم امداد کمک کن.', type: 'MAIN', ep: 3, act: 2, pre: ['ep3_main_2'], unlocks: ['ep4_main_1', 'ep3_dyn_1'], objType: 'DEFEND', objText: 'تقاطع حریق شب سوم را ۲۵ ثانیه امن نگه دار', target: 25, loc: getLandmarkPos('loc_12'), xp: 240, morale: 12 },
  { id: 'ep3_side_1', title: 'کمک به آتش‌نشان‌ها', desc: 'تجهیزات امداد را به ایستگاه آتش‌نشانی شرق برسان.', type: 'SIDE', ep: 3, act: 1, pre: ['ep3_main_1'], objType: 'DELIVER', objText: 'بسته امداد را به ایستگاه مهدی برسان', target: 1, loc: getLandmarkPos('loc_11'), xp: 110, giver: 'MEHDI' },
  { id: 'ep3_side_2', title: 'بررسی شیر آتش‌نشانی', desc: 'شیر آتش‌نشانی قرمز حاشیه بلوار جنوبی را بررسی و کپسول اضطراری را بردار.', type: 'SIDE', ep: 3, act: 1, pre: ['ep3_main_1'], objType: 'COLLECT', objText: 'کپسول اضطراری کنار شیر آتش‌نشانی را بردار', target: 1, loc: FIRE_HYDRANT_SOUTH_POS, xp: 95, giver: 'MEHDI' },
  { id: 'ep3_dyn_1', title: 'انفجار دوم', desc: 'صدای انفجار دوم شنیده شد؛ سریعاً به بلوار شمالی برو و مردم را آرام کن.', type: 'DYNAMIC', ep: 3, act: 2, pre: ['ep3_main_2'], objType: 'PROTECT', objText: '۳۰ ثانیه از جمعیت در بلوار شمالی محافظت کن', target: 30, loc: getLandmarkPos('loc_03'), xp: 160, morale: 10, timeLimit: 240 },

  // اپیزود ۴: «باران و پرچم» (باران سنگین مقاومتی، محوریت فاطمه معلم با چادر مشکی)
  { id: 'ep4_main_1', title: 'معرفی فاطمه', desc: 'فاطمه معلم مهربان محله را کنار مدرسه قدیمی در تقاطع بلوار شمالی پیدا کن.', type: 'MAIN', ep: 4, act: 1, pre: ['ep3_main_3'], unlocks: ['ep4_main_2', 'ep4_side_1'], objType: 'TALK_TO', objText: 'در مدرسه قدیمی شمالی با فاطمه گفتگو کن', target: 1, loc: getLandmarkPos('loc_13'), xp: 160, giver: 'FATEMEH', targetEntity: 'FATEMEH' },
  { id: 'ep4_main_2', title: 'کلاس درس در خیابان', desc: 'در حاشیه بلوار شمالی محیط امنی برای کلاس شبانه بچه‌ها زیر نور چراغ‌ها حفظ کن.', type: 'MAIN', ep: 4, act: 1, pre: ['ep4_main_1'], unlocks: ['ep4_main_3', 'ep4_side_2'], objType: 'PROTECT', objText: '۳۰ ثانیه از کلاس درس خیابانی فاطمه محافظت کن', target: 30, loc: getLandmarkPos('loc_13'), xp: 200, morale: 12 },
  { id: 'ep4_main_3', title: 'پرچم در باران', desc: 'در زیر باران سنگین شبانه پرچم خیس و سنگین را استوار بر فراز میدان نگه دار.', type: 'MAIN', ep: 4, act: 2, pre: ['ep4_main_2'], unlocks: ['ep5_main_1', 'ep4_chal_1'], objType: 'CARRY_FLAG', objText: 'زیر باران پرچم را ۴۰ ثانیه بالا نگه دار', target: 40, loc: FLAG_POLE_POS, xp: 260, morale: 15 },
  { id: 'ep4_side_1', title: 'چتر برای بچه‌ها', desc: 'چترهای جمع‌آوری‌شده را به کلاس شبانه فاطمه برسان.', type: 'SIDE', ep: 4, act: 1, pre: ['ep4_main_1'], objType: 'DELIVER', objText: 'چترها را به مدرسه قدیمی فاطمه تحویل بده', target: 1, loc: getLandmarkPos('loc_13'), xp: 115, giver: 'FATEMEH' },
  { id: 'ep4_side_2', title: 'پخش چای بین جمعیت', desc: 'چای داغ ایستگاه صلواتی را در شب بارانی به جمعیت میدان برسان.', type: 'SIDE', ep: 4, act: 2, pre: ['ep4_main_1'], objType: 'DELIVER', objText: 'فلاکس چای را به ایستگاه چای صلواتی میدان ببر', target: 1, loc: getLandmarkPos('loc_14'), xp: 120, morale: 8, giver: 'FATEMEH' },
  { id: 'ep4_chal_1', title: 'در باران شعار بده', desc: 'در دل باران شبانه شعار امید را با جمعیت سر بده (کلید F7).', type: 'CHALLENGE', ep: 4, act: 2, pre: ['ep4_main_3'], objType: 'CHANT', objText: 'به مدت ۳۰ ثانیه شعار بده (کلید F7)', target: 30, loc: FLAG_POLE_POS, xp: 220, morale: 10 },

  // اپیزود ۵: «۴۰۰ شهر» (آسمان پرستاره، محوریت یوسف اسکیت‌باز با کلاه قرمز برعکس)
  { id: 'ep5_main_1', title: 'معرفی یوسف', desc: 'یوسف اسکیت‌باز با کلاه قرمز و چرخ‌های اسکیت را در پیست بلوار جنوبی پیدا کن.', type: 'MAIN', ep: 5, act: 1, pre: ['ep4_main_3'], unlocks: ['ep5_main_2', 'ep5_side_1'], objType: 'TALK_TO', objText: 'در پیست اسکیت بلوار جنوبی با یوسف صحبت کن', target: 1, loc: getLandmarkPos('loc_15'), xp: 170, giver: 'YOUSEF', targetEntity: 'YOUSEF' },
  { id: 'ep5_main_2', title: 'اسکیت با پرچم', desc: 'به همراه یوسف پرچم را در طول بلوار آزادی جنوبی بگردان تا مردم بپیوندند.', type: 'MAIN', ep: 5, act: 1, pre: ['ep5_main_1'], unlocks: ['ep5_main_3', 'ep5_side_2'], objType: 'CARRY_FLAG', objText: 'پرچم را ۳۵ ثانیه در بلوار جنوبی بگردان', target: 35, loc: getLandmarkPos('loc_15'), xp: 230, morale: 12 },
  { id: 'ep5_main_3', title: 'اتصال شهرها', desc: 'پیام همبستگی را به برج ارتباطی ۴۰۰ شهر در بلوار شرقی برسان.', type: 'MAIN', ep: 5, act: 2, pre: ['ep5_main_2'], unlocks: ['ep6_main_1', 'ep5_dyn_1'], objType: 'DELIVER', objText: 'پیام اتحاد را به برج ارتباطی بلوار شرقی برسان', target: 1, loc: getLandmarkPos('loc_16'), xp: 280, morale: 15 },
  { id: 'ep5_side_1', title: 'پیام به شهر دیگر', desc: 'بسته پیامی را به تقاطع بلوار شرقی تحویل بده.', type: 'SIDE', ep: 5, act: 1, pre: ['ep5_main_1'], objType: 'DELIVER', objText: 'پیام را به داروخانه و پیک شرقی برسان', target: 1, loc: getLandmarkPos('loc_07'), xp: 120, giver: 'YOUSEF' },
  { id: 'ep5_side_2', title: 'دریافت پاسخ', desc: 'پاسخ پرشور شهرهای دیگر را از برج ارتباطی شرقی دریافت کن.', type: 'SIDE', ep: 5, act: 2, pre: ['ep5_side_1'], objType: 'COLLECT', objText: 'نامه‌های پاسخ را از برج ارتباطی تحویل بگیر', target: 1, loc: getLandmarkPos('loc_16'), xp: 130, giver: 'YOUSEF' },
  { id: 'ep5_dyn_1', title: 'مسابقه اسکیت', desc: 'یوسف تو را به یک رقابت سریع تا تقاطع فواره پارک جنوبی دعوت کرده است!', type: 'DYNAMIC', ep: 5, act: 2, pre: ['ep5_main_1'], objType: 'REACH_LOCATION', objText: 'پیش از پایان زمان به فواره پارک جنوبی برس', target: 1, loc: getLandmarkPos('loc_21'), xp: 170, timeLimit: 180 },

  // اپیزود ۶: «سقوط و برخاستن» (برف شبانه، محوریت دکتر نوری با کت قهوه‌ای و عینک گرد طلایی)
  { id: 'ep6_main_1', title: 'بحران روحیه', desc: 'در بارش برف شبانه وضعیت گوشه‌وکنار میدان مرکزی را بررسی کن.', type: 'MAIN', ep: 6, act: 1, pre: ['ep5_main_3'], unlocks: ['ep6_main_2', 'ep6_side_1'], objType: 'EXPLORE', objText: 'ضلع شمال‌غربی میدان را بررسی کن', target: 1, loc: getLandmarkPos('loc_05'), xp: 180 },
  { id: 'ep6_main_2', title: 'معرفی دکتر نوری', desc: 'با دکتر نوری روانشناس در کلینیک آرامش بلوار غربی درباره بازگرداندن امید مشورت کن.', type: 'MAIN', ep: 6, act: 1, pre: ['ep6_main_1'], unlocks: ['ep6_main_3', 'ep6_side_2'], objType: 'TALK_TO', objText: 'در بلوار غربی با دکتر نوری صحبت کن', target: 1, loc: getLandmarkPos('loc_17'), xp: 210, giver: 'DRNOURI', targetEntity: 'DRNOURI' },
  { id: 'ep6_main_3', title: 'بازگرداندن امید', desc: 'با شعار همبستگی (کلید F7) و پرچم افراشته، روحیه مردم را دوباره زنده کن.', type: 'MAIN', ep: 6, act: 2, pre: ['ep6_main_2'], unlocks: ['ep7_main_1', 'ep6_chal_1'], objType: 'CHANT', objText: '۲۵ ثانیه شعار امید در جمع سر بده (کلید F7)', target: 25, loc: FLAG_POLE_POS, xp: 300, morale: 20 },
  { id: 'ep6_side_1', title: 'گفتگو با ناامیدها', desc: 'در خیابان غربی پای درددل مردم خسته بنشین و امید را زنده نگه دار.', type: 'SIDE', ep: 6, act: 1, pre: ['ep6_main_1'], objType: 'TALK_TO', objText: 'با یکی از شهروندان گفتگو کن', target: 1, loc: [-24, 0, 4], xp: 130, giver: 'DRNOURI', targetEntity: 'ANY_NPC' },
  { id: 'ep6_side_2', title: 'پیدا کردن دلایل امید', desc: 'یادداشت‌های امیدبخش مردم را از دیوار بلوار شمالی بخوان.', type: 'SIDE', ep: 6, act: 2, pre: ['ep6_main_2'], objType: 'COLLECT', objText: 'یادداشت‌های دیوار امید را بردار', target: 1, loc: getLandmarkPos('loc_18'), xp: 140, morale: 10, giver: 'DRNOURI' },
  { id: 'ep6_chal_1', title: 'روحیه را به اوج برسان', desc: 'با ایستادگی و شعار در برف شبانه، جمعیت ۲۰۰ نفری را همراه کن.', type: 'CHALLENGE', ep: 6, act: 2, pre: ['ep6_main_3'], objType: 'GATHER_CROWD', objText: 'تجمع پرشور ۲۰۰ نفری بساز', target: 200, loc: FLAG_POLE_POS, xp: 280, morale: 15 },

  // اپیزود ۷: «شب دویستم» (باد نیرومند حماسی، جمعیت هدف ۲۶۰۰ نفر)
  { id: 'ep7_main_1', title: 'آماده‌سازی بزرگترین تجمع', desc: 'میدان اصلی را برای حضور تاریخی شب دویستم آماده کن.', type: 'MAIN', ep: 7, act: 1, pre: ['ep6_main_3'], unlocks: ['ep7_main_2', 'ep7_side_1'], objType: 'GATHER_CROWD', objText: '۵۰۰ نفر را در میدان گرد هم بیاور', target: 500, loc: FLAG_POLE_POS, xp: 320, morale: 15 },
  { id: 'ep7_main_2', title: 'علم حماسی شب دویستم', desc: 'در باد نیرومند شب دویستم، پرچم را استوار در قلب میدان برافراز.', type: 'MAIN', ep: 7, act: 1, pre: ['ep7_main_1'], unlocks: ['ep7_main_3', 'ep7_side_2'], objType: 'CARRY_FLAG', objText: 'پرچم را ۴۵ ثانیه در میدان برافراشته نگه دار', target: 45, loc: FLAG_POLE_POS, xp: 400, morale: 20 },
  { id: 'ep7_main_3', title: 'شب دویستم', desc: 'در بزرگ‌ترین شب حماسه در سکوی شمالی میدان استوار بمان.', type: 'MAIN', ep: 7, act: 2, pre: ['ep7_main_2'], unlocks: ['ep8_main_1', 'ep7_chal_1'], objType: 'SURVIVE', objText: '۴۵ ثانیه در شکوه شب دویستم استوار بمان', target: 45, loc: getLandmarkPos('loc_19'), xp: 500, morale: 25 },
  { id: 'ep7_side_1', title: 'هماهنگی شهرها', desc: 'زمان دقیق برافراشتن پرچم را با برج ارتباطی ۴۰۰ شهر هماهنگ کن.', type: 'SIDE', ep: 7, act: 1, pre: ['ep7_main_1'], objType: 'DELIVER', objText: 'پیام هماهنگی را به برج ارتباطی برسان', target: 1, loc: getLandmarkPos('loc_16'), xp: 160, giver: 'YOUSEF' },
  { id: 'ep7_side_2', title: 'دعوت از همه', desc: 'از تقاطع سپیده‌دم غرب بازدید کن و مردم محله غربی را دعوت کن.', type: 'SIDE', ep: 7, act: 1, pre: ['ep7_main_1'], objType: 'EXPLORE', objText: 'به تقاطع سپیده‌دم غرب برو', target: 1, loc: getLandmarkPos('loc_26'), xp: 160, giver: 'SARA' },
  { id: 'ep7_chal_1', title: '۱۰۰۰۰ نفر را جمع کن', desc: 'میدان را با دریایی از ۱۰ هزار انسان همراه کن.', type: 'CHALLENGE', ep: 7, act: 2, pre: ['ep7_main_3'], objType: 'GATHER_CROWD', objText: 'به جمعیت ۱۰٬۰۰۰ نفر برس', target: 10000, loc: FLAG_POLE_POS, xp: 600, morale: 25 },

  // اپیزود ۸: «علم بر زمین نمی‌ماند» (طوفان شدید و رعد و برق)
  { id: 'ep8_main_1', title: 'آخرین روز جنگ', desc: 'در قلب طوفان آخرین شب، در جایگاه مرکزی میدان حضور داشته باش.', type: 'MAIN', ep: 8, act: 1, pre: ['ep7_main_3'], unlocks: ['ep8_main_2', 'ep8_side_1'], objType: 'REACH_LOCATION', objText: 'به جایگاه مرکزی میدان برو', target: 1, loc: FLAG_POLE_POS, xp: 300 },
  { id: 'ep8_main_2', title: 'حفظ پرچم', desc: 'علم را در تندباد و رعد و برق تا دمیدن سپیده پیروزی بر دوش نگه دار.', type: 'MAIN', ep: 8, act: 1, pre: ['ep8_main_1'], unlocks: ['ep8_main_3', 'ep8_side_2'], objType: 'PROTECT', objText: '۳۵ ثانیه با پرچم در میدان از علم محافظت کن', target: 35, loc: FLAG_POLE_POS, xp: 350, targetEntity: 'flag' },
  { id: 'ep8_main_3', title: 'پایان جنگ', desc: 'خبر پایان جنگ را با فریاد شادی و صلح (کلید F7) در کنار جمعیت جشن بگیر.', type: 'MAIN', ep: 8, act: 2, pre: ['ep8_main_2'], unlocks: ['ep9_main_1'], objType: 'CHANT', objText: '۲۰ ثانیه فریاد شادی و صلح سر بده (کلید F7)', target: 20, loc: FLAG_POLE_POS, xp: 450, morale: 30 },
  { id: 'ep8_side_1', title: 'خداحافظی با شخصیت‌ها', desc: 'در ضلع جنوب‌شرقی میدان با همراهان ۲۰۰ شب گفتگو کن و سپاس بگو.', type: 'SIDE', ep: 8, act: 2, pre: ['ep8_main_2'], objType: 'TALK_TO', objText: 'با یکی از همراهان اصلی گفتگو کن', target: 1, loc: getLandmarkPos('loc_14'), xp: 180, targetEntity: 'ANY_NPC' },
  { id: 'ep8_side_2', title: 'ثبت خاطرات', desc: 'یادگاری‌های آخرین شب را در کنج شمال‌غربی میدان ثبت کن.', type: 'SIDE', ep: 8, act: 2, pre: ['ep8_main_2'], objType: 'COLLECT', objText: 'دفترچه یادگاری شب آخر را بردار', target: 1, loc: getLandmarkPos('loc_05'), xp: 170 },

  // اپیزود ۹: «خاطره‌ها» (شب آرام و نسیم ملایم)
  { id: 'ep9_main_1', title: 'بازگشت به زندگی', desc: 'در بلوار آزادی جنوبی آرام پس از جنگ قدم بزن و زنده شدن شهر را ببین.', type: 'MAIN', ep: 9, act: 1, pre: ['ep8_main_3'], unlocks: ['ep9_main_2', 'ep9_side_1'], objType: 'EXPLORE', objText: 'در بلوار آزادی جنوبی قدم بزن', target: 1, loc: getLandmarkPos('loc_04'), xp: 280 },
  { id: 'ep9_main_2', title: 'دیدار مجدد', desc: 'یاران قدیمی را دوباره در کنار چهارراه حاج‌رضا در میدان ملاقات کن.', type: 'MAIN', ep: 9, act: 1, pre: ['ep9_main_1'], unlocks: ['ep9_main_3', 'ep9_side_2'], objType: 'TALK_TO', objText: 'با یاران قدیم دیدار و گفتگو کن', target: 1, loc: getLandmarkPos('loc_06'), xp: 300, targetEntity: 'ANY_NPC' },
  { id: 'ep9_main_3', title: 'میراث شب‌ها', desc: 'لوح یادبود ۲۰۰ شب حماسه را در پای میله پرچم مرکز میدان نصب کن.', type: 'MAIN', ep: 9, act: 2, pre: ['ep9_main_2'], unlocks: ['ep10_main_1'], objType: 'DELIVER', objText: 'یادبود را در مرکز میدان قرار بده', target: 1, loc: FLAG_POLE_POS, xp: 360, morale: 15 },
  { id: 'ep9_side_1', title: 'بازدید از مکان‌های خاطره‌انگیز', desc: 'به سرپناه باران شب اول سری بزن و خاطرات را مرور کن.', type: 'SIDE', ep: 9, act: 1, pre: ['ep9_main_1'], objType: 'EXPLORE', objText: 'از سرپناه باران اول بازدید کن', target: 1, loc: getLandmarkPos('loc_05'), xp: 150 },
  { id: 'ep9_side_2', title: 'نوشتن خاطرات', desc: 'در چهارراه کتاب و نور روایت خودت از ۲۰۰ شب را ثبت کن.', type: 'SIDE', ep: 9, act: 2, pre: ['ep9_main_2'], objType: 'COLLECT', objText: 'صفحات کتاب خاطرات را تکمیل کن', target: 1, loc: getLandmarkPos('loc_28'), xp: 160 },

  // اپیزود ۱۰: «فردا» (سپیده‌دم صاف و روشن، جمعیت هدف ۳۵۰۰ نفر)
  { id: 'ep10_main_1', title: 'نسل بعد', desc: 'پرچم را در گذرگاه نسل فردا به دست نوجوانان بسپار تا راه ادامه یابد.', type: 'MAIN', ep: 10, act: 1, pre: ['ep9_main_3'], unlocks: ['ep10_main_2'], objType: 'DELIVER', objText: 'پرچم یادگار را به گذرگاه نسل فردا برسان', target: 1, loc: getLandmarkPos('loc_29'), xp: 350 },
  { id: 'ep10_main_2', title: 'پرچم همچنان بالاست', desc: 'برای آخرین بار زیر آسمان سپیده‌دم شهر پرچم را در میدان برافراز.', type: 'MAIN', ep: 10, act: 2, pre: ['ep10_main_1'], unlocks: ['ep10_main_3'], objType: 'CARRY_FLAG', objText: 'پرچم را ۲۵ ثانیه در میدان فردا برافراز', target: 25, loc: FLAG_POLE_POS, xp: 450, morale: 25 },
  { id: 'ep10_main_3', title: 'پایان‌بندی', desc: 'بر سکوی افق فردا در شمال میدان بایست و حماسه ۲۰۰ شب را جاودانه کن.', type: 'MAIN', ep: 10, act: 2, pre: ['ep10_main_2'], unlocks: ['hidden_201_nights'], objType: 'REACH_LOCATION', objText: 'بر سکوی افق فردا بایست', target: 1, loc: getLandmarkPos('loc_30'), xp: 600, morale: 30 },
];

export const EPISODE_MISSIONS: readonly MissionConfig[] = [
  ...EPISODE_1_MISSIONS,
  ...EPISODE_2_TO_10_SPECS.map(buildEpMission),
];

/** دریافت مأموریت‌های یک اپیزود خاص برای بارگذاری تدریجی */
export function getEpisodeMissionConfigs(episode: number): MissionConfig[] {
  return EPISODE_MISSIONS.filter((m) => m.episode === episode);
}
