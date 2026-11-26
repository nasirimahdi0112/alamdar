import type { CharacterType } from '@/character/types';
import type { CharacterId } from '@/narrative/types';

export type LandmarkCoord = readonly [number, number, number];

export interface CityLandmarkDef {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly location: LandmarkCoord;
  readonly episode: number;
  readonly region: string;
}

export interface StoryCharacterAnchor {
  readonly id: string;
  readonly type: CharacterType;
  readonly charId: CharacterId | null;
  readonly position: LandmarkCoord;
  readonly rotation: number;
  readonly label: string;
  readonly sameCharLabel: string;
  readonly dialogueTree: string;
  readonly landmarkId: string;
}

export interface DialogueWorldPointDef {
  readonly id: string;
  readonly treeId: string;
  readonly position: LandmarkCoord;
  readonly region: string;
  readonly label: string;
}

/** مختصات دقیق اشیای سه‌بعدی واقعی تولیدشده در CityGenerator و MainNightScene */
export const FLAG_POLE_POS: LandmarkCoord = [0, 0, 0];
export const PLAZA_GATHER_SOUTH: LandmarkCoord = [0, 0, 8];
export const SOUTH_AVENUE_GREETER_POS: LandmarkCoord = [5, 0, 24];
/** دقیقاً مقابل جعبه برق سه‌بعدی در مختصات (-46, 0.16, -7.5) */
export const WEST_ELECTRIC_BOX_POS: LandmarkCoord = [-46, 0, -6];
/** دقیقاً کنار شیر آتش‌نشانی سه‌بعدی در مختصات (-7.0, 0.16, 27) */
export const FIRE_HYDRANT_SOUTH_POS: LandmarkCoord = [-5.5, 0, 27];

/**
 * ۳۰ نقطه کلیدی و ۱۰۰٪ قابل عبور شهر سه‌بعدی (میدان مرکزی، بلوارهای اصلی و تقاطع‌های شبکه ۴۰ متری)
 * تک‌مرجع رسمی (Single Source of Truth) برای مأموریت‌ها، اکتشاف، دیالوگ‌ها و استقرار شخصیت‌ها
 */
