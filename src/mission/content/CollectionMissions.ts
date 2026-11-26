import { getLandmarkPos } from '@/config/cityLandmarks';
import MISSION_CONFIG from '@/config/missionConfig';
import type { MissionConfig } from '@/mission/types';

/**
 * مجموعه کامل مأموریت‌های جمع‌آوری:
 * - ۲۰ پرچم داستانی شهر (همگام با نقاط واقعی بدون برخورد شهر سه‌بعدی)
 * - ۱۵ نقطه عکاسی ماندگار شهر (هر عکس یک مأموریت)
 * - ۱۰ فصل مجموعه ۵۰ داستان مردم شهر (۵ داستان در هر فصل)
 * - ۸ مجموعه ملاقات با ۴۰ شخصیت شهر (۵ شخصیت در هر مجموعه)
 * - ۵ مأموریت جامع تکمیل هر مجموعه با جوایز افسانه‌ای
 * مجموع: ۵۸ مأموریت جمع‌آوری مستقل
 */

const FLAG_TITLES: readonly [string, string, readonly [number, number, number]][] = [
  ['پرچم میدان اول', 'اولین پرچمی که در شب اول برافراشته شد', [4, 0, -6]],
  ['پرچم کوچه سارا', 'دوخته‌شده به دست مادران در ضلع جنوب‌غربی میدان', getLandmarkPos('loc_02')],
  ['پرچم حاج‌رضا', 'یادگار ایستادگی دهه‌های گذشته در چهارراه حاج‌رضا', getLandmarkPos('loc_06')],
  ['پرچم زیر باران', 'پرچمی که در نخستین باران خیس شد اما نیفتاد', getLandmarkPos('loc_05')],
  ['پرچم آتش‌نشان‌ها', 'بر دوش تیم امداد مهدی در ایستگاه شرق', getLandmarkPos('loc_11')],
  ['پرچم کلاس امید', 'آویخته کنار کلاس شبانه فاطمه در بلوار شمالی', getLandmarkPos('loc_13')],
  ['پرچم روی چرخ', 'برافراشته در دست یوسف روی اسکیت در بلوار جنوبی', getLandmarkPos('loc_15')],
  ['پرچم ۴۰۰ شهر', 'نماد همبستگی شهرهای سراسر سرزمین در بلوار شرقی', getLandmarkPos('loc_16')],
  ['پرچم آرامش', 'در آغوش حلقه گفتگوی دکتر نوری در بلوار غربی', getLandmarkPos('loc_17')],
  ['پرچم نانوایی شب', 'هدیه شاطر محله به شب‌زنده‌داران خیابان شمالی', getLandmarkPos('loc_10')],
  ['پرچم داروخانه روشن', 'نشان همراهی پزشکان و پرستاران در بلوار شرقی', getLandmarkPos('loc_07')],
  ['پرچم کتاب‌فروشی', 'برافراشته میان قفسه‌های شعر و تاریخ در شمال‌شرق', getLandmarkPos('loc_22')],
  ['پرچم پارک همسرایی', 'هم‌نوا با سرود شبانه جوانان در تقاطع شمال‌شرقی', getLandmarkPos('loc_20')],
  ['پرچم کوچه هنر', 'مزّین به نقوش دست‌ساز هنرمندان در شمال‌غرب', getLandmarkPos('loc_23')],
  ['پرچم بام شمال', 'در بلندترین چشم‌انداز بلوار شمالی شهر', getLandmarkPos('loc_24')],
  ['پرچم فواره جنوب', 'در سکوت شاعرانه تقاطع پارک جنوبی', getLandmarkPos('loc_21')],
  ['پرچم طوفان', 'استوار در برابر تندباد شبانه در بلوار جنوبی', [-4, 0, 38]],
  ['پرچم شب دویستم', 'یادگار باشکوه‌ترین گردهمایی تاریخ شهر در میدان', [0, 0, 6]],
  ['پرچم سپیده‌دم', 'برافراشته در نخستین صبح پس از جنگ در بلوار غربی', getLandmarkPos('loc_26')],
  ['پرچم نسل فردا', 'سپرده‌شده به دستان نوجوانان در گذرگاه نسل فردا', getLandmarkPos('loc_29')],
];

