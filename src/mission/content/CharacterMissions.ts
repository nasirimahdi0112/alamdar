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
    dialogueTree: 'sara_intro',
    startEpisode: 1,
    steps: [
      { title: 'دختر مدرسه‌ای', desc: 'سارا را با خیال راحت به مدرسه محله‌اش همراهی کن.', objType: 'ESCORT', objText: 'سارا را به مدرسه برسان', target: 1, loc: [-30, 0, -24] },
      { title: 'کوله‌پشتی', desc: 'کوله‌پشتی گمشده سارا را در کوچه پیدا کن.', objType: 'COLLECT', objText: 'کوله‌پشتی سارا را پیدا کن', target: 1, loc: [-22, 0, 14] },
      { title: 'امتحان', desc: 'در شب شلوغ، گوشه آرامی برای درس خواندن سارا پیدا کن.', objType: 'PROTECT', objText: '۱۵ ثانیه سکوت کنار سارا را حفظ کن', target: 15, loc: [-28, 0, 20] },
      { title: 'انتخاب', desc: 'در دوراهی مدرسه و خیابان پای حرف دل سارا بنشین.', objType: 'TALK_TO', objText: 'با سارا درباره انتخابش گفتگو کن', target: 1, loc: [-12, 0, 12] },
      { title: 'رشد', desc: 'سارا دیگر آن دختر کوچک نیست؛ کنار او در میدان بایست.', objType: 'CARRY_FLAG', objText: 'در کنار سارا پرچم را بالا نگه دار', target: 20, loc: [0, 0, 0] },
    ],
  },
  {
    key: 'hajreza',
    charId: 'HAJREZA',
    charName: 'حاج‌رضا',
    dialogueTree: 'haj_reza_intro',
    startEpisode: 1,
    steps: [
      { title: 'جنگ اول', desc: 'خاطره نخستین روزهای جنگ اول را از زبان حاج‌رضا بشنو.', objType: 'TALK_TO', objText: 'با حاج‌رضا گفتگو کن', target: 1, loc: [20, 0, -12] },
      { title: 'عصا', desc: 'عصای یادگار حاج‌رضا را که در شلوغی جا مانده پیدا کن.', objType: 'COLLECT', objText: 'عصای حاج‌رضا را برگردان', target: 1, loc: [34, 0, -22] },
      { title: 'پرچم قدیمی', desc: 'به انباری محله برو و پرچم کهنه جنگ اول را ببین.', objType: 'EXPLORE', objText: 'محل نگهداری پرچم قدیمی را ببین', target: 1, loc: [42, 0, -14] },
      { title: 'انتقال', desc: 'شاهد لحظه سپردن پرچم قدیمی حاج‌رضا به دست سارا باش.', objType: 'DELIVER', objText: 'پرچم قدیمی را به سارا برسان', target: 1, loc: [4, 0, 10] },
      { title: 'خداحافظی', desc: 'آخرین گفتگوی صمیمی و به‌یادماندنی با حاج‌رضا.', objType: 'TALK_TO', objText: 'با حاج‌رضا خداحافظی کن', target: 1, loc: [18, 0, -10] },
    ],
  },
  {
    key: 'mehdi',
    charId: 'MEHDI',
    charName: 'مهدی',
    dialogueTree: 'mehdi_intro',
    startEpisode: 3,
    steps: [
      { title: 'آتش‌نشان', desc: 'در عملیات شبانه امداد با مهدی همراه شو.', objType: 'REACH_LOCATION', objText: 'به نقطه عملیات امداد برس', target: 1, loc: [38, 0, 24] },
      { title: 'نجات', desc: 'در تخلیه ایمن ساکنان ساختمان به مهدی کمک کن.', objType: 'ESCORT', objText: 'ساکنان را به جای امن ببر', target: 1, loc: [24, 0, 34] },
      { title: 'انتخاب سخت', desc: 'در لحظه تصمیم‌گیری دشوار با مهدی همفکری کن.', objType: 'TALK_TO', objText: 'با مهدی مشورت کن', target: 1, loc: [32, 0, 20] },
      { title: 'قهرمان', desc: 'در میان جمعیت قدردانی مردم از مهدی را ثبت کن.', objType: 'GATHER_CROWD', objText: '۴۰ نفر را برای قدردانی جمع کن', target: 40, loc: [16, 0, 16] },
      { title: 'بازگشت', desc: 'مهدی را پس از پایان شیفت سخت تا ایستگاه همراهی کن.', objType: 'REACH_LOCATION', objText: 'با مهدی به ایستگاه برگرد', target: 1, loc: [44, 0, 28] },
    ],
  },
  {
    key: 'fatemeh',
    charId: 'FATEMEH',
    charName: 'فاطمه',
    dialogueTree: 'fatemeh_intro',
    startEpisode: 4,
    steps: [
      { title: 'معلم', desc: 'فاطمه را در کلاس کوچک شبانه‌اش ملاقات کن.', objType: 'TALK_TO', objText: 'در کلاس با فاطمه صحبت کن', target: 1, loc: [-36, 0, -26] },
      { title: 'بچه‌ها', desc: 'دفتر و مدادهای بچه‌ها را به کلاس درس برسان.', objType: 'DELIVER', objText: 'وسایل درس را به کلاس برسان', target: 1, loc: [-32, 0, -22] },
      { title: 'درس امید', desc: 'در کلاس درس امید فاطمه شرکت کن و همراه بچه‌ها بمان.', objType: 'PROTECT', objText: '۲۰ ثانیه در کلاس امید همراه بمان', target: 20, loc: [-34, 0, -24] },
      { title: 'خانواده', desc: 'به فاطمه کمک کن نشانی از خانواده‌اش در بخش غربی پیدا کند.', objType: 'EXPLORE', objText: 'مرکز اطلاع‌رسانی غربی را بررسی کن', target: 1, loc: [-50, 0, -8] },
      { title: 'آینده', desc: 'با فاطمه درباره مدرسه فردا و رویاهای بچه‌ها گفتگو کن.', objType: 'TALK_TO', objText: 'با فاطمه درباره آینده گفتگو کن', target: 1, loc: [-26, 0, -18] },
    ],
  },
  {
    key: 'yousef',
    charId: 'YOUSEF',
    charName: 'یوسف',
    dialogueTree: 'yousef_intro',
    startEpisode: 5,
    steps: [
      { title: 'اسکیت‌باز', desc: 'یوسف را هنگام تمرین شبانه در پیست بلوار ببین.', objType: 'EXPLORE', objText: 'به محل تمرین یوسف برو', target: 1, loc: [14, 0, 44] },
      { title: 'مسابقه', desc: 'در یک مسیر کوتاه بلوار با یوسف رقابت کن.', objType: 'REACH_LOCATION', objText: 'به خط پایان بلوار برس', target: 1, loc: [-26, 0, 44] },
      { title: 'پرچم روی چرخ', desc: 'پرچم را برای حرکت نمایشی یوسف در بلوار همراهی کن.', objType: 'CARRY_FLAG', objText: 'پرچم را ۲۵ ثانیه در مسیر بلوار حمل کن', target: 25, loc: [0, 0, 40] },
      { title: 'پرواز', desc: 'جمعیت را برای تماشای حرکت نمایشی یوسف جمع کن.', objType: 'GATHER_CROWD', objText: '۵۰ نفر تماشاگر جمع کن', target: 50, loc: [8, 0, 36] },
      { title: 'قهرمان جوان', desc: 'با یوسف درباره الهام‌بخشی به جوانان ۴۰۰ شهر صحبت کن.', objType: 'TALK_TO', objText: 'با یوسف گفتگو کن', target: 1, loc: [12, 0, 40] },
    ],
  },
  {
    key: 'drnouri',
    charId: 'DRNOURI',
    charName: 'دکتر نوری',
    dialogueTree: 'dr_nouri_intro',
    startEpisode: 6,
    steps: [
      { title: 'روانشناس', desc: 'نخستین گفتگوی عمیق با دکتر نوری درباره روح جمعی شهر.', objType: 'TALK_TO', objText: 'با دکتر نوری صحبت کن', target: 1, loc: [-44, 0, -12] },
      { title: 'گوش دادن', desc: 'در گوشه‌ای آرام به حرف‌های دل مردم شهر گوش بسپار.', objType: 'SURVIVE', objText: '۲۰ ثانیه در حلقه گفتگو بمان', target: 20, loc: [-34, 0, 4] },
      { title: 'تحلیل', desc: 'گزارش وضعیت روحیه محله‌ها را به دکتر نوری برسان.', objType: 'DELIVER', objText: 'یادداشت وضعیت میدان را تحویل بده', target: 1, loc: [-44, 0, -12] },
      { title: 'درمان', desc: 'در جلسه آرام‌سازی جمعی به دکتر نوری کمک کن.', objType: 'PROTECT', objText: 'فضای امن جلسه را حفظ کن', target: 25, loc: [-20, 0, -6] },
      { title: 'امید', desc: 'با همکاری دکتر نوری موج تازه‌ای از امید در میدان بساز.', objType: 'CHANT', objText: 'شعار امید را سر بده', target: 15, loc: [0, 0, 0] },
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
