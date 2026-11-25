import type { MissionConfigSchema } from '@/mission/types';

/**
 * پیکربندی کامل سیستم مأموریت‌ها، اهداف، پیشرفت، جمع‌آوری، چالش‌ها و جوایز بازی علم‌دار
 */
const MISSION_CONFIG: MissionConfigSchema = {
  // انواع مأموریت
  TYPES: {
    MAIN: {
      name: 'اصلی',
      color: '#FFD700',
      icon: 'star',
      priority: 1,
      canFail: false,
    },
    SIDE: {
      name: 'فرعی',
      color: '#4FC3F7',
      icon: 'circle',
      priority: 2,
      canFail: true,
    },
    DYNAMIC: {
      name: 'پویا',
      color: '#81C784',
      icon: 'bolt',
      priority: 3,
      canFail: true,
      timeLimited: true,
    },
    HIDDEN: {
      name: 'مخفی',
      color: '#CE93D8',
      icon: 'eye',
      priority: 4,
      canFail: false,
      secret: true,
    },
    CHALLENGE: {
      name: 'چالشی',
      color: '#FF8A65',
      icon: 'trophy',
      priority: 5,
      canFail: true,
      repeatable: true,
    },
    COLLECTION: {
      name: 'جمع‌آوری',
      color: '#A1887F',
      icon: 'box',
      priority: 6,
      canFail: false,
    },
  },

  // انواع هدف
  OBJECTIVES: {
    REACH_LOCATION: {
      name: 'رسیدن به مکان',
      icon: 'map_pin',
    },
    CARRY_FLAG: {
      name: 'حمل پرچم',
      icon: 'flag',
    },
    GATHER_CROWD: {
      name: 'جمع کردن جمعیت',
      icon: 'people',
    },
    TALK_TO: {
      name: 'صحبت با شخصیت',
      icon: 'chat',
    },
    SURVIVE: {
      name: 'بقا',
      icon: 'shield',
    },
    PROTECT: {
      name: 'محافظت',
      icon: 'heart',
    },
    COLLECT: {
      name: 'جمع‌آوری آیتم',
      icon: 'gem',
    },
    CHANT: {
      name: 'شعار دادن',
      icon: 'megaphone',
    },
    EXPLORE: {
      name: 'اکتشاف',
      icon: 'compass',
    },
    ESCORT: {
      name: 'اسکورت',
      icon: 'walk',
    },
    DEFEND: {
      name: 'دفاع',
      icon: 'wall',
    },
    DELIVER: {
      name: 'رساندن',
      icon: 'package',
    },
  },

  // تنظیمات پیشرفت
  PROGRESSION: {
    XP_PER_LEVEL: 100,
    MAX_LEVEL: 50,
    XP_MULTIPLIERS: {
      MAIN: 2.0,
      SIDE: 1.0,
      DYNAMIC: 0.5,
      HIDDEN: 3.0,
      CHALLENGE: 1.5,
      COLLECTION: 0.8,
    },
  },

  // تنظیمات جمع‌آوری
  COLLECTION: {
    TOTAL_FLAGS: 20,
    TOTAL_STORIES: 50,
    TOTAL_LOCATIONS: 30,
    TOTAL_NPCS: 40,
    TOTAL_PHOTOS: 15,
  },

  // تنظیمات چالش
  CHALLENGE: {
    DAILY_LIMIT: 3,
    WEEKLY_LIMIT: 7,
    DIFFICULTY_LEVELS: ['easy', 'medium', 'hard', 'epic'],
  },

  // جوایز
  REWARDS: {
    TYPES: ['xp', 'item', 'unlock', 'relationship', 'morale', 'cosmetic'],
    RARITY_LEVELS: ['common', 'rare', 'epic', 'legendary'],
  },
};

export default MISSION_CONFIG;
