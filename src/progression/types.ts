import type { MissionEvalContext, RewardConfig } from '@/mission/types';

/** دسته‌بندی دستاوردهای بازی */
export type AchievementCategory = 'story' | 'crowd' | 'flag' | 'character' | 'challenge' | 'secret';

/** شرط باز شدن دستاورد */
export type AchievementCondition = (ctx: ProgressionEvalContext) => { unlocked: boolean; progress: number };

/** تنظیمات تعریف دستاورد */
export interface AchievementDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly icon: string;
  readonly category: AchievementCategory;
  readonly targetProgress: number;
  readonly reward: RewardConfig;
  readonly isSecret: boolean;
  readonly condition: AchievementCondition;
}

/** انواع محتوای قابل باز شدن */
export type UnlockType = 'region' | 'character' | 'dialogue' | 'mission' | 'item' | 'mode';

/** شرط باز شدن محتوا */
export type UnlockCondition = (ctx: ProgressionEvalContext) => boolean;

/** تعریف یک محتوای قفل‌شده */
export interface UnlockDefinition {
  readonly id: string;
  readonly name: string;
  readonly type: UnlockType;
  readonly content: string;
  readonly condition: UnlockCondition;
}

/** ورودی تاریخچه دریافت تجربه (XP) */
export interface XPEntry {
  readonly amount: number;
  readonly source: string;
  readonly timestamp: number;
  readonly levelAfter: number;
}

/** آمار جامع بازیکن */
export interface PlayerStats {
  readonly nightsPlayed: number;
  readonly distanceWalked: number;
  readonly flagsCarried: number;
  readonly crowdGathered: number;
  readonly chantsStarted: number;
  readonly dialoguesCompleted: number;
  readonly choicesMade: number;
  readonly missionsCompleted: number;
  readonly missionsFailed: number;
  readonly achievementsUnlocked: number;
  readonly playTimeSeconds: number;
  readonly rainCount: number;
  readonly stormCount: number;
  readonly lightningCount: number;
}

/** زمینه کامل ارزیابی پیشرفت و دستاوردها */
export interface ProgressionEvalContext extends MissionEvalContext {
  readonly stats: ReadonlyMap<string, number>;
  readonly playTimeSeconds: number;
  readonly collectedFlags: number;
  readonly collectedStories: number;
  readonly discoveredLocations: number;
  readonly metNpcs: number;
  readonly takenPhotos: number;
}

/** خلاصه وضعیت پیشرفت برای نمایش در نوار HUD */
export interface ProgressionSnapshot {
  readonly level: number;
  readonly currentXP: number;
  readonly xpToNextLevel: number;
  readonly levelProgress: number;
  readonly totalXP: number;
  readonly completionPercent: number;
  readonly unlockedAchievements: number;
  readonly totalAchievements: number;
  readonly playTimeFormatted: string;
}
