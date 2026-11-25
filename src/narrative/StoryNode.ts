import type { StoryNodeConfig, StoryNodeType, StoryStateSnapshot } from './types';

/**
 * گره منفرد در گراف کلی داستان (اپیزود، پرده، صحنه، نقطه انتخاب یا پایان‌بندی)
 */
export class StoryNode {
  public readonly id: string;
  public readonly type: StoryNodeType;
  public readonly title: string;
  public readonly description: string;
  public readonly episode: number;
  public readonly act: number;
  public readonly prerequisites: string[];
  public readonly unlocks: string[];
  public readonly isMainStory: boolean;

  public constructor(config: StoryNodeConfig) {
    this.id = config.id;
    this.type = config.type;
    this.title = config.title;
    this.description = config.description;
    this.episode = config.episode;
    this.act = config.act;
    this.prerequisites = config.prerequisites ? [...config.prerequisites] : [];
    this.unlocks = config.unlocks ? [...config.unlocks] : [];
    this.isMainStory = config.isMainStory ?? true;
  }

  /** بررسی برآورده شدن تمام پیش‌نیازهای این گره در وضعیت فعلی داستان */
  public arePrerequisitesMet(state: StoryStateSnapshot): boolean {
    for (let i = 0; i < this.prerequisites.length; i++) {
      const pre = this.prerequisites[i];
      if (pre.startsWith('ep:')) {
        const epNum = Number(pre.slice(3));
        if (!state.isEpisodeCompleted(epNum)) return false;
      } else if (!state.getFlag(pre)) {
        return false;
      }
    }
    return true;
  }
}
