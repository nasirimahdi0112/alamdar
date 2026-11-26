import { FLAG_POLE_POS, getLandmarkPos } from '@/config/cityLandmarks';
import type { DynamicMissionTemplate } from '@/mission/types';

/**
 * ۶ قالب تولید مأموریت‌های پویا همگام با مختصات بدون برخورد شهر سه‌بعدی
 */
export const DYNAMIC_MISSION_TEMPLATES: readonly DynamicMissionTemplate[] = [
  {
    id: 'dyn_emergency_shelter',
    title: 'جمع‌آوری اضطراری',
    description: 'باران شدید آغاز شده است! پرچم را سریعاً به زیر سرپناه شمال‌غربی میدان ببر.',
    triggerType: 'rain',
    timeLimit: 180,
    cooldown: 240,
    tags: ['پویا', 'باران'],
    objectives: [
      { id: 'dyn_sh_o1', type: 'CARRY_FLAG', description: 'پرچم را به سرپناه باران اول ببر', targetValue: 1, location: getLandmarkPos('loc_05'), radius: 9 },
    ],
    rewards: [
      { id: 'rw_dyn_sh_xp', type: 'xp', amount: 65, description: '۶۵ امتیاز تجربه', rarity: 'common' },
      { id: 'rw_dyn_sh_rel', type: 'relationship', amount: 6, targetCharacter: 'HAJREZA', description: '+۶ رابطه با حاج‌رضا', rarity: 'rare' },
    ],
  },
  {
    id: 'dyn_rescue_family',
    title: 'نجات فوری',
    description: 'صدای انفجار دوردست مردم را نگران کرده؛ سریعاً به پناهگاه محله غربی برو و خانواده‌ها را آرام کن.',
    triggerType: 'explosion',
    timeLimit: 210,
    cooldown: 300,
    tags: ['پویا', 'امداد'],
    objectives: [
      { id: 'dyn_rs_o1', type: 'REACH_LOCATION', description: 'به پناهگاه محله غربی برس', targetValue: 1, location: getLandmarkPos('loc_08'), radius: 8 },
      { id: 'dyn_rs_o2', type: 'PROTECT', description: '۱۵ ثانیه کنار خانواده بمان و آرامشان کن', targetValue: 15, unitLabel: 'ثانیه', location: getLandmarkPos('loc_08') },
    ],
    rewards: [
      { id: 'rw_dyn_rs_xp', type: 'xp', amount: 85, description: '۸۵ امتیاز تجربه', rarity: 'rare' },
      { id: 'rw_dyn_rs_mo', type: 'morale', amount: 8, description: '+۸ روحیه جمعی', rarity: 'rare' },
    ],
  },
  {
    id: 'dyn_night_chant',
    title: 'شعار شبانه',
    description: 'روحیه مردم بالاست و جمعیت پرشور است! اکنون زمان آغاز یک شعار بزرگ (کلید F7) است.',
    triggerType: 'high_morale',
    timeLimit: 150,
    cooldown: 220,
    tags: ['پویا', 'شعار'],
    objectives: [
      { id: 'dyn_ch_o1', type: 'CHANT', description: 'شعار بزرگ شبانه را ۱۵ ثانیه هدایت کن (کلید F7)', targetValue: 15, unitLabel: 'ثانیه', location: FLAG_POLE_POS },
    ],
    rewards: [
      { id: 'rw_dyn_ch_xp', type: 'xp', amount: 75, description: '۷۵ امتیاز تجربه', rarity: 'common' },
      { id: 'rw_dyn_ch_mo', type: 'morale', amount: 10, description: '+۱۰ روحیه جمعی', rarity: 'rare' },
    ],
  },
  {
    id: 'dyn_storm_flag',
    title: 'حفاظت از پرچم در طوفان',
    description: 'طوفان شدید میدان را درنوردیده؛ پرچم را با قدرت بالا نگه دار تا بر زمین نیفتد!',
    triggerType: 'storm',
    timeLimit: 200,
    cooldown: 300,
    tags: ['پویا', 'طوفان'],
    objectives: [
      { id: 'dyn_st_o1', type: 'CARRY_FLAG', description: 'پرچم را ۳۰ ثانیه در طوفان استوار نگه دار', targetValue: 30, unitLabel: 'ثانیه', location: FLAG_POLE_POS },
    ],
    rewards: [
      { id: 'rw_dyn_st_xp', type: 'xp', amount: 110, description: '۱۱۰ امتیاز تجربه', rarity: 'epic' },
      { id: 'rw_dyn_st_it', type: 'item', amount: 1, itemId: 'storm_proof_ribbon', description: 'روبان مقاوم طوفان', rarity: 'rare' },
    ],
  },
  {
    id: 'dyn_deliver_message',
    title: 'رساندن پیام شبانه',
    description: 'یک پیام مهم باید پیش از پایان زمان به برج ارتباطی بلوار شرقی برسد.',
    triggerType: 'random',
    timeLimit: 180,
    cooldown: 260,
    tags: ['پویا', 'پیام'],
    objectives: [
      { id: 'dyn_ms_o1', type: 'DELIVER', description: 'پیام را به برج ارتباطی شرقی برسان', targetValue: 1, location: getLandmarkPos('loc_16'), radius: 8 },
    ],
    rewards: [
      { id: 'rw_dyn_ms_xp', type: 'xp', amount: 70, description: '۷۰ امتیاز تجربه', rarity: 'common' },
      { id: 'rw_dyn_ms_rel', type: 'relationship', amount: 5, targetCharacter: 'YOUSEF', description: '+۵ رابطه با یوسف', rarity: 'common' },
    ],
  },
  {
    id: 'dyn_help_crowd',
    title: 'کمک به جمعیت خسته',
    description: 'جمعیت پس از ساعت‌ها ایستادگی خسته شده است؛ چای و آب را از ایستگاه کنار میدان بینشان پخش کن.',
    triggerType: 'tired_crowd',
    timeLimit: 220,
    cooldown: 280,
    tags: ['پویا', 'جمعیت'],
    objectives: [
      { id: 'dyn_hc_o1', type: 'COLLECT', description: 'بسته آب و تدارکات را از ایستگاه چای صلواتی بردار', targetValue: 1, location: getLandmarkPos('loc_14'), radius: 7 },
      { id: 'dyn_hc_o2', type: 'DELIVER', description: 'تدارکات را به قلب جمعیت میدان برسان', targetValue: 1, location: [0, 0, 4], radius: 9 },
    ],
    rewards: [
      { id: 'rw_dyn_hc_xp', type: 'xp', amount: 80, description: '۸۰ امتیاز تجربه', rarity: 'common' },
      { id: 'rw_dyn_hc_mo', type: 'morale', amount: 12, description: '+۱۲ روحیه جمعی', rarity: 'rare' },
    ],
  },
];