const FLAG_COLLECTION_MISSIONS: readonly MissionConfig[] = FLAG_TITLES.map(([name, story, loc], i) => ({
  id: `col_flag_${i + 1}`,
  title: `جمع‌آوری: ${name}`,
  description: story,
  type: 'COLLECTION',
  episode: Math.min(10, Math.floor(i / 2) + 1),
  act: 1,
  category: 'collection',
  location: loc,
  tags: ['جمع‌آوری', 'پرچم‌ها'],
  objectives: [
    {
      id: `col_flag_${i + 1}_o1`,
      type: 'COLLECT',
      description: `«${name}» را پیدا و ثبت کن`,
      targetValue: 1,
      location: loc,
      radius: 7,
      targetEntity: `flag_${i + 1}`,
    },
  ],
  rewards: [
    { id: `rw_cf_${i + 1}_xp`, type: 'xp', amount: 55, description: '۵۵ امتیاز تجربه', rarity: i >= 15 ? 'rare' : 'common' },
  ],
}));

const PHOTO_SPOTS: readonly [string, readonly [number, number, number]][] = [
  ['نمای میدان در مهتاب', [10, 0, 10]],
  ['سایه پرچم روی سنگ‌فرش', [-8, 0, -6]],
  ['چراغ‌های بلوار آزادی', [0, 0, 30]],
  ['کلاس درس زیر نور تیرچراغ', getLandmarkPos('loc_13')],
  ['حلقه جمعیت در باران', [6, 0, -14]],
  ['نگاه حاج‌رضا به پرچم', getLandmarkPos('loc_06')],
  ['رد چرخ اسکیت در شب', getLandmarkPos('loc_15')],
  ['ایستگاه امداد بیدار', getLandmarkPos('loc_11')],
  ['دیوار یادداشت‌های امید', getLandmarkPos('loc_18')],
  ['کتاب‌فروشی روشن در نیمه‌شب', getLandmarkPos('loc_22')],
  ['دیوارنگاره کوچه هنر', getLandmarkPos('loc_23')],
  ['آسمان طوفانی شهر', [0, 0, -48]],
  ['فواره پارک جنوبی', getLandmarkPos('loc_21')],
  ['دریای جمعیت شب دویستم', getLandmarkPos('loc_02')],
  ['طلوع آرام فردا', getLandmarkPos('loc_26')],
];

const PHOTO_COLLECTION_MISSIONS: readonly MissionConfig[] = PHOTO_SPOTS.map(([title, loc], i) => ({
  id: `col_photo_${i + 1}`,
  title: `عکاسی: ${title}`,
  description: `به زاویه عکاسی «${title}» برو و این لحظه تاریخی را ثبت کن.`,
  type: 'COLLECTION',
  episode: Math.min(10, Math.floor(i / 2) + 1),
  act: 2,
  category: 'collection',
  location: loc,
  tags: ['جمع‌آوری', 'عکس‌ها'],
  objectives: [
    {
      id: `col_photo_${i + 1}_o1`,
      type: 'EXPLORE',
      description: `قاب «${title}» را ثبت کن`,
      targetValue: 1,
      location: loc,
      radius: 8,
      targetEntity: `photo_${i + 1}`,
    },
  ],
  rewards: [
    { id: `rw_cp_${i + 1}_xp`, type: 'xp', amount: 50, description: '۵۰ امتیاز تجربه', rarity: 'common' },
  ],
}));

