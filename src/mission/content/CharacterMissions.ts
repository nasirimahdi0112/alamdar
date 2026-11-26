import { FLAG_POLE_POS, getLandmarkPos } from '@/config/cityLandmarks';
import type { ChainConfig, ObjectiveType, SideMissionConfig } from '@/mission/types';
import type { CharacterId } from '@/narrative/types';

interface CharStep {
  readonly title: string;
  readonly desc: string;
  readonly objType: ObjectiveType;
  readonly objText: string;
  readonly target: number;
  readonly loc: readonly [number, number, number];
}

interface CharChainSpec {
  readonly key: string;
  readonly charId: CharacterId;
  readonly charName: string;
  readonly dialogueTree: string;
  readonly startEpisode: number;
  readonly steps: readonly [CharStep, CharStep, CharStep, CharStep, CharStep];
}

const CHARACTER_CHAIN_SPECS: readonly CharChainSpec[] = [
  {
    key: 'sara',
    charId: 'SARA',
    charName: 'سارا',
    dialogueTree: 'story_sara_main',
    startEpisode: 1,
    steps: [
      { title: 'دختر مدرسه‌ای', desc: 'سارا با یونیفرم سرمه‌ای مدرسه را با خیال راحت تا مدرسه قدیمی شمالی همراهی کن.', objType: 'ESCORT', objText: 'سارا را به مدرسه قدیمی شمالی برسان', target: 1, loc: getLandmarkPos('loc_13') },
      { title: 'کوله‌پشتی صورتی', desc: 'دفترچه افتاده از کوله‌پشتی صورتی سارا را در کوچه خانه سارا پیدا کن.', objType: 'COLLECT', objText: 'دفترچه سارا را در کوچه خانه سارا پیدا کن', target: 1, loc: getLandmarkPos('loc_02') },
      { title: 'امتحان', desc: 'در شب شلوغ، گوشه آرامی در پناهگاه محله غربی برای درس خواندن سارا حفظ کن.', objType: 'PROTECT', objText: '۱۵ ثانیه سکوت کنار سارا را حفظ کن', target: 15, loc: getLandmarkPos('loc_08') },
      { title: 'انتخاب', desc: 'در کوچه خانه سارا پای حرف دل او درباره دوراهی مدرسه و خیابان بنشین.', objType: 'TALK_TO', objText: 'با سارا درباره انتخابش گفتگو کن', target: 1, loc: getLandmarkPos('loc_02') },
      { title: 'رشد', desc: 'سارا دیگر آن دختر کوچک نیست؛ کنار او در قلب میدان پرچم را بالا نگه دار.', objType: 'CARRY_FLAG', objText: 'در کنار سارا پرچم را ۲۰ ثانیه بالا نگه دار', target: 20, loc: FLAG_POLE_POS },
    ],
  },
  {
    key: 'hajreza',
    charId: 'HAJREZA',
    charName: 'حاج‌رضا',
    dialogueTree: 'story_hajreza_main',
    startEpisode: 1,
    steps: [
      { title: 'جنگ اول', desc: 'در چهارراه حاج‌رضا پای خاطره نخستین روزهای جنگ اول از زبان او بنشین.', objType: 'TALK_TO', objText: 'در ضلع شمال‌شرقی میدان با حاج‌رضا گفتگو کن', target: 1, loc: getLandmarkPos('loc_06') },
      { title: 'عصای چوبی', desc: 'بند چرمی عصای یادگار حاج‌رضا را کنار بلوار شرقی پیدا کن.', objType: 'COLLECT', objText: 'یادگار عصای حاج‌رضا را از بلوار شرقی برگردان', target: 1, loc: [30, 0, -4] },
      { title: 'پرچم قدیمی', desc: 'به تقاطع محور شرقی برو و نشان پرچم قدیمی جنگ اول را ببین.', objType: 'EXPLORE', objText: 'تقاطع شرقی پرچم قدیمی را بررسی کن', target: 1, loc: [40, 0, -6] },
      { title: 'انتقال', desc: 'پرچم قدیمی حاج‌رضا را به کوچه خانه سارا برسان تا به دست نسل جدید سپرده شود.', objType: 'DELIVER', objText: 'پرچم قدیمی را به سارا برسان', target: 1, loc: getLandmarkPos('loc_02') },
      { title: 'خداحافظی', desc: 'آخرین گفتگوی صمیمی و به‌یادماندنی با حاج‌رضا در میدان.', objType: 'TALK_TO', objText: 'با حاج‌رضا در چهارراهش خداحافظی کن', target: 1, loc: getLandmarkPos('loc_06') },
    ],
  },
  {
    key: 'mehdi',
    charId: 'MEHDI',
    charName: 'مهدی',
    dialogueTree: 'story_mehdi_main',
    startEpisode: 3,
    steps: [
      { title: 'آتش‌نشان', desc: 'در ایستگاه آتش‌نشانی شرق با مهدی در عملیات شبانه امداد همراه شو.', objType: 'REACH_LOCATION', objText: 'به ایستگاه آتش‌نشانی شرق برس', target: 1, loc: getLandmarkPos('loc_11') },
      { title: 'نجات', desc: 'در تخلیه ایمن ساکنان به سمت تقاطع جنوبی محور شرق به مهدی کمک کن.', objType: 'ESCORT', objText: 'ساکنان را به باغچه امن جنوبی ببر', target: 1, loc: getLandmarkPos('loc_27') },
      { title: 'انتخاب سخت', desc: 'در ایستگاه شرق در لحظه تصمیم‌گیری دشوار با مهدی همفکری کن.', objType: 'TALK_TO', objText: 'با مهدی مشورت کن', target: 1, loc: getLandmarkPos('loc_11') },
      { title: 'قهرمان', desc: 'در میدان مرکزی قدردانی ۴۰ نفر از مردم از مهدی آتش‌نشان را ثبت کن.', objType: 'GATHER_CROWD', objText: '۴۰ نفر را برای قدردانی جمع کن', target: 40, loc: getLandmarkPos('loc_14') },
      { title: 'بازگشت', desc: 'مهدی را پس از پایان شیفت سخت تا ایستگاه آتش‌نشانی شرق همراهی کن.', objType: 'REACH_LOCATION', objText: 'با مهدی به ایستگاه شرق برگرد', target: 1, loc: getLandmarkPos('loc_11') },
    ],
  },
  {
    key: 'fatemeh',
    charId: 'FATEMEH',
    charName: 'فاطمه',
    dialogueTree: 'story_fatemeh_main',
    startEpisode: 4,
    steps: [
      { title: 'معلم', desc: 'فاطمه با چادر مشکی را در کلاس کوچک شبانه‌اش در مدرسه قدیمی شمالی ملاقات کن.', objType: 'TALK_TO', objText: 'در مدرسه قدیمی شمالی با فاطمه صحبت کن', target: 1, loc: getLandmarkPos('loc_13') },
      { title: 'بچه‌ها', desc: 'دفتر و مدادهای بچه‌ها را به کلاس درس فاطمه در بلوار شمالی برسان.', objType: 'DELIVER', objText: 'وسایل درس را به مدرسه قدیمی برسان', target: 1, loc: getLandmarkPos('loc_13') },
      { title: 'درس امید', desc: 'در کلاس درس امید فاطمه شرکت کن و ۲۰ ثانیه همراه بچه‌ها بمان.', objType: 'PROTECT', objText: '۲۰ ثانیه در کلاس امید همراه بمان', target: 20, loc: getLandmarkPos('loc_13') },
      { title: 'خانواده', desc: 'به فاطمه کمک کن نشانی از خانواده‌اش در بلوار غربی پیدا کند.', objType: 'EXPLORE', objText: 'مرکز اطلاع‌رسانی بلوار غربی را بررسی کن', target: 1, loc: [-52, 0, -4] },
      { title: 'آینده', desc: 'با فاطمه در مدرسه قدیمی درباره مدرسه فردا و رویاهای بچه‌ها گفتگو کن.', objType: 'TALK_TO', objText: 'با فاطمه درباره آینده گفتگو کن', target: 1, loc: getLandmarkPos('loc_13') },
    ],
  },
  {
    key: 'yousef',
    charId: 'YOUSEF',
    charName: 'یوسف',
    dialogueTree: 'story_yousef_main',
    startEpisode: 5,
    steps: [
      { title: 'اسکیت‌باز', desc: 'یوسف با کلاه قرمز برعکس و اسکیت چرخ‌دار را در پیست بلوار جنوبی ببین.', objType: 'EXPLORE', objText: 'به پیست اسکیت یوسف در بلوار جنوبی برو', target: 1, loc: getLandmarkPos('loc_15') },
      { title: 'مسابقه', desc: 'در مسیر بلوار جنوبی تا چهارراه کتاب و نور با یوسف رقابت کن.', objType: 'REACH_LOCATION', objText: 'به چهارراه کتاب و نور برس', target: 1, loc: getLandmarkPos('loc_28') },
      { title: 'پرچم روی چرخ', desc: 'پرچم را برای حرکت نمایشی یوسف در بلوار جنوبی همراهی کن.', objType: 'CARRY_FLAG', objText: 'پرچم را ۲۵ ثانیه در مسیر بلوار جنوبی حمل کن', target: 25, loc: getLandmarkPos('loc_15') },
      { title: 'پرواز', desc: 'جمعیت را برای تماشای حرکت نمایشی یوسف در بلوار جنوبی جمع کن.', objType: 'GATHER_CROWD', objText: '۵۰ نفر تماشاگر جمع کن', target: 50, loc: getLandmarkPos('loc_04') },
      { title: 'قهرمان جوان', desc: 'در پیست بلوار جنوبی با یوسف درباره الهام‌بخشی به جوانان ۴۰۰ شهر صحبت کن.', objType: 'TALK_TO', objText: 'با یوسف گفتگو کن', target: 1, loc: getLandmarkPos('loc_15') },
    ],
  },
  {
    key: 'drnouri',
    charId: 'DRNOURI',
    charName: 'دکتر نوری',
    dialogueTree: 'story_drnouri_main',
    startEpisode: 6,
    steps: [
      { title: 'روانشناس', desc: 'در کلینیک آرامش بلوار غربی با دکتر نوری (کت قهوه‌ای و عینک گرد طلایی) گفتگو کن.', objType: 'TALK_TO', objText: 'در کلینیک غربی با دکتر نوری صحبت کن', target: 1, loc: getLandmarkPos('loc_17') },
      { title: 'گوش دادن', desc: 'در گوشه‌ای آرام از بلوار غربی ۲۰ ثانیه به حرف‌های دل مردم گوش بسپار.', objType: 'SURVIVE', objText: '۲۰ ثانیه در حلقه گفتگو بمان', target: 20, loc: [-30, 0, 4] },
      { title: 'تحلیل', desc: 'گزارش وضعیت روحیه محله‌ها را به کلینیک دکتر نوری برسان.', objType: 'DELIVER', objText: 'یادداشت وضعیت میدان را به دکتر نوری تحویل بده', target: 1, loc: getLandmarkPos('loc_17') },
      { title: 'درمان', desc: 'در کنج آرام شمال‌غربی میدان در جلسه آرام‌سازی جمعی به دکتر نوری کمک کن.', objType: 'PROTECT', objText: '۲۵ ثانیه فضای امن جلسه را حفظ کن', target: 25, loc: getLandmarkPos('loc_05') },
      { title: 'امید', desc: 'با همکاری دکتر نوری در میدان مرکزی موج تازه‌ای از امید بساز (کلید F7).', objType: 'CHANT', objText: '۱۵ ثانیه شعار امید سر بده (کلید F7)', target: 15, loc: FLAG_POLE_POS },
    ],
  },
];

