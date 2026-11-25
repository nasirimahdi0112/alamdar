import type { RewardConfig } from '@/mission/types';
import type {
  AchievementCategory,
  AchievementCondition,
  AchievementDefinition,
  ProgressionEvalContext,
} from '@/progression/types';

const STORAGE_KEY = 'alamdar_progression_achievements_v1';

interface SavedAchievementState {
  unlocked: string[];
  progress: Record<string, number>;
}

/** نماینده یک دستاورد بازی */
export class Achievement {
  public readonly id: string;
  public readonly name: string;
  public readonly description: string;
  public readonly icon: string;
  public readonly category: AchievementCategory;
  public readonly condition: AchievementCondition;
  public readonly reward: RewardConfig;
  public readonly isSecret: boolean;
  public readonly targetProgress: number;
  public isUnlocked = false;
  public progress = 0;

  public constructor(def: AchievementDefinition) {
    this.id = def.id;
    this.name = def.name;
    this.description = def.description;
    this.icon = def.icon;
    this.category = def.category;
    this.condition = def.condition;
    this.reward = def.reward;
    this.isSecret = def.isSecret;
    this.targetProgress = Math.max(1, def.targetProgress);
  }

  public getProgressRatio(): number {
    return Math.min(1, Math.max(0, this.progress / this.targetProgress));
  }
}

/**
 * سیستم مدیریت دستاوردهای بازی در ۶ دسته:
 * داستانی، جمعیتی، پرچمی، شخصیتی، چالشی و مخفی
 */
export class AchievementSystem {
  private readonly achievements: Map<string, Achievement> = new Map();
  private readonly unlocked: Set<string> = new Set();
  private readonly progress: Map<string, number> = new Map();
  private unlockCallback: ((achievement: Achievement) => void) | null = null;

  public onUnlock(cb: (achievement: Achievement) => void): void {
    this.unlockCallback = cb;
  }