export const CITY_LANDMARKS: readonly CityLandmarkDef[] = [
  { id: 'loc_01', name: 'میدان اصلی علم‌دار', description: 'قلب تپنده ۲۰۰ شب حماسه و جایگاه میله ۵ متری پرچم ایران', location: [0, 0, 0], episode: 1, region: 'central_plaza' },
  { id: 'loc_02', name: 'کوچه خانه سارا', description: 'ضلع جنوب‌غربی میدان؛ آغاز شب اول و قدم‌های نخستین بیداری', location: [-11, 0, 10], episode: 1, region: 'central_plaza' },
  { id: 'loc_03', name: 'بلوار آزادی شمالی', description: 'خیابان اصلی با چراغ‌های گرم نارنجی و درختان چنار', location: [0, 0, -28], episode: 1, region: 'north_avenue' },
  { id: 'loc_04', name: 'بلوار آزادی جنوبی', description: 'مسیر گردهمایی جوانان و عبور پیاده‌های شبانه', location: [0, 0, 32], episode: 1, region: 'south_avenue' },
  { id: 'loc_05', name: 'سرپناه باران اول', description: 'کنج شمال‌غربی میدان کنار نیمکت‌ها که پرچم را در اولین باران حفظ کرد', location: [-10, 0, -10], episode: 1, region: 'central_plaza' },
  { id: 'loc_06', name: 'چهارراه حاج‌رضا', description: 'ضلع شمال‌شرقی میدان جایی که پیرمرد با عصای چوبی‌اش منتظر نسل جدید است', location: [11, 0, -9], episode: 1, region: 'central_plaza' },
  { id: 'loc_07', name: 'داروخانه شبانه‌روزی', description: 'چراغ روشن امید در حاشیه بلوار شرقی برای بیماران محله', location: [36, 0, 6], episode: 1, region: 'east_boulevard' },
  { id: 'loc_08', name: 'پناهگاه محله غربی', description: 'گذرگاه امن خانواده‌ها در خیابان فرعی غرب', location: [-40, 0, 20], episode: 1, region: 'west_boulevard' },
  { id: 'loc_09', name: 'کارگاه خیاطی قدیم', description: 'حاشیه خیابان غربی جایی که پارچه‌های سه‌رنگ پرچم دوخته شد', location: [-40, 0, -16], episode: 2, region: 'west_boulevard' },
  { id: 'loc_10', name: 'نانوایی سنگکی شبانه', description: 'خیابان فرعی شمال با بوی نان تازه در دل شب‌های سرد', location: [-22, 0, -40], episode: 2, region: 'north_avenue' },
  { id: 'loc_11', name: 'ایستگاه آتش‌نشانی شرق', description: 'پایگاه مهدی آتش‌نشان و تیم امداد داوطلب در خیابان شرقی', location: [40, 0, 18], episode: 3, region: 'east_boulevard' },
  { id: 'loc_12', name: 'تقاطع حریق شب سوم', description: 'محل فداکاری آتش‌نشان‌ها و مردم محله در محور شرقی', location: [40, 0, -20], episode: 3, region: 'east_boulevard' },
  { id: 'loc_13', name: 'مدرسه قدیمی فاطمه', description: 'تقاطع بلوار شمالی جایی که کلاس درس امید زیر نور چراغ خیابان برگزار شد', location: [-6, 0, -40], episode: 4, region: 'north_avenue' },
  { id: 'loc_14', name: 'ایستگاه چای صلواتی', description: 'سماور جوشان شب‌های بارانی در کنج جنوب‌شرقی میدان مرکزی', location: [11, 0, 10], episode: 4, region: 'central_plaza' },
  { id: 'loc_15', name: 'پیست اسکیت یوسف', description: 'مسیر عریض بلوار جنوبی برای حرکت اسکیت و انتقال سریع پیام‌ها', location: [4, 0, 44], episode: 5, region: 'south_avenue' },
  { id: 'loc_16', name: 'برج ارتباطی ۴۰۰ شهر', description: 'نقطه پیوند صدای شهرها در امتداد بلوار شرقی', location: [54, 0, 0], episode: 5, region: 'east_boulevard' },
  { id: 'loc_17', name: 'کلینیک آرامش دکتر نوری', description: 'کنج آرام بلوار غربی برای گفتگو و بازیابی امید در شب‌های سخت', location: [-44, 0, -6], episode: 6, region: 'west_boulevard' },
  { id: 'loc_18', name: 'دیوار یادداشت‌های امید', description: 'پیاده‌روی بلوار شمالی با صدها جمله امیدبخش مردم شهر', location: [6, 0, -32], episode: 6, region: 'north_avenue' },
  { id: 'loc_19', name: 'سکوی پرچم ۵۰ متری', description: 'جایگاه تاریخی شب دویستم در شمال میدان مرکزی', location: [0, 0, -10], episode: 7, region: 'central_plaza' },
  { id: 'loc_20', name: 'پارک شرقی همسرایی', description: 'تقاطع شمال‌شرقی؛ محل تجمع حلقه‌های سرود شبانه', location: [40, 0, -40], episode: 3, region: 'east_boulevard' },
  { id: 'loc_21', name: 'فواره پارک جنوبی', description: 'تقاطع جنوب‌غربی؛ کنج آرام و خاطره‌انگیز محله', location: [-40, 0, 40], episode: 4, region: 'south_avenue' },
  { id: 'loc_22', name: 'کتاب‌فروشی چراغ‌روشن', description: 'خیابان شمال‌شرقی؛ مغازه‌ای که هیچ شبی کرکره‌اش پایین نیامد', location: [54, 0, -40], episode: 3, region: 'east_boulevard' },
  { id: 'loc_23', name: 'دیوارنگاره کوچه هنر', description: 'خیابان شمال‌غربی؛ نقاشی دیواری نماد پایداری و نور', location: [-56, 0, -40], episode: 2, region: 'west_boulevard' },
  { id: 'loc_24', name: 'بام تماشای شمال', description: 'چشم‌انداز باز بلوار شمالی رو به دریای نور شهر', location: [0, 0, -62], episode: 2, region: 'north_avenue' },
  { id: 'loc_25', name: 'زیرگذر خاطرات شرق', description: 'تقاطع شرقی بزرگ با یادگارهای دو نسل ایستادگی', location: [80, 0, 6], episode: 6, region: 'east_boulevard' },
  { id: 'loc_26', name: 'تقاطع سپیده‌دم غرب', description: 'نقطه تماشای اولین پرتوهای صبح در امتداد بلوار غربی', location: [-64, 0, 0], episode: 8, region: 'west_boulevard' },
  { id: 'loc_27', name: 'باغچه یادبود محله', description: 'خیابان فرعی جنوب‌شرقی با گلدان‌های یادبود پس از جنگ', location: [24, 0, 40], episode: 9, region: 'south_avenue' },
  { id: 'loc_28', name: 'چهارراه کتاب و نور', description: 'خیابان فرعی جنوب‌غربی؛ محل دیدار مجدد یاران پس از ۲۰۰ شب', location: [-24, 0, 40], episode: 9, region: 'south_avenue' },
  { id: 'loc_29', name: 'گذرگاه نسل فردا', description: 'ورودی شرقی میدان جایی که نوجوانان پرچم را تحویل می‌گیرند', location: [14, 0, 2], episode: 10, region: 'central_plaza' },
  { id: 'loc_30', name: 'سکوی افق فردا', description: 'لبه شمالی میدان مرکزی رو به افق روشن فردا', location: [0, 0, -14], episode: 10, region: 'central_plaza' },
];

const LANDMARK_MAP: ReadonlyMap<string, CityLandmarkDef> = new Map(
  CITY_LANDMARKS.map((lm) => [lm.id, lm])
);

/** دریافت مختصات دقیق و بدون برخورد یک مکان رسمی شهر */
export function getLandmarkPos(id: string): LandmarkCoord {
  return LANDMARK_MAP.get(id)?.location ?? FLAG_POLE_POS;
}