const STORY_CHAPTERS: readonly MissionConfig[] = Array.from({ length: 10 }, (_, idx) => {
  const n = idx + 1;
  const start = idx * 5 + 1;
  const end = n * 5;
  return {
    id: `col_stories_ch_${n}`,
    title: `داستان‌های مردم شهر (بخش ${n})`,
    description: `به داستان‌های ${start} تا ${end} از روایت‌های مردم در شب‌های شهر گوش بسپار.`,
    type: 'COLLECTION' as const,
    episode: n,
    act: 1,
    category: 'collection' as const,
    tags: ['جمع‌آوری', 'داستان‌ها'],
    objectives: [
      {
        id: `col_st_${n}_o1`,
        type: 'TALK_TO' as const,
        description: `۵ داستان مردمی بشنو`,
        targetValue: 5,
        unitLabel: 'داستان',
        targetEntity: 'ANY_NPC',
      },
    ],
    rewards: [
      { id: `rw_cst_${n}_xp`, type: 'xp' as const, amount: 90, description: '۹۰ امتیاز تجربه', rarity: 'rare' as const },
    ],
  };
});

const NPC_GROUPS: readonly MissionConfig[] = Array.from({ length: 8 }, (_, idx) => {
  const n = idx + 1;
  return {
    id: `col_npcs_grp_${n}`,
    title: `آشنایی با شهروندان (گروه ${n})`,
    description: `با ۵ شهروند تازه از ۴۰ چهره ماندگار شهر گفتگو کن.`,
    type: 'COLLECTION' as const,
    episode: Math.min(10, n),
    act: 1,
    category: 'collection' as const,
    tags: ['جمع‌آوری', 'شخصیت‌ها'],
    objectives: [
      {
        id: `col_npc_${n}_o1`,
        type: 'TALK_TO' as const,
        description: `با ۵ شهروند گفتگو کن`,
        targetValue: 5,
        unitLabel: 'نفر',
        targetEntity: 'ANY_NPC',
      },
    ],
    rewards: [
      { id: `rw_cnpc_${n}_xp`, type: 'xp' as const, amount: 85, description: '۸۵ امتیاز تجربه', rarity: 'common' as const },
    ],
  };
});