  public init(): void {
    const definitions: AchievementDefinition[] = [
      // ۱. داستانی
      {
        id: 'ach_first_night',
        name: 'شب اول',
        description: 'اولین شب و مأموریت‌های اپیزود ۱ را کامل کن',
        icon: '🌙',
        category: 'story',
        targetProgress: 1,
        isSecret: false,
        reward: { id: 'rw_ach_first_night', type: 'xp', amount: 150, description: '۱۵۰ امتیاز تجربه', rarity: 'common' },
        condition: (ctx) => {
          const done = ctx.completedMissions.has('ep1_main_3');
          return { unlocked: done, progress: done ? 1 : 0 };
        },
      },
      {
        id: 'ach_200_nights',
        name: '۲۰۰ شب',
        description: 'تمام شب‌های حماسه را تا شب دویستم کامل کن',
        icon: '✨',
        category: 'story',
        targetProgress: 200,
        isSecret: false,
        reward: { id: 'rw_ach_200', type: 'xp', amount: 1000, description: '۱۰۰۰ امتیاز تجربه', rarity: 'legendary' },
        condition: (ctx) => {
          const nights = ctx.stats.get('nightsPlayed') ?? 1;
          const done = nights >= 200 || ctx.completedMissions.has('ep7_main_3');
          return { unlocked: done, progress: done ? 200 : Math.min(200, nights) };
        },
      },
      {
        id: 'ach_ending_a',
        name: 'پایان الف',
        description: 'پایان‌بندی حماسی داستان را تجربه کن',
        icon: '📖',
        category: 'story',
        targetProgress: 1,
        isSecret: false,
        reward: { id: 'rw_ach_end_a', type: 'xp', amount: 600, description: '۶۰۰ امتیاز تجربه', rarity: 'epic' },
        condition: (ctx) => {
          const done = ctx.completedMissions.has('ep10_main_3');
          return { unlocked: done, progress: done ? 1 : 0 };
        },
      },
      {
        id: 'ach_secret_ending',
        name: 'پایان مخفی',
        description: 'پایان مخفی بازی را کشف کن و ببین',
        icon: '🔮',
        category: 'story',
        targetProgress: 1,
        isSecret: true,
        reward: { id: 'rw_ach_end_secret', type: 'xp', amount: 1200, description: '۱۲۰۰ امتیاز تجربه', rarity: 'legendary' },
        condition: (ctx) => {
          const done = ctx.completedMissions.has('hidden_201_nights');
          return { unlocked: done, progress: done ? 1 : 0 };
        },
      },

      // ۲. جمعیتی
      {
        id: 'ach_first_step',
        name: 'اولین قدم',
        description: 'اولین نفر را به همراهی با خودت دعوت کن',
        icon: '👣',
        category: 'crowd',
        targetProgress: 1,
        isSecret: false,
        reward: { id: 'rw_ach_step', type: 'xp', amount: 50, description: '۵۰ امتیاز تجربه', rarity: 'common' },
        condition: (ctx) => {
          const maxCrowd = Math.max(ctx.crowdSize, ctx.stats.get('crowdGathered') ?? 0);
          return { unlocked: maxCrowd >= 1, progress: Math.min(1, maxCrowd) };
        },
      },
      {
        id: 'ach_crowd_100',
        name: '۱۰۰ نفر',
        description: '۱۰۰ نفر را در کنار پرچم جمع کن',
        icon: '👥',
        category: 'crowd',
        targetProgress: 100,
        isSecret: false,
        reward: { id: 'rw_ach_c100', type: 'morale', amount: 10, description: '+۱۰ روحیه جمعی', rarity: 'rare' },
        condition: (ctx) => {
          const maxCrowd = Math.max(ctx.crowdSize, ctx.stats.get('crowdGathered') ?? 0);
          return { unlocked: maxCrowd >= 100, progress: Math.min(100, maxCrowd) };
        },
      },
      {
        id: 'ach_crowd_1000',
        name: '۱۰۰۰ نفر',
        description: 'تجمعی هزار نفری در خیابان‌های بیدار بساز',
        icon: '🔥',
        category: 'crowd',
        targetProgress: 1000,
        isSecret: false,
        reward: { id: 'rw_ach_c1000', type: 'xp', amount: 500, description: '۵۰۰ امتیاز تجربه', rarity: 'epic' },
        condition: (ctx) => {
          const maxCrowd = Math.max(ctx.crowdSize, ctx.stats.get('crowdGathered') ?? 0);
          return { unlocked: maxCrowd >= 1000, progress: Math.min(1000, maxCrowd) };
        },
      },
      {
        id: 'ach_crowd_10000',
        name: '۱۰۰۰۰ نفر',
        description: 'بزرگ‌ترین تجمع ده‌هزار نفری شب دویستم را شکل بده',
        icon: '👑',
        category: 'crowd',
        targetProgress: 10000,
        isSecret: false,
        reward: { id: 'rw_ach_c10000', type: 'xp', amount: 1500, description: '۱۵۰۰ امتیاز تجربه', rarity: 'legendary' },
        condition: (ctx) => {
          const maxCrowd = Math.max(ctx.crowdSize, ctx.stats.get('crowdGathered') ?? 0);
          return { unlocked: maxCrowd >= 10000, progress: Math.min(10000, maxCrowd) };
        },
      },

      // ۳. پرچمی
      {
        id: 'ach_alamdar',
        name: 'علم‌دار',
        description: 'برای اولین بار پرچم را بر دوش بگذار و برافراز',
        icon: '🚩',
        category: 'flag',
        targetProgress: 1,
        isSecret: false,
        reward: { id: 'rw_ach_flag1', type: 'xp', amount: 100, description: '۱۰۰ امتیاز تجربه', rarity: 'common' },
        condition: (ctx) => {
          const count = ctx.stats.get('flagsCarried') ?? 0;
          return { unlocked: count >= 1, progress: Math.min(1, count) };
        },
      },
      {
        id: 'ach_great_flagbearer',
        name: 'پرچم‌دار بزرگ',
        description: 'پرچم ۵۰ متری شب دویستم را حمل کن',
        icon: '🏳️',
        category: 'flag',
        targetProgress: 1,
        isSecret: false,
        reward: { id: 'rw_ach_flag50', type: 'cosmetic', amount: 1, itemId: 'grand_banner_aura', description: 'درخشش طلایی پرچم', rarity: 'epic' },
        condition: (ctx) => {
          const done = ctx.completedMissions.has('ep7_main_2');
          return { unlocked: done, progress: done ? 1 : 0 };
        },
      },
      {
        id: 'ach_all_flags',
        name: 'همه پرچم‌ها',
        description: 'تمام ۲۰ پرچم داستانی شهر را جمع‌آوری کن',
        icon: '🎖️',
        category: 'flag',
        targetProgress: 20,
        isSecret: false,
        reward: { id: 'rw_ach_all_flags', type: 'xp', amount: 800, description: '۸۰۰ امتیاز تجربه', rarity: 'legendary' },
        condition: (ctx) => ({
          unlocked: ctx.collectedFlags >= 20,
          progress: Math.min(20, ctx.collectedFlags),
        }),
      },

      // ۴. شخصیتی
      {
        id: 'ach_friend_of_all',
        name: 'دوست همه',
        description: 'رابطه با تمام شخصیت‌های اصلی را به ۱۰۰ برسان',
        icon: '🤝',
        category: 'character',
        targetProgress: 6,
        isSecret: false,
        reward: { id: 'rw_ach_friends', type: 'morale', amount: 25, description: '+۲۵ روحیه جمعی', rarity: 'epic' },
        condition: (ctx) => {
          const chars = ['SARA', 'HAJREZA', 'MEHDI', 'FATEMEH', 'YOUSEF', 'DRNOURI'] as const;
          let maxed = 0;
          for (const id of chars) {
            if (ctx.storyState.getRelationship(id) >= 100) maxed++;
          }
          return { unlocked: maxed >= 6, progress: maxed };
        },
      },
      {
        id: 'ach_storyteller',
        name: 'داستان‌گو',
        description: 'به تمام ۵۰ داستان مردم شهر گوش بسپار',
        icon: '📜',
        category: 'character',
        targetProgress: 50,
        isSecret: false,
        reward: { id: 'rw_ach_stories', type: 'xp', amount: 750, description: '۷۵۰ امتیاز تجربه', rarity: 'epic' },
        condition: (ctx) => ({
          unlocked: ctx.collectedStories >= 50,
          progress: Math.min(50, ctx.collectedStories),
        }),
      },

      // ۵. چالشی
      {
        id: 'ach_flaming',
        name: 'شعله‌ور',
        description: 'در اوج طوفان شبانه پرچم را استوار بالا نگه دار',
        icon: '⚡',
        category: 'challenge',
        targetProgress: 1,
        isSecret: false,
        reward: { id: 'rw_ach_storm', type: 'xp', amount: 300, description: '۳۰۰ امتیاز تجربه', rarity: 'rare' },
        condition: (ctx) => {
          const done = ctx.completedMissions.has('chal_weekly_storm') || (ctx.stats.get('stormCount') ?? 0) >= 1 && (ctx.stats.get('flagsCarried') ?? 0) >= 1;
          return { unlocked: done, progress: done ? 1 : 0 };
        },
      },
      {
        id: 'ach_night_owl',
        name: 'شب زنده‌دار',
        description: 'در مجموع ۲۴ ساعت در شب‌های شهر بیدار بمان',
        icon: '🦉',
        category: 'challenge',
        targetProgress: 86400,
        isSecret: false,
        reward: { id: 'rw_ach_24h', type: 'xp', amount: 900, description: '۹۰۰ امتیاز تجربه', rarity: 'legendary' },
        condition: (ctx) => ({
          unlocked: ctx.playTimeSeconds >= 86400,
          progress: Math.min(86400, Math.floor(ctx.playTimeSeconds)),
        }),
      },

      // ۶. مخفی
      {
        id: 'ach_midnight',
        name: 'نیمه‌شب',
        description: 'مأموریت مخفی نیمه‌شب را با سکوت کامل به پایان برسان',
        icon: '🌌',
        category: 'secret',
        targetProgress: 1,
        isSecret: true,
        reward: { id: 'rw_ach_midnight', type: 'morale', amount: 20, description: '+۲۰ روحیه جمعی', rarity: 'epic' },
        condition: (ctx) => {
          const done = ctx.completedMissions.has('hidden_midnight');
          return { unlocked: done, progress: done ? 1 : 0 };
        },
      },
      {
        id: 'ach_201',
        name: '۲۰۱',
        description: 'مأموریت مخفی ۲۰۱ شب را کامل کن و به فردا قدم بگذار',
        icon: '🌅',
        category: 'secret',
        targetProgress: 1,
        isSecret: true,
        reward: { id: 'rw_ach_201', type: 'xp', amount: 2010, description: '۲۰۱۰ امتیاز تجربه افسانه‌ای', rarity: 'legendary' },
        condition: (ctx) => {
          const done = ctx.completedMissions.has('hidden_201_nights');
          return { unlocked: done, progress: done ? 1 : 0 };
        },
      },
    ];

    this.achievements.clear();
    for (const def of definitions) {
      const ach = new Achievement(def);
      if (this.unlocked.has(ach.id)) {
        ach.isUnlocked = true;
        ach.progress = ach.targetProgress;
      } else {
        const savedProg = this.progress.get(ach.id);
        if (savedProg !== undefined) {
          ach.progress = savedProg;
        }
      }
      this.achievements.set(ach.id, ach);
    }
  }

