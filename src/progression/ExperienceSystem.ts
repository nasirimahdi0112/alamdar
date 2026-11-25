import MISSION_CONFIG from '@/config/missionConfig';
import type { RewardConfig } from '@/mission/types';
import type { XPEntry } from '@/progression/types';

const STORAGE_KEY = 'alamdar_progression_xp_v1';

interface SavedXPData {
  totalXP: number;
  currentLevel: number;
  xpHistory: XPEntry[];
}

/**
 * سیستم امتیاز تجربه و سطح‌بندی بازیکن (سطح ۱ تا ۵۰)
 * فرمول کل تجربه مورد نیاز برای رسیدن به سطح n: 100 * n * (n + 1) / 2
 */
export class ExperienceSystem {
  private currentXP = 0;
  private currentLevel = 1;
  private xpToNextLevel = MISSION_CONFIG.PROGRESSION.XP_PER_LEVEL;
  private totalXP = 0;
  private xpHistory: XPEntry[] = [];
  private levelUpCallback: ((newLevel: number, rewards: RewardConfig[]) => void) | null = null;

  public constructor() {
    this.recalculateFromTotal();
  }

  /** اتصال شنونده ارتقای سطح */
  public onLevelUp(cb: (newLevel: number, rewards: RewardConfig[]) => void): void {
    this.levelUpCallback = cb;
  }

  /** محاسبه کل تجربه تجمعی مورد نیاز برای سطح n (100 * n * (n + 1) / 2) */
  public static getTotalXPForLevel(level: number): number {
    if (level <= 0) return 0;
    const base = MISSION_CONFIG.PROGRESSION.XP_PER_LEVEL;
    return (base * level * (level + 1)) / 2;
  }

  /** افزودن امتیاز تجربه و بررسی ارتقای سطح */
  public addXP(amount: number, source: string): RewardConfig[] {
    if (amount <= 0) return [];
    const rounded = Math.round(amount);
    const prevLevel = this.currentLevel;
    this.totalXP += rounded;
    this.recalculateFromTotal();

    this.xpHistory.push({
      amount: rounded,
      source,
      timestamp: Date.now(),
      levelAfter: this.currentLevel,
    });
    if (this.xpHistory.length > 100) {
      this.xpHistory.splice(0, this.xpHistory.length - 100);
    }

    const earnedRewards: RewardConfig[] = [];
    if (this.currentLevel > prevLevel) {
      for (let lv = prevLevel + 1; lv <= this.currentLevel; lv++) {
        const rewards = this.getLevelRewards(lv);
        earnedRewards.push(...rewards);
        this.levelUpCallback?.(lv, rewards);
      }
    }

    this.save();
    return earnedRewards;
  }

  private recalculateFromTotal(): void {
    const maxLevel = MISSION_CONFIG.PROGRESSION.MAX_LEVEL;
    let lv = 1;
    while (lv < maxLevel && this.totalXP >= ExperienceSystem.getTotalXPForLevel(lv)) {
      lv++;
    }
    this.currentLevel = lv;

    const prevThreshold = lv <= 1 ? 0 : ExperienceSystem.getTotalXPForLevel(lv - 1);
    const nextThreshold = ExperienceSystem.getTotalXPForLevel(lv);
    this.currentXP = Math.max(0, this.totalXP - prevThreshold);
    this.xpToNextLevel = Math.max(1, nextThreshold - prevThreshold);
  }

  public getLevel(): number {
    return this.currentLevel;
  }

  public getXP(): number {
    return this.currentXP;
  }

  public getTotalXP(): number {
    return this.totalXP;
  }

  public getXPToNextLevel(): number {
    if (this.currentLevel >= MISSION_CONFIG.PROGRESSION.MAX_LEVEL) {
      return 0;
    }
    return Math.max(0, this.xpToNextLevel - this.currentXP);
  }

  public getLevelSpanXP(): number {
    return this.xpToNextLevel;
  }

  public getProgress(): number {
    if (this.currentLevel >= MISSION_CONFIG.PROGRESSION.MAX_LEVEL) {
      return 1;
    }
    return Math.min(1, Math.max(0, this.currentXP / this.xpToNextLevel));
  }

  public getHistory(): readonly XPEntry[] {
    return this.xpHistory;
  }

  /** جوایز هر سطح: هر ۵ سطح آیتم ویژه، هر ۱۰ سطح باز شدن محتوا، سطح ۵۰ جایزه نهایی */
  public getLevelRewards(level: number): RewardConfig[] {
    const rewards: RewardConfig[] = [];

    if (level % 5 === 0) {
      rewards.push({
        id: `level_item_${level}`,
        type: 'item',
        amount: 1,
        itemId: `alamdar_badge_lv${level}`,
        description: `نشان ویژه علم‌دار (سطح ${level})`,
        rarity: level >= 30 ? 'epic' : 'rare',
      });
    }

    if (level % 10 === 0) {
      rewards.push({
        id: `level_unlock_${level}`,
        type: 'unlock',
        amount: 1,
        itemId: `unlock_tier_${level}`,
        description: `باز شدن محتوای تازه سطح ${level}`,
        rarity: level >= 40 ? 'legendary' : 'epic',
      });
    }

    if (level === MISSION_CONFIG.PROGRESSION.MAX_LEVEL) {
      rewards.push({
        id: 'level_final_50',
        type: 'cosmetic',
        amount: 1,
        itemId: 'golden_alamdar_banner',
        description: 'پرچم طلایی جاودانه ۲۰۰ شب (جایزه نهایی سطح ۵۰)',
        rarity: 'legendary',
      });
    }

    return rewards;
  }

  public save(): void {
    try {
      const payload: SavedXPData = {
        totalXP: this.totalXP,
        currentLevel: this.currentLevel,
        xpHistory: this.xpHistory.slice(-40),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ذخیره‌سازی در حالت محدود نادیده گرفته می‌شود
    }
  }

  public load(): void {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<SavedXPData>;
      if (typeof parsed.totalXP === 'number' && Number.isFinite(parsed.totalXP)) {
        this.totalXP = Math.max(0, parsed.totalXP);
      }
      if (Array.isArray(parsed.xpHistory)) {
        this.xpHistory = parsed.xpHistory.filter(
          (entry): entry is XPEntry =>
            typeof entry === 'object' &&
            entry !== null &&
            typeof entry.amount === 'number' &&
            typeof entry.source === 'string'
        );
      }
      this.recalculateFromTotal();
    } catch {
      // داده‌های نامعتبر نادیده گرفته می‌شوند
    }
  }
}