const MASTER_COLLECTION_MISSIONS: readonly MissionConfig[] = [
  {
    id: 'col_master_flags',
    title: 'کلکسیون کامل پرچم‌ها (۲۰ پرچم)',
    description: 'تمام ۲۰ پرچم داستانی پراکنده‌شده در نقاط مختلف شهر را جمع‌آوری کن.',
    type: 'COLLECTION',
    episode: 1,
    act: 1,
    category: 'collection',
    tags: ['جمع‌آوری', 'پرچم‌ها', 'جامع'],
    objectives: [{ id: 'cm_flags_o1', type: 'COLLECT', description: 'تمام ۲۰ پرچم را جمع‌آوری کن', targetValue: MISSION_CONFIG.COLLECTION.TOTAL_FLAGS, unitLabel: 'پرچم', targetEntity: 'MASTER_FLAGS' }],
    rewards: [
      { id: 'rw_cm_flags_xp', type: 'xp', amount: 600, description: '۶۰۰ امتیاز تجربه', rarity: 'legendary' },
      { id: 'rw_cm_flags_c', type: 'cosmetic', amount: 1, itemId: 'master_flag_collection', description: 'پرچم کلکسیونی زرین', rarity: 'legendary' },
    ],
  },
  {
    id: 'col_master_stories',
    title: 'گنجینه ۵۰ داستان شهر',
    description: 'به تمام ۵۰ داستان مردم شهر گوش بسپار و تاریخ شفاهی ۲۰۰ شب را حفظ کن.',
    type: 'COLLECTION',
    episode: 1,
    act: 1,
    category: 'collection',
    tags: ['جمع‌آوری', 'داستان‌ها', 'جامع'],
    objectives: [{ id: 'cm_stories_o1', type: 'TALK_TO', description: 'تمام ۵۰ داستان را بشنو', targetValue: MISSION_CONFIG.COLLECTION.TOTAL_STORIES, unitLabel: 'داستان', targetEntity: 'MASTER_STORIES' }],
    rewards: [
      { id: 'rw_cm_stories_xp', type: 'xp', amount: 700, description: '۷۰۰ امتیاز تجربه', rarity: 'legendary' },
      { id: 'rw_cm_stories_it', type: 'item', amount: 1, itemId: 'book_50_stories', description: 'کتاب ۵۰ روایت حماسه', rarity: 'epic' },
    ],
  },
  {
    id: 'col_master_locations',
    title: 'کاشف کامل ۳۰ مکان شهر',
    description: 'از تمام ۳۰ نقطه مهم و خاطره‌انگیز شهر بازدید کن.',
    type: 'COLLECTION',
    episode: 1,
    act: 1,
    category: 'collection',
    tags: ['جمع‌آوری', 'مکان‌ها', 'جامع'],
    objectives: [{ id: 'cm_locs_o1', type: 'EXPLORE', description: 'تمام ۳۰ مکان را کشف کن', targetValue: MISSION_CONFIG.COLLECTION.TOTAL_LOCATIONS, unitLabel: 'مکان', targetEntity: 'MASTER_LOCATIONS' }],
    rewards: [
      { id: 'rw_cm_locs_xp', type: 'xp', amount: 500, description: '۵۰۰ امتیاز تجربه', rarity: 'epic' },
      { id: 'rw_cm_locs_it', type: 'item', amount: 1, itemId: 'golden_compass', description: 'قطب‌نمای طلایی شهر', rarity: 'epic' },
    ],
  },
  {
    id: 'col_master_npcs',
    title: 'همدم ۴۰ شهروند',
    description: 'با تمام ۴۰ شخصیت و شهروند حاضر در شب‌های شهر ملاقات و گفتگو کن.',
    type: 'COLLECTION',
    episode: 1,
    act: 1,
    category: 'collection',
    tags: ['جمع‌آوری', 'شخصیت‌ها', 'جامع'],
    objectives: [{ id: 'cm_npcs_o1', type: 'TALK_TO', description: 'با ۴۰ شخصیت ملاقات کن', targetValue: MISSION_CONFIG.COLLECTION.TOTAL_NPCS, unitLabel: 'شخصیت', targetEntity: 'MASTER_NPCS' }],
    rewards: [
      { id: 'rw_cm_npcs_xp', type: 'xp', amount: 550, description: '۵۵۰ امتیاز تجربه', rarity: 'epic' },
      { id: 'rw_cm_npcs_mo', type: 'morale', amount: 20, description: '+۲۰ روحیه جمعی', rarity: 'epic' },
    ],
  },
  {
    id: 'col_master_photos',
    title: 'آلبوم ۱۵ قاب ماندگار',
    description: 'از تمام ۱۵ نقطه ویژه عکاسی شهر عکس یادگاری بگیر.',
    type: 'COLLECTION',
    episode: 1,
    act: 1,
    category: 'collection',
    tags: ['جمع‌آوری', 'عکس‌ها', 'جامع'],
    objectives: [{ id: 'cm_photos_o1', type: 'EXPLORE', description: 'تمام ۱۵ عکس را ثبت کن', targetValue: MISSION_CONFIG.COLLECTION.TOTAL_PHOTOS, unitLabel: 'عکس', targetEntity: 'MASTER_PHOTOS' }],
    rewards: [
      { id: 'rw_cm_photos_xp', type: 'xp', amount: 450, description: '۴۵۰ امتیاز تجربه', rarity: 'epic' },
      { id: 'rw_cm_photos_it', type: 'item', amount: 1, itemId: 'epic_photo_album', description: 'آلبوم طلایی ۲۰۰ شب', rarity: 'legendary' },
    ],
  },
];

export const COLLECTION_MISSIONS: readonly MissionConfig[] = [
  ...MASTER_COLLECTION_MISSIONS,
  ...FLAG_COLLECTION_MISSIONS,
  ...PHOTO_COLLECTION_MISSIONS,
  ...STORY_CHAPTERS,
  ...NPC_GROUPS,
];
