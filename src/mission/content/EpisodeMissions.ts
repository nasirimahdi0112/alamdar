import type { MissionConfig } from '@/mission/types';

/**
 * تمام مأموریت‌های داستانی اپیزودهای ۱ تا ۱۰ بازی «علم‌دار: ۲۰۰ شب حماسه»
 * شامل مأموریت‌های اصلی، فرعی، پویا و چالشی ویژه هر اپیزود
 */

const EPISODE_1_MISSIONS: readonly MissionConfig[] = [
  {
    id: 'ep1_main_1',
    title: 'بیداری',
    description: 'از خانه بیرون برو و ببین در خیابان‌های شب اول چه اتفاقی افتاده است.',
    type: 'MAIN',
    episode: 1,
    act: 1,
    location: [0, 0, 12],
    unlocks: ['ep1_main_2', 'ep1_side_1', 'ep1_side_2'],
    tags: ['اپیزود۱', 'آغاز'],
    objectives: [
      { id: 'ep1_m1_o1', type: 'REACH_LOCATION', description: 'از خانه خارج شو', targetValue: 1, location: [0, 0, 10], radius: 6 },
      { id: 'ep1_m1_o2', type: 'REACH_LOCATION', description: 'به خیابان اصلی برو', targetValue: 1, location: [0, 0, 26], radius: 7 },
      { id: 'ep1_m1_o3', type: 'TALK_TO', description: 'با اولین نفر صحبت کن', targetValue: 1, targetEntity: 'ANY_NPC', location: [6, 0, 24], radius: 6 },
    ],
    rewards: [{ id: 'rw_ep1_m1_xp', type: 'xp', amount: 50, description: '۵۰ امتیاز تجربه', rarity: 'common' }],
  },
  {
    id: 'ep1_main_2',
    title: 'اولین پرچم',
    description: 'پرچم را در میدان پیدا کن، بر دوش بگذار و به قلب میدان ببر.',
    type: 'MAIN',
    episode: 1,
    act: 1,
    location: [0, 0, 0],
    prerequisites: ['ep1_main_1'],
    unlocks: ['ep1_main_3', 'char_hajreza_1'],
    tags: ['اپیزود۱', 'پرچم'],
    objectives: [
      { id: 'ep1_m2_o1', type: 'EXPLORE', description: 'پرچم را پیدا کن', targetValue: 1, location: [0, 0, -4], radius: 9 },
      { id: 'ep1_m2_o2', type: 'COLLECT', description: 'پرچم را بردار (کلید Q)', targetValue: 1, targetEntity: 'flag_pickup', location: [0, 0, -4], radius: 6 },
      { id: 'ep1_m2_o3', type: 'CARRY_FLAG', description: 'پرچم را به مرکز میدان ببر', targetValue: 1, location: [0, 0, 6], radius: 8 },
    ],
    rewards: [
      { id: 'rw_ep1_m2_xp', type: 'xp', amount: 100, description: '۱۰۰ امتیاز تجربه', rarity: 'rare' },
      { id: 'rw_ep1_m2_un', type: 'unlock', amount: 1, itemId: 'unlock_hajreza_missions', description: 'باز شدن مأموریت‌های حاج‌رضا', rarity: 'rare' },
    ],
  },
  {
    id: 'ep1_main_3',
    title: 'اولین تجمع',
    description: 'مردم محله را دور پرچم جمع کن و نخستین شعار شب را آغاز کن.',
    type: 'MAIN',
    episode: 1,
    act: 2,
    location: [0, 0, 0],
    prerequisites: ['ep1_main_2'],
    unlocks: ['ep2_main_1'],
    tags: ['اپیزود۱', 'جمعیت'],
    objectives: [
      { id: 'ep1_m3_o1', type: 'GATHER_CROWD', description: '۱۰ نفر را دور خود جمع کن', targetValue: 10, unitLabel: 'نفر' },
      { id: 'ep1_m3_o2', type: 'CHANT', description: 'شعار اول را شروع کن (کلید F2)', targetValue: 1, unitLabel: '' },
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
    description: 'به خانواده‌ات کمک کن تا با آرامش به پناهگاه محله برسند.',
    type: 'SIDE',
    episode: 1,
    act: 1,
    giver: 'SARA',
    location: [-24, 0, 18],
    prerequisites: ['ep1_main_1'],
    tags: ['اپیزود۱', 'خانواده'],
    objectives: [
      { id: 'ep1_s1_o1', type: 'TALK_TO', description: 'با خانواده صحبت کن', targetValue: 1, targetEntity: 'SARA', location: [-16, 0, 14] },
      { id: 'ep1_s1_o2', type: 'ESCORT', description: 'آن‌ها را به پناهگاه محله ببر', targetValue: 1, location: [-28, 0, 22], radius: 8 },
    ],
    rewards: [
      { id: 'rw_ep1_s1_xp', type: 'xp', amount: 50, description: '۵۰ امتیاز تجربه', rarity: 'common' },
      { id: 'rw_ep1_s1_rel', type: 'relationship', amount: 5, targetCharacter: 'SARA', description: '+۵ رابطه با خانواده سارا', rarity: 'common' },
    ],
  },
  {
    id: 'ep1_side_2',
    title: 'پیدا کردن حاج‌رضا',
    description: 'پیرمردی با عصا در خیابان ایستاده است؛ به او کمک کن و عصایش را بیاب.',
    type: 'SIDE',
    episode: 1,
    act: 1,
    giver: 'HAJREZA',
    location: [24, 0, -14],
    prerequisites: ['ep1_main_1'],
    tags: ['اپیزود۱', 'حاج‌رضا'],
    objectives: [
      { id: 'ep1_s2_o1', type: 'EXPLORE', description: 'حاج‌رضا را در خیابان شرقی پیدا کن', targetValue: 1, location: [22, 0, -12], radius: 9 },
      { id: 'ep1_s2_o2', type: 'TALK_TO', description: 'با حاج‌رضا صحبت کن', targetValue: 1, targetEntity: 'HAJREZA', location: [22, 0, -12] },
      { id: 'ep1_s2_o3', type: 'COLLECT', description: 'عصای حاج‌رضا را پیدا کن', targetValue: 1, location: [30, 0, -20], radius: 6 },
    ],
    rewards: [
      { id: 'rw_ep1_s2_xp', type: 'xp', amount: 75, description: '۷۵ امتیاز تجربه', rarity: 'common' },
      { id: 'rw_ep1_s2_rel', type: 'relationship', amount: 10, targetCharacter: 'HAJREZA', description: '+۱۰ رابطه با حاج‌رضا', rarity: 'rare' },
    ],
  },
  {
    id: 'ep1_dyn_1',
    title: 'باران اول',
    description: 'باران شروع شده است؛ پرچم را زیر سرپناه ببر و خشک نگه دار.',
    type: 'DYNAMIC',
    episode: 1,
    act: 2,
    timeLimit: 300,
    canFail: true,
    location: [-14, 0, -18],
    tags: ['اپیزود۱', 'باران'],
    objectives: [
      { id: 'ep1_d1_o1', type: 'CARRY_FLAG', description: 'پرچم را به سرپناه ببر', targetValue: 1, location: [-14, 0, -18], radius: 8 },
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
  // اپیزود ۲: «اولین پرچم»
  { id: 'ep2_main_1', title: 'ملاقات با حاج‌رضا', desc: 'در میدان با حاج‌رضا دیدار کن و درباره تاریخ پرچم بپرس.', type: 'MAIN', ep: 2, act: 1, pre: ['ep1_main_3'], unlocks: ['ep2_main_2', 'ep2_side_1'], objType: 'TALK_TO', objText: 'با حاج‌رضا ملاقات کن', target: 1, loc: [18, 0, -10], xp: 120, giver: 'HAJREZA', targetEntity: 'HAJREZA' },
  { id: 'ep2_main_2', title: 'داستان جنگ اول', desc: 'پای خاطرات حاج‌رضا از روزهای ایستادگی در جنگ اول بنشین.', type: 'MAIN', ep: 2, act: 1, pre: ['ep2_main_1'], unlocks: ['ep2_main_3', 'ep2_side_2'], objType: 'TALK_TO', objText: 'داستان جنگ اول را بشنو', target: 1, loc: [20, 0, -12], xp: 140, giver: 'HAJREZA', targetEntity: 'HAJREZA' },
  { id: 'ep2_main_3', title: 'پرچم ۴ متری', desc: 'پرچم بلند ۴ متری محله را در میدان مرکزی برافراز.', type: 'MAIN', ep: 2, act: 2, pre: ['ep2_main_2'], unlocks: ['ep3_main_1', 'ep2_chal_1'], objType: 'CARRY_FLAG', objText: 'پرچم ۴ متری را ۳۰ ثانیه بالا نگه دار', target: 30, loc: [0, 0, 0], xp: 200, morale: 10 },
  { id: 'ep2_side_1', title: 'پیدا کردن پارچه', desc: 'پارچه‌های سه رنگ را از خیاطی قدیمی محله جمع کن.', type: 'SIDE', ep: 2, act: 1, pre: ['ep2_main_1'], objType: 'COLLECT', objText: 'پارچه سه‌رنگ را از کارگاه بردار', target: 1, loc: [-32, 0, -14], xp: 90, giver: 'HAJREZA' },
  { id: 'ep2_side_2', title: 'دوخت پرچم', desc: 'پارچه‌ها را به مادران محله برسان تا پرچم دوخته شود.', type: 'SIDE', ep: 2, act: 2, pre: ['ep2_side_1'], objType: 'DELIVER', objText: 'پارچه‌ها را به خیاط‌خانه محله برسان', target: 1, loc: [-20, 0, 26], xp: 110, giver: 'SARA' },
  { id: 'ep2_chal_1', title: 'پرچم را ۱۰ دقیقه بالا نگه دار', desc: 'پایداری علم‌دار را با نگه داشتن مداوم پرچم ثابت کن.', type: 'CHALLENGE', ep: 2, act: 2, pre: ['ep2_main_3'], objType: 'CARRY_FLAG', objText: 'پرچم را به مدت ۶۰۰ ثانیه بالا نگه دار', target: 600, loc: [0, 0, 0], xp: 250, morale: 12 },

  // اپیزود ۳: «خیابان‌های بیدار»
  { id: 'ep3_main_1', title: 'معرفی مهدی', desc: 'مهدی آتش‌نشان را در ایستگاه امداد خیابان شمالی ملاقات کن.', type: 'MAIN', ep: 3, act: 1, pre: ['ep2_main_3'], unlocks: ['ep3_main_2', 'ep3_side_1'], objType: 'TALK_TO', objText: 'با مهدی صحبت کن', target: 1, loc: [34, 0, 24], xp: 150, giver: 'MEHDI', targetEntity: 'MEHDI' },
  { id: 'ep3_main_2', title: 'نجات خانواده', desc: 'به همراه مهدی خانواده گرفتار در کوچه غربی را به جای امن ببر.', type: 'MAIN', ep: 3, act: 1, pre: ['ep3_main_1'], unlocks: ['ep3_main_3', 'ep3_side_2'], objType: 'ESCORT', objText: 'خانواده را به منطقه امن اسکورت کن', target: 1, loc: [-42, 0, 12], xp: 200, morale: 10 },
  { id: 'ep3_main_3', title: 'خاموش کردن آتش', desc: 'در مهار حریق حاشیه خیابان به تیم امداد کمک کن.', type: 'MAIN', ep: 3, act: 2, pre: ['ep3_main_2'], unlocks: ['ep4_main_1', 'ep3_dyn_1'], objType: 'DEFEND', objText: 'منطقه حادثه را امن نگه دار', target: 25, loc: [44, 0, -18], xp: 240, morale: 12 },
  { id: 'ep3_side_1', title: 'کمک به آتش‌نشان‌ها', desc: 'تجهیزات امداد را به ایستگاه آتش‌نشانی برسان.', type: 'SIDE', ep: 3, act: 1, pre: ['ep3_main_1'], objType: 'DELIVER', objText: 'بسته امداد را به مهدی برسان', target: 1, loc: [38, 0, 28], xp: 110, giver: 'MEHDI' },
  { id: 'ep3_side_2', title: 'پیدا کردن کپسول آتش‌نشانی', desc: 'کپسول اضطراری را از مغازه‌های بلوار پیدا کن.', type: 'SIDE', ep: 3, act: 1, pre: ['ep3_main_1'], objType: 'COLLECT', objText: 'کپسول آتش‌نشانی را جمع کن', target: 1, loc: [26, 0, 36], xp: 95, giver: 'MEHDI' },
  { id: 'ep3_dyn_1', title: 'انفجار دوم', desc: 'صدای انفجار دوم شنیده شد؛ سریعاً به سمت مردم برو و آرامشان کن.', type: 'DYNAMIC', ep: 3, act: 2, pre: ['ep3_main_2'], objType: 'PROTECT', objText: 'از جمعیت در برابر ترس محافظت کن', target: 30, loc: [-18, 0, -34], xp: 160, morale: 10, timeLimit: 240 },

  // اپیزود ۴: «باران و پرچم»
  { id: 'ep4_main_1', title: 'معرفی فاطمه', desc: 'فاطمه معلم مهربان محله را کنار مدرسه قدیمی پیدا کن.', type: 'MAIN', ep: 4, act: 1, pre: ['ep3_main_3'], unlocks: ['ep4_main_2', 'ep4_side_1'], objType: 'TALK_TO', objText: 'با فاطمه گفتگو کن', target: 1, loc: [-36, 0, -28], xp: 160, giver: 'FATEMEH', targetEntity: 'FATEMEH' },
  { id: 'ep4_main_2', title: 'کلاس درس در خیابان', desc: 'محیط امنی برای کلاس شبانه بچه‌ها کنار میدان بساز.', type: 'MAIN', ep: 4, act: 1, pre: ['ep4_main_1'], unlocks: ['ep4_main_3', 'ep4_side_2'], objType: 'PROTECT', objText: 'از کلاس درس خیابانی محافظت کن', target: 30, loc: [-22, 0, -24], xp: 200, morale: 12 },
  { id: 'ep4_main_3', title: 'پرچم در باران', desc: 'در زیر باران شبانه پرچم را استوار بر فراز میدان نگه دار.', type: 'MAIN', ep: 4, act: 2, pre: ['ep4_main_2'], unlocks: ['ep5_main_1', 'ep4_chal_1'], objType: 'CARRY_FLAG', objText: 'زیر باران پرچم را بالا نگه دار', target: 40, loc: [0, 0, 0], xp: 260, morale: 15 },
  { id: 'ep4_side_1', title: 'چتر برای بچه‌ها', desc: 'چترهای جمع‌آوری‌شده را به کلاس فاطمه برسان.', type: 'SIDE', ep: 4, act: 1, pre: ['ep4_main_1'], objType: 'DELIVER', objText: 'چترها را به فاطمه تحویل بده', target: 1, loc: [-30, 0, -24], xp: 115, giver: 'FATEMEH' },
  { id: 'ep4_side_2', title: 'پخش چای بین جمعیت', desc: 'چای داغ را در شب بارانی به جمعیت میدان برسان.', type: 'SIDE', ep: 4, act: 2, pre: ['ep4_main_1'], objType: 'DELIVER', objText: 'فلاکس چای را به مرکز میدان ببر', target: 1, loc: [4, 0, -4], xp: 120, morale: 8, giver: 'FATEMEH' },
  { id: 'ep4_chal_1', title: 'در باران شعار بده', desc: 'در دل باران شبانه شعار امید را با جمعیت سر بده.', type: 'CHALLENGE', ep: 4, act: 2, pre: ['ep4_main_3'], objType: 'CHANT', objText: 'به مدت ۳۰ ثانیه شعار بده', target: 30, loc: [0, 0, 0], xp: 220, morale: 10 },

  // اپیزود ۵: «۴۰۰ شهر»
  { id: 'ep5_main_1', title: 'معرفی یوسف', desc: 'یوسف اسکیت‌باز پرانرژی را در بلوار جنوبی پیدا کن.', type: 'MAIN', ep: 5, act: 1, pre: ['ep4_main_3'], unlocks: ['ep5_main_2', 'ep5_side_1'], objType: 'TALK_TO', objText: 'با یوسف صحبت کن', target: 1, loc: [12, 0, 46], xp: 170, giver: 'YOUSEF', targetEntity: 'YOUSEF' },
  { id: 'ep5_main_2', title: 'اسکیت با پرچم', desc: 'به همراه یوسف پرچم را در طول بلوار بگردان تا مردم بپیوندند.', type: 'MAIN', ep: 5, act: 1, pre: ['ep5_main_1'], unlocks: ['ep5_main_3', 'ep5_side_2'], objType: 'CARRY_FLAG', objText: 'پرچم را در بلوار بگردان', target: 35, loc: [0, 0, 48], xp: 230, morale: 12 },
  { id: 'ep5_main_3', title: 'اتصال شهرها', desc: 'پیام همبستگی را به ایستگاه ارتباطی ۴۰۰ شهر برسان.', type: 'MAIN', ep: 5, act: 2, pre: ['ep5_main_2'], unlocks: ['ep6_main_1', 'ep5_dyn_1'], objType: 'DELIVER', objText: 'پیام اتحاد را به برج ارتباطی برسان', target: 1, loc: [52, 0, 0], xp: 280, morale: 15 },
  { id: 'ep5_side_1', title: 'پیام به شهر دیگر', desc: 'بسته پیامی را برای ارسال به شهرهای همسایه تحویل بده.', type: 'SIDE', ep: 5, act: 1, pre: ['ep5_main_1'], objType: 'DELIVER', objText: 'پیام را به پیک یوسف برسان', target: 1, loc: [46, 0, 18], xp: 120, giver: 'YOUSEF' },
  { id: 'ep5_side_2', title: 'دریافت پاسخ', desc: 'پاسخ پرشور شهرهای دیگر را دریافت کن و به میدان بیاور.', type: 'SIDE', ep: 5, act: 2, pre: ['ep5_side_1'], objType: 'COLLECT', objText: 'نامه‌های پاسخ را تحویل بگیر', target: 1, loc: [50, 0, -14], xp: 130, giver: 'YOUSEF' },
  { id: 'ep5_dyn_1', title: 'مسابقه اسکیت', desc: 'یوسف تو را به یک رقابت سریع در بلوار دعوت کرده است!', type: 'DYNAMIC', ep: 5, act: 2, pre: ['ep5_main_1'], objType: 'REACH_LOCATION', objText: 'پیش از پایان زمان به انتهای بلوار برس', target: 1, loc: [-48, 0, 42], xp: 170, timeLimit: 180 },

  // اپیزود ۶: «سقوط و برخاستن»
  { id: 'ep6_main_1', title: 'بحران روحیه', desc: 'خستگی شب‌های طولانی سایه انداخته؛ وضعیت میدان را بررسی کن.', type: 'MAIN', ep: 6, act: 1, pre: ['ep5_main_3'], unlocks: ['ep6_main_2', 'ep6_side_1'], objType: 'EXPLORE', objText: 'گوشه‌وکنار میدان را بررسی کن', target: 1, loc: [-12, 0, -8], xp: 180 },
  { id: 'ep6_main_2', title: 'معرفی دکتر نوری', desc: 'با دکتر نوری روانشناس درباره بازگرداندن آرامش مشورت کن.', type: 'MAIN', ep: 6, act: 1, pre: ['ep6_main_1'], unlocks: ['ep6_main_3', 'ep6_side_2'], objType: 'TALK_TO', objText: 'با دکتر نوری صحبت کن', target: 1, loc: [-46, 0, -12], xp: 210, giver: 'DRNOURI', targetEntity: 'DRNOURI' },
  { id: 'ep6_main_3', title: 'بازگرداندن امید', desc: 'با شعار همبستگی و پرچم افراشته، روحیه مردم را دوباره زنده کن.', type: 'MAIN', ep: 6, act: 2, pre: ['ep6_main_2'], unlocks: ['ep7_main_1', 'ep6_chal_1'], objType: 'CHANT', objText: 'شعار امید را در جمع سر بده', target: 25, loc: [0, 0, 0], xp: 300, morale: 20 },
  { id: 'ep6_side_1', title: 'گفتگو با ناامیدها', desc: 'پای درددل مردم خسته بنشین و امید را زنده نگه دار.', type: 'SIDE', ep: 6, act: 1, pre: ['ep6_main_1'], objType: 'TALK_TO', objText: 'با یکی از شهروندان گفتگو کن', target: 1, loc: [-26, 0, 6], xp: 130, giver: 'DRNOURI', targetEntity: 'ANY_NPC' },
  { id: 'ep6_side_2', title: 'پیدا کردن دلایل امید', desc: 'یادداشت‌های امیدبخش مردم را از دیوار میدان جمع‌آوری کن.', type: 'SIDE', ep: 6, act: 2, pre: ['ep6_main_2'], objType: 'COLLECT', objText: 'یادداشت‌های امید را بخوان', target: 1, loc: [14, 0, -28], xp: 140, morale: 10, giver: 'DRNOURI' },
  { id: 'ep6_chal_1', title: 'روحیه را به ۸۰ برسان', desc: 'با ایستادگی و شعار، روحیه جمعی را به اوج برسان.', type: 'CHALLENGE', ep: 6, act: 2, pre: ['ep6_main_3'], objType: 'GATHER_CROWD', objText: 'تجمع پرشور ۲۰۰ نفری بساز', target: 200, loc: [0, 0, 0], xp: 280, morale: 15 },

  // اپیزود ۷: «شب دویستم»
  { id: 'ep7_main_1', title: 'آماده‌سازی بزرگترین تجمع', desc: 'میدان اصلی را برای حضور تاریخی شب دویستم آماده کن.', type: 'MAIN', ep: 7, act: 1, pre: ['ep6_main_3'], unlocks: ['ep7_main_2', 'ep7_side_1'], objType: 'GATHER_CROWD', objText: '۵۰۰ نفر را در میدان گرد هم بیاور', target: 500, loc: [0, 0, 0], xp: 320, morale: 15 },
  { id: 'ep7_main_2', title: 'پرچم ۵۰ متری', desc: 'پرچم عظیم ۵۰ متری را به همراه مردم در قلب شهر برافراز.', type: 'MAIN', ep: 7, act: 1, pre: ['ep7_main_1'], unlocks: ['ep7_main_3', 'ep7_side_2'], objType: 'CARRY_FLAG', objText: 'پرچم ۵۰ متری را به مدت ۴۵ ثانیه حمل کن', target: 45, loc: [0, 0, 0], xp: 400, morale: 20 },
  { id: 'ep7_main_3', title: 'شب دویستم', desc: 'در بزرگ‌ترین شب حماسه در کنار همگان بایست و سرود پیروزی بخوان.', type: 'MAIN', ep: 7, act: 2, pre: ['ep7_main_2'], unlocks: ['ep8_main_1', 'ep7_chal_1'], objType: 'SURVIVE', objText: 'در شکوه شب دویستم استوار بمان', target: 45, loc: [0, 0, 0], xp: 500, morale: 25 },
  { id: 'ep7_side_1', title: 'هماهنگی شهرها', desc: 'زمان دقیق برافراشتن پرچم را با سایر شهرها هماهنگ کن.', type: 'SIDE', ep: 7, act: 1, pre: ['ep7_main_1'], objType: 'DELIVER', objText: 'پیام هماهنگی را به ایستگاه برسان', target: 1, loc: [54, 0, 6], xp: 160, giver: 'YOUSEF' },
  { id: 'ep7_side_2', title: 'دعوت از همه', desc: 'سراغ یاران قدیمی برو و همه را به شب دویستم دعوت کن.', type: 'SIDE', ep: 7, act: 1, pre: ['ep7_main_1'], objType: 'EXPLORE', objText: 'از میدان دعوت عمومی بازدید کن', target: 1, loc: [-50, 0, 20], xp: 160, giver: 'SARA' },
  { id: 'ep7_chal_1', title: '۱۰۰۰۰ نفر را جمع کن', desc: 'میدان را با دریایی از ۱۰ هزار انسان همراه کن.', type: 'CHALLENGE', ep: 7, act: 2, pre: ['ep7_main_3'], objType: 'GATHER_CROWD', objText: 'به جمعیت ۱۰٬۰۰۰ نفر برس', target: 10000, loc: [0, 0, 0], xp: 600, morale: 25 },

  // اپیزود ۸: «علم بر زمین نمی‌ماند»
  { id: 'ep8_main_1', title: 'آخرین روز جنگ', desc: 'در آخرین روز نبرد، در کنار مردم در میدان مرکزی حضور داشته باش.', type: 'MAIN', ep: 8, act: 1, pre: ['ep7_main_3'], unlocks: ['ep8_main_2', 'ep8_side_1'], objType: 'REACH_LOCATION', objText: 'به جایگاه مرکزی میدان برو', target: 1, loc: [0, 0, 0], xp: 300 },
  { id: 'ep8_main_2', title: 'حفظ پرچم', desc: 'علم را تا دمیدن سپیده پیروزی بر دوش نگه دار.', type: 'MAIN', ep: 8, act: 1, pre: ['ep8_main_1'], unlocks: ['ep8_main_3', 'ep8_side_2'], objType: 'PROTECT', objText: 'از پرچم تا پایان شب محافظت کن', target: 35, loc: [0, 0, 0], xp: 350, targetEntity: 'flag' },
  { id: 'ep8_main_3', title: 'پایان جنگ', desc: 'خبر پایان جنگ را در کنار جمعیت شادمان جشن بگیر.', type: 'MAIN', ep: 8, act: 2, pre: ['ep8_main_2'], unlocks: ['ep9_main_1'], objType: 'CHANT', objText: 'فریاد شادی و صلح سر بده', target: 20, loc: [0, 0, 0], xp: 450, morale: 30 },
  { id: 'ep8_side_1', title: 'خداحافظی با شخصیت‌ها', desc: 'با همراهان ۲۰۰ شب دیدار کن و از ایستادگی‌شان سپاس بگو.', type: 'SIDE', ep: 8, act: 2, pre: ['ep8_main_2'], objType: 'TALK_TO', objText: 'با یکی از همراهان اصلی گفتگو کن', target: 1, loc: [16, 0, 12], xp: 180, targetEntity: 'ANY_NPC' },
  { id: 'ep8_side_2', title: 'ثبت خاطرات', desc: 'یادگاری‌های آخرین شب را در دفتر تاریخ شهر ثبت کن.', type: 'SIDE', ep: 8, act: 2, pre: ['ep8_main_2'], objType: 'COLLECT', objText: 'دفترچه یادگاری شب آخر را بردار', target: 1, loc: [-18, 0, -16], xp: 170 },

  // اپیزود ۹: «خاطره‌ها»
  { id: 'ep9_main_1', title: 'بازگشت به زندگی', desc: 'در خیابان‌های آرام پس از جنگ قدم بزن و زنده شدن شهر را ببین.', type: 'MAIN', ep: 9, act: 1, pre: ['ep8_main_3'], unlocks: ['ep9_main_2', 'ep9_side_1'], objType: 'EXPLORE', objText: 'در خیابان اصلی قدم بزن', target: 1, loc: [0, 0, 34], xp: 280 },
  { id: 'ep9_main_2', title: 'دیدار مجدد', desc: 'یاران قدیمی را دوباره در میدان خاطرات ملاقات کن.', type: 'MAIN', ep: 9, act: 1, pre: ['ep9_main_1'], unlocks: ['ep9_main_3', 'ep9_side_2'], objType: 'TALK_TO', objText: 'با یاران قدیم دیدار کن', target: 1, loc: [8, 0, -8], xp: 300, targetEntity: 'ANY_NPC' },
  { id: 'ep9_main_3', title: 'میراث شب‌ها', desc: 'لوح یادبود ۲۰۰ شب حماسه را در مرکز میدان نصب کن.', type: 'MAIN', ep: 9, act: 2, pre: ['ep9_main_2'], unlocks: ['ep10_main_1'], objType: 'DELIVER', objText: 'یادبود را در مرکز میدان قرار بده', target: 1, loc: [0, 0, 0], xp: 360, morale: 15 },
  { id: 'ep9_side_1', title: 'بازدید از مکان‌های خاطره‌انگیز', desc: 'به سرپناه باران شب اول سری بزن و خاطرات را مرور کن.', type: 'SIDE', ep: 9, act: 1, pre: ['ep9_main_1'], objType: 'EXPLORE', objText: 'از سرپناه شب اول بازدید کن', target: 1, loc: [-14, 0, -18], xp: 150 },
  { id: 'ep9_side_2', title: 'نوشتن خاطرات', desc: 'روایت خودت از ۲۰۰ شب را برای نسل آینده بنویس.', type: 'SIDE', ep: 9, act: 2, pre: ['ep9_main_2'], objType: 'COLLECT', objText: 'صفحات کتاب خاطرات را تکمیل کن', target: 1, loc: [-30, 0, 26], xp: 160 },

  // اپیزود ۱۰: «فردا»
  { id: 'ep10_main_1', title: 'نسل بعد', desc: 'پرچم را به دست نوجوانان نسل بعد بسپار تا راه ادامه یابد.', type: 'MAIN', ep: 10, act: 1, pre: ['ep9_main_3'], unlocks: ['ep10_main_2'], objType: 'DELIVER', objText: 'پرچم یادگار را به نسل بعد تحویل بده', target: 1, loc: [10, 0, 16], xp: 350 },
  { id: 'ep10_main_2', title: 'پرچم همچنان بالاست', desc: 'برای آخرین بار زیر آسمان آرام شهر پرچم را برافراز.', type: 'MAIN', ep: 10, act: 2, pre: ['ep10_main_1'], unlocks: ['ep10_main_3'], objType: 'CARRY_FLAG', objText: 'پرچم را در میدان فردا برافراز', target: 25, loc: [0, 0, 0], xp: 450, morale: 25 },
  { id: 'ep10_main_3', title: 'پایان‌بندی', desc: 'به افق روشن فردا بنگر و حماسه ۲۰۰ شب را جاودانه کن.', type: 'MAIN', ep: 10, act: 2, pre: ['ep10_main_2'], unlocks: ['hidden_201_nights'], objType: 'REACH_LOCATION', objText: 'بر سکوی یادبود فردا بایست', target: 1, loc: [0, 0, -12], xp: 600, morale: 30 },
];

export const EPISODE_MISSIONS: readonly MissionConfig[] = [
  ...EPISODE_1_MISSIONS,
  ...EPISODE_2_TO_10_SPECS.map(buildEpMission),
];

/** دریافت مأموریت‌های یک اپیزود خاص برای بارگذاری تدریجی */
export function getEpisodeMissionConfigs(episode: number): MissionConfig[] {
  return EPISODE_MISSIONS.filter((m) => m.episode === episode);
}
