import type { RewardConfig } from '@/mission/types';
import { Achievement, AchievementSystem } from '@/progression/AchievementSystem';
import { CompletionTracker } from '@/progression/CompletionTracker';
import { ExperienceSystem } from '@/progression/ExperienceSystem';
import { PlayTimeTracker } from '@/progression/PlayTimeTracker';
import { StatTracker } from '@/progression/StatTracker';
import type { PlayerStats, ProgressionEvalContext, ProgressionSnapshot } from '@/progression/types';
import { Unlock, UnlockSystem } from '@/progression/UnlockSystem';

/**
 * مدیر جامع پیشرفت بازیکن:
 * هماهنگی سیستم تجربه، دستاوردها، محتوای بازشونده، آمار، زمان بازی و درصد تکمیل
 */
export class ProgressionManager {
  public readonly experienceSystem: ExperienceSystem;
  public readonly achievementSystem: AchievementSystem;
  public readonly unlockSystem: UnlockSystem;
  public readonly statTracker: StatTracker;
  public readonly playTimeTracker: PlayTimeTracker;
  public readonly completionTracker: CompletionTracker;

  private initialized = false;
  private statSaveTimer = 0;
  private achievementListeners: Array<(achievement: Achievement) => void> = [];
  private levelUpListeners: Array<(level: number, rewards: RewardConfig[]) => void> = [];
  private unlockListeners: Array<(unlock: Unlock) => void> = [];

  public constructor() {
    this.experienceSystem = new ExperienceSystem();
    this.achievementSystem = new AchievementSystem();
    this.unlockSystem = new UnlockSystem();
    this.statTracker = new StatTracker();
    this.playTimeTracker = new PlayTimeTracker();
    this.completionTracker = new CompletionTracker();
  }

  public async init(): Promise<void> {
    if (this.initialized) return;

    this.achievementSystem.init();
    this.unlockSystem.init();
    this.load();

    this.experienceSystem.onLevelUp((newLevel, rewards) => {
      for (const reward of rewards) {
        if (reward.type === 'unlock' && reward.itemId) {
          this.unlockSystem.unlock(reward.itemId);
        }
      }
      for (const listener of this.levelUpListeners) {
        listener(newLevel, rewards);
      }
    });

    this.achievementSystem.onUnlock((achievement) => {
      this.statTracker.setStat('achievementsUnlocked', this.achievementSystem.getUnlockedCount());
      this.completionTracker.setAchievementCounts(
        this.achievementSystem.getUnlockedCount(),
        this.achievementSystem.getTotalCount()
      );
      if (achievement.reward.type === 'xp') {
        this.experienceSystem.addXP(achievement.reward.amount, `دستاورد: ${achievement.name}`);
      }
      for (const listener of this.achievementListeners) {
        listener(achievement);
      }
    });

    this.unlockSystem.onUnlock((item) => {
      for (const listener of this.unlockListeners) {
        listener(item);
      }
    });

    this.completionTracker.setAchievementCounts(
      this.achievementSystem.getUnlockedCount(),
      this.achievementSystem.getTotalCount()
    );

    this.initialized = true;
  }

  public onAchievementUnlocked(cb: (achievement: Achievement) => void): void {
    this.achievementListeners.push(cb);
  }

  public onLevelUp(cb: (level: number, rewards: RewardConfig[]) => void): void {
    this.levelUpListeners.push(cb);
  }

  public onContentUnlocked(cb: (unlock: Unlock) => void): void {
    this.unlockListeners.push(cb);
  }

  public update(dt: number): void {
    this.playTimeTracker.update(dt);
    this.statTracker.setStat('playTimeSeconds', Math.floor(this.playTimeTracker.getTotalSeconds()));
    this.statSaveTimer += dt;
    if (this.statSaveTimer >= 15 && this.statTracker.isDirty()) {
      this.statSaveTimer = 0;
      this.statTracker.save();
    }
  }

  /** ارزیابی دستاوردها و قفل‌ها بر اساس زمینه فعلی بازی */
  public evaluateProgress(ctx: ProgressionEvalContext): void {
    this.achievementSystem.checkAchievements(ctx);
    this.unlockSystem.checkUnlocks(ctx);
  }

  public addXP(amount: number, source: string): RewardConfig[] {
    return this.experienceSystem.addXP(amount, source);
  }

  public getLevel(): number {
    return this.experienceSystem.getLevel();
  }

  public getXP(): number {
    return this.experienceSystem.getXP();
  }

  public getXPToNextLevel(): number {
    return this.experienceSystem.getXPToNextLevel();
  }

  public getProgressToNextLevel(): number {
    return this.experienceSystem.getProgress();
  }

  public unlockAchievement(achievementId: string): Achievement | null {
    return this.achievementSystem.unlockAchievement(achievementId);
  }

  public getUnlockedAchievements(): Achievement[] {
    return this.achievementSystem.getUnlockedAchievements();
  }

  public getCompletionPercentage(): number {
    return this.completionTracker.getOverallPercentage();
  }

  public getPlayTime(): number {
    return this.playTimeTracker.getTotalSeconds();
  }

  public getStats(): PlayerStats {
    return this.statTracker.getSnapshot();
  }

  public getSnapshot(): ProgressionSnapshot {
    return {
      level: this.experienceSystem.getLevel(),
      currentXP: this.experienceSystem.getXP(),
      xpToNextLevel: this.experienceSystem.getLevelSpanXP(),
      levelProgress: this.experienceSystem.getProgress(),
      totalXP: this.experienceSystem.getTotalXP(),
      completionPercent: this.completionTracker.getOverallPercentage(),
      unlockedAchievements: this.achievementSystem.getUnlockedCount(),
      totalAchievements: this.achievementSystem.getTotalCount(),
      playTimeFormatted: this.playTimeTracker.getFormattedPlayTime(),
    };
  }

  public save(): void {
    this.experienceSystem.save();
    this.achievementSystem.save();
    this.unlockSystem.save();
    this.statTracker.save();
    this.playTimeTracker.save();
    this.completionTracker.save();
  }

  public load(): void {
    this.experienceSystem.load();
    this.achievementSystem.load();
    this.unlockSystem.load();
    this.statTracker.load();
    this.playTimeTracker.load();
    this.completionTracker.load();
  }

  public dispose(): void {
    this.save();
    this.achievementListeners = [];
    this.levelUpListeners = [];
    this.unlockListeners = [];
    this.initialized = false;
  }
}