  public checkAchievements(ctx: ProgressionEvalContext): void {
    let changed = false;
    this.achievements.forEach((ach) => {
      if (ach.isUnlocked) return;
      const result = ach.condition(ctx);
      if (result.progress !== ach.progress) {
        ach.progress = result.progress;
        this.progress.set(ach.id, result.progress);
        changed = true;
      }
      if (result.unlocked) {
        this.unlockAchievement(ach.id);
        changed = false; // unlockAchievement خودش ذخیره می‌کند
      }
    });
    if (changed) {
      this.save();
    }
  }

  public unlockAchievement(id: string): Achievement | null {
    const ach = this.achievements.get(id);
    if (!ach || ach.isUnlocked) return null;
    ach.isUnlocked = true;
    ach.progress = ach.targetProgress;
    this.unlocked.add(id);
    this.progress.set(id, ach.targetProgress);
    this.save();
    this.unlockCallback?.(ach);
    return ach;
  }

  public getAchievements(): Achievement[] {
    return Array.from(this.achievements.values());
  }

  public getUnlockedAchievements(): Achievement[] {
    return Array.from(this.achievements.values()).filter((a) => a.isUnlocked);
  }

  public getUnlockedCount(): number {
    return this.unlocked.size;
  }

  public getTotalCount(): number {
    return this.achievements.size;
  }

  public getProgress(id: string): number {
    return this.achievements.get(id)?.progress ?? 0;
  }

  public save(): void {
    try {
      const progressObj: Record<string, number> = {};
      this.progress.forEach((v, k) => {
        progressObj[k] = v;
      });
      const payload: SavedAchievementState = {
        unlocked: Array.from(this.unlocked),
        progress: progressObj,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // نادیده گرفته می‌شود
    }
  }

  public load(): void {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<SavedAchievementState>;
      parsed.unlocked?.forEach((id) => {
        this.unlocked.add(id);
        const ach = this.achievements.get(id);
        if (ach) {
          ach.isUnlocked = true;
          ach.progress = ach.targetProgress;
        }
      });
      if (parsed.progress && typeof parsed.progress === 'object') {
        for (const [id, val] of Object.entries(parsed.progress)) {
          if (typeof val === 'number' && Number.isFinite(val)) {
            this.progress.set(id, val);
            const ach = this.achievements.get(id);
            if (ach && !ach.isUnlocked) {
              ach.progress = val;
            }
          }
        }
      }
    } catch {
      // نادیده گرفته می‌شود
    }
  }
}