/**
 * استقرار رسمی ۶ مدل سه‌بعدی شخصیت‌های اصلی داستان + شهروند راهنمای شب اول
 * هر شخصیت دقیقاً در مکان داستانی خود ایستاده و با انیمیشن و پوشش سه‌بعدی اختصاصی‌اش قابل گفتگوست
 */
export const STORY_CHARACTER_ANCHORS: readonly StoryCharacterAnchor[] = [
  {
    id: 'anchor_sara',
    type: 'sara',
    charId: 'SARA',
    position: getLandmarkPos('loc_02'),
    rotation: Math.atan2(11, -10),
    label: 'گفتگو با سارا (دانش‌آموز)',
    sameCharLabel: 'گفتگو با خانواده سارا',
    dialogueTree: 'story_sara_main',
    landmarkId: 'loc_02',
  },
  {
    id: 'anchor_hajreza',
    type: 'hajreza',
    charId: 'HAJREZA',
    position: getLandmarkPos('loc_06'),
    rotation: Math.atan2(-11, 9),
    label: 'گفتگو با حاج‌رضا (با عصای چوبی)',
    sameCharLabel: 'گفتگو با همرزم حاج‌رضا',
    dialogueTree: 'story_hajreza_main',
    landmarkId: 'loc_06',
  },
  {
    id: 'anchor_mehdi',
    type: 'mehdi',
    charId: 'MEHDI',
    position: getLandmarkPos('loc_11'),
    rotation: -Math.PI * 0.5,
    label: 'گفتگو با مهدی (آتش‌نشان)',
    sameCharLabel: 'گفتگو با تیم امداد مهدی',
    dialogueTree: 'story_mehdi_main',
    landmarkId: 'loc_11',
  },
  {
    id: 'anchor_fatemeh',
    type: 'fatemeh',
    charId: 'FATEMEH',
    position: getLandmarkPos('loc_13'),
    rotation: Math.PI * 0.25,
    label: 'گفتگو با فاطمه (معلم)',
    sameCharLabel: 'گفتگو با دانش‌آموزان کلاس فاطمه',
    dialogueTree: 'story_fatemeh_main',
    landmarkId: 'loc_13',
  },
  {
    id: 'anchor_yousef',
    type: 'yousef',
    charId: 'YOUSEF',
    position: getLandmarkPos('loc_15'),
    rotation: Math.PI,
    label: 'گفتگو با یوسف (اسکیت‌باز)',
    sameCharLabel: 'گفتگو با هم‌تیمی اسکیت یوسف',
    dialogueTree: 'story_yousef_main',
    landmarkId: 'loc_15',
  },
  {
    id: 'anchor_drnouri',
    type: 'drnouri',
    charId: 'DRNOURI',
    position: getLandmarkPos('loc_17'),
    rotation: Math.PI * 0.5,
    label: 'گفتگو با دکتر نوری (روانشناس)',
    sameCharLabel: 'گفتگو با حلقه آرامش دکتر نوری',
    dialogueTree: 'story_drnouri_main',
    landmarkId: 'loc_17',
  },
  {
    id: 'anchor_first_neighbor',
    type: 'hajreza',
    charId: null,
    position: SOUTH_AVENUE_GREETER_POS,
    rotation: -Math.PI * 0.5,
    label: 'گفتگو با همسایه شب اول',
    sameCharLabel: 'گفتگو با همسایه شب اول',
    dialogueTree: 'npc_street_citizen',
    landmarkId: 'loc_04',
  },
];

/** نقاط تعامل دیالوگ جهان سه‌بعدی (همگام ۱۰۰٪ با مکان‌های واقعی و شخصیت‌های مستقر) */
export const DIALOGUE_WORLD_POINTS: readonly DialogueWorldPointDef[] = [
  { id: 'pt_plaza_flag', treeId: 'ep02_first_flag', position: getLandmarkPos('loc_06'), region: 'central_plaza', label: 'چهارراه حاج‌رضا — پرچم و خاطرات' },
  { id: 'pt_tea_stand', treeId: 'side_tea_stand', position: getLandmarkPos('loc_14'), region: 'central_plaza', label: 'ایستگاه چای صلواتی نیمه‌شب' },
  { id: 'pt_north_school', treeId: 'story_fatemeh_main', position: getLandmarkPos('loc_13'), region: 'north_avenue', label: 'مدرسه قدیمی و کلاس شبانه فاطمه' },
  { id: 'pt_east_rescue', treeId: 'ep03_awake_streets', position: getLandmarkPos('loc_11'), region: 'east_boulevard', label: 'ایستگاه آتش‌نشانی شرق — مهدی' },
  { id: 'pt_west_clinic', treeId: 'story_drnouri_main', position: getLandmarkPos('loc_17'), region: 'west_boulevard', label: 'کلینیک آرامش دکتر نوری' },
  { id: 'pt_south_skate', treeId: 'story_yousef_main', position: getLandmarkPos('loc_15'), region: 'south_avenue', label: 'پیست اسکیت یوسف در بلوار جنوبی' },
];
