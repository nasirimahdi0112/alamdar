import type { MissionWorldBridge, RarityLevel, RewardConfig, RewardType } from '@/mission/types';
import type { StoryState } from '@/narrative/StoryState';
import type { CharacterId } from '@/narrative/types';

const REWARD_ICONS: Readonly<Record<RewardType, string>> = {
  xp: '⭐',
  item: '🎒',
  unlock: '🔓',
  relationship: '🤝',
  morale: '🔥',
  cosmetic: '✨',
};

const RARITY_COLORS: Readonly<Record<RarityLevel, string>> = {
  common: '#ECEFF1',
  rare: '#4FC3F7',
  epic: '#CE93D8',
  legendary: '#FFD700',
};

const RARITY_LABELS: Readonly<Record<RarityLevel, string>> = {
  common: 'معمولی',
  rare: 'کمیاب',
  epic: 'حماسی',
  legendary: 'افسانه‌ای',
};

/**
 * نماینده یک جایزه مأموریت با قابلیت اعمال مستقیم بر وضعیت داستان و جهان بازی
 */
export class MissionReward {
  public readonly id: string;
  public readonly type: RewardType;
  public readonly amount: number;
  public readonly itemId: string | null;
  public readonly targetCharacter: CharacterId | undefined;
  public readonly description: string;
  public readonly rarity: RarityLevel;
  public readonly isBonus: boolean;

  public constructor(config: RewardConfig) {
    this.id = config.id;
    this.type = config.type;
    this.amount = config.amount;
    this.itemId = config.itemId ?? null;
    this.targetCharacter = config.targetCharacter;
    this.description = config.description;
    this.rarity = config.rarity;
    this.isBonus = config.isBonus ?? false;
  }

  /** اعمال جایزه بر وضعیت داستان و پل دنیای بازی */
  public apply(state: StoryState, bridge?: MissionWorldBridge): void {
    switch (this.type) {
      case 'morale': {
        state.morale = Math.max(0, Math.min(100, state.morale + this.amount));
        bridge?.onRewardMorale?.(this.amount);
        break;
      }

      case 'relationship': {
        if (this.targetCharacter) {
          const prev = state.getRelationship(this.targetCharacter);
          state.setRelationship(this.targetCharacter, prev + this.amount);
          bridge?.onRewardRelationship?.(this.targetCharacter, this.amount);
        } else {
          // اگر شخصیت خاص تعیین نشده باشد، رابطه با همه شخصیت‌ها افزایش می‌یابد
          const all: readonly CharacterId[] = ['SARA', 'HAJREZA', 'MEHDI', 'FATEMEH', 'YOUSEF', 'DRNOURI'];
          for (const charId of all) {
            state.setRelationship(charId, state.getRelationship(charId) + this.amount);
            bridge?.onRewardRelationship?.(charId, this.amount);
          }
        }
        break;
      }

      case 'item':
      case 'cosmetic': {
        const id = this.itemId ?? this.id;
        state.addItem({
          id,
          name: this.description,
          type: this.type === 'cosmetic' ? 'cosmetic' : 'mission_item',
          description: this.description,
        });
        bridge?.onRewardItem?.(id, this.description);
        break;
      }

      case 'unlock': {
        const unlockId = this.itemId ?? this.id;
        state.setFlag(`unlocked_${unlockId}`, true);
        bridge?.onRewardUnlock?.(unlockId, this.description);
        break;
      }

      case 'xp':
        // XP توسط ProgressionManager با ضریب نوع مأموریت اعمال می‌شود
        break;
    }
  }

  public getDescription(): string {
    return this.description;
  }

  public getIcon(): string {
    return REWARD_ICONS[this.type];
  }

  public getRarityColor(): string {
    return RARITY_COLORS[this.rarity];
  }

  public getRarityLabel(): string {
    return RARITY_LABELS[this.rarity];
  }

  public toConfig(): RewardConfig {
    return {
      id: this.id,
      type: this.type,
      amount: this.amount,
      itemId: this.itemId,
      targetCharacter: this.targetCharacter,
      description: this.description,
      rarity: this.rarity,
      isBonus: this.isBonus,
    };
  }

  public dispose(): void {
    // منبع خارجی برای آزادسازی وجود ندارد
  }
}