function buildCharacterMissions(): { missions: SideMissionConfig[]; chains: ChainConfig[] } {
  const missions: SideMissionConfig[] = [];
  const chains: ChainConfig[] = [];

  for (const spec of CHARACTER_CHAIN_SPECS) {
    const chainIds: string[] = [];

    spec.steps.forEach((step, idx) => {
      const num = idx + 1;
      const id = `char_${spec.key}_${num}`;
      const prevId = idx > 0 ? `char_${spec.key}_${idx}` : undefined;
      const nextId = idx < 4 ? `char_${spec.key}_${num + 1}` : undefined;
      chainIds.push(id);

      missions.push({
        id,
        title: `${step.title} (${spec.charName})`,
        description: step.desc,
        type: 'SIDE',
        episode: spec.startEpisode,
        act: idx < 2 ? 1 : 2,
        category: 'character',
        giver: spec.charId,
        dialogueTree: spec.dialogueTree,
        giverDialogue: step.desc,
        canAbandon: true,
        location: step.loc,
        prerequisites: prevId ? [prevId] : [],
        unlocks: nextId ? [nextId] : [],
        tags: ['شخصیتی', spec.charName],
        objectives: [
          {
            id: `${id}_o1`,
            type: step.objType,
            description: step.objText,
            targetValue: step.target,
            location: step.loc,
            radius: 8,
            targetEntity: step.objType === 'TALK_TO' ? spec.charId : null,
          },
        ],
        rewards: [
          {
            id: `rw_${id}_xp`,
            type: 'xp',
            amount: 80 + num * 30,
            description: `${80 + num * 30} امتیاز تجربه`,
            rarity: num >= 4 ? 'epic' : num >= 2 ? 'rare' : 'common',
          },
          {
            id: `rw_${id}_rel`,
            type: 'relationship',
            amount: 12,
            targetCharacter: spec.charId,
            description: `+۱۲ رابطه با ${spec.charName}`,
            rarity: 'rare',
          },
        ],
      });
    });

    chains.push({
      id: `chain_char_${spec.key}`,
      name: `زنجیره داستانی ${spec.charName}`,
      missions: chainIds,
      rewards: [
        { id: `rw_cc_${spec.key}_xp`, type: 'xp', amount: 300, description: `۳۰۰ امتیاز تجربه پایان زنجیره ${spec.charName}`, rarity: 'epic' },
        { id: `rw_cc_${spec.key}_rel`, type: 'relationship', amount: 25, targetCharacter: spec.charId, description: `+۲۵ رابطه عمیق با ${spec.charName}`, rarity: 'legendary' },
      ],
    });
  }

  return { missions, chains };
}

const built = buildCharacterMissions();

/** تمام ۳۰ مأموریت شخصیتی (۶ شخصیت × ۵ مأموریت) */
export const CHARACTER_MISSIONS: readonly SideMissionConfig[] = built.missions;

/** تمام ۶ زنجیره شخصیتی */
export const CHARACTER_CHAINS: readonly ChainConfig[] = built.chains;
