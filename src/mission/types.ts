import type { Vec3 } from '@/math/Vec3';
import type { StoryState } from '@/narrative/StoryState';
import type { CharacterId } from '@/narrative/types';
import type { WeatherType } from '@/weather/types';

/** انواع مأموریت‌های بازی */
export type MissionType = 'MAIN' | 'SIDE' | 'DYNAMIC' | 'HIDDEN' | 'CHALLENGE' | 'COLLECTION';

/** ۱۲ نوع هدف مأموریت */
export type ObjectiveType =
  | 'REACH_LOCATION'
  | 'CARRY_FLAG'
  | 'GATHER_CROWD'
  | 'TALK_TO'
  | 'SURVIVE'
  | 'PROTECT'
  | 'COLLECT'
  | 'CHANT'
  | 'EXPLORE'
  | 'ESCORT'
  | 'DEFEND'
  | 'DELIVER';

/** وضعیت‌های شش‌گانه چرخه حیات مأموریت */
export type MissionStateType = 'LOCKED' | 'AVAILABLE' | 'ACTIVE' | 'COMPLETED' | 'FAILED' | 'ABANDONED';

/** انواع جوایز */
export type RewardType = 'xp' | 'item' | 'unlock' | 'relationship' | 'morale' | 'cosmetic';

/** سطوح کمیابی جوایز */
export type RarityLevel = 'common' | 'rare' | 'epic' | 'legendary';

/** سطح سختی چالش‌ها */
export type ChallengeDifficulty = 'easy' | 'medium' | 'hard' | 'epic';

/** انواع رویدادهای سیستم مأموریت */
export type MissionEventType =
  | 'MISSION_STARTED'
  | 'MISSION_COMPLETED'
  | 'MISSION_FAILED'
  | 'OBJECTIVE_COMPLETED'
  | 'OBJECTIVE_UPDATED'
  | 'NEW_MISSION_AVAILABLE'
  | 'MISSION_CHAIN_COMPLETED'
  | 'MISSION_UNLOCKED'
  | 'TIME_WARNING'
  | 'BONUS_OBJECTIVE';

/** انواع شرط‌های مأموریت */
export type ConditionType =
  | 'HasCompletedMission'
  | 'HasReachedLevel'
  | 'HasRelationship'
  | 'HasMorale'
  | 'HasCrowdSize'
  | 'HasWeather'
  | 'HasTime'
  | 'HasItem'
  | 'HasFlag'
  | 'CustomFunction'
  | 'AND'
  | 'OR'
  | 'NOT';

/** زمینه اجرای شرط‌های مأموریت همراه با وضعیت جهان، سطح و آب‌وهوا */
export interface MissionEvalContext {
  readonly storyState: StoryState;
  readonly completedMissions: ReadonlySet<string>;
  readonly playerLevel: number;
  readonly weatherType: WeatherType;
  readonly crowdSize: number;
  readonly morale: number;
  readonly timeOfDay: number;
}

/** پارامترهای شرط مأموریت */
export interface ConditionParams {
  missionId?: string;
  level?: number;
  characterId?: CharacterId;
  minValue?: number;
  maxValue?: number;
  weather?: WeatherType | readonly WeatherType[];
  minHour?: number;
  maxHour?: number;
  itemId?: string;
  flagName?: string;
  flagValue?: boolean;
  fn?: (ctx: MissionEvalContext) => boolean;
}

/** تنظیمات ساخت هدف مأموریت */
export interface ObjectiveConfig {
  readonly id: string;
  readonly type: ObjectiveType;
  readonly description: string;
  readonly targetValue: number;
  readonly unitLabel?: string;
  readonly isOptional?: boolean;
  readonly isHidden?: boolean;
  readonly location?: readonly [number, number, number] | null;
  readonly targetEntity?: string | null;
  readonly radius?: number;
  readonly order?: number;
}

/** تنظیمات جایزه مأموریت */
export interface RewardConfig {
  readonly id: string;
  readonly type: RewardType;
  readonly amount: number;
  readonly itemId?: string | null;
  readonly targetCharacter?: CharacterId;
  readonly description: string;
  readonly rarity: RarityLevel;
  readonly isBonus?: boolean;
}

/** تنظیمات ساخت مأموریت */
export interface MissionConfig {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly type: MissionType;
  readonly episode: number;
  readonly act: number;
  readonly objectives: readonly ObjectiveConfig[];
  readonly rewards: readonly RewardConfig[];
  readonly prerequisites?: readonly string[];
  readonly unlocks?: readonly string[];
  readonly timeLimit?: number | null;
  readonly canFail?: boolean;
  readonly isRepeatable?: boolean;
  readonly isHidden?: boolean;
  readonly tags?: readonly string[];
  readonly giver?: CharacterId | null;
  readonly location?: readonly [number, number, number] | null;
  readonly difficulty?: ChallengeDifficulty;
  readonly category?: 'daily' | 'weekly' | 'epic' | 'collection' | 'character' | 'neighborhood' | 'crowd' | 'exploration';
}

/** تنظیمات مأموریت فرعی */
export interface SideMissionConfig extends MissionConfig {
  readonly giver: CharacterId | null;
  readonly dialogueTree: string;
  readonly canAbandon?: boolean;
  readonly repeatCooldown?: number;
  readonly giverDialogue?: string;
}

/** تنظیمات زنجیره مأموریت */
export interface ChainConfig {
  readonly id: string;
  readonly name: string;
  readonly missions: readonly string[];
  readonly rewards: readonly RewardConfig[];
}

/** قالب تولید مأموریت پویا */
export interface DynamicMissionTemplate {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly triggerType: 'rain' | 'storm' | 'explosion' | 'high_morale' | 'random' | 'tired_crowd';
  readonly timeLimit: number;
  readonly objectives: readonly ObjectiveConfig[];
  readonly rewards: readonly RewardConfig[];
  readonly tags: readonly string[];
  readonly cooldown: number;
}

/** ورودی تاریخچه تکمیل مأموریت */
export interface MissionHistoryEntry {
  readonly missionId: string;
  readonly title: string;
  readonly type: MissionType;
  readonly status: 'COMPLETED' | 'FAILED' | 'ABANDONED';
  readonly timestamp: number;
  readonly xpEarned: number;
  readonly note?: string;
}

/** داده‌های همراه رویداد مأموریت */
export interface MissionEventData {
  readonly missionId?: string;
  readonly missionTitle?: string;
  readonly missionType?: MissionType;
  readonly objectiveId?: string;
  readonly objectiveDescription?: string;
  readonly progress?: number;
  readonly targetValue?: number;
  readonly reason?: string;
  readonly chainId?: string;
  readonly remainingSeconds?: number;
  readonly rewards?: readonly RewardConfig[];
}

/** وضعیت زنده جهان برای ارزیابی و پیشبرد خودکار اهداف مأموریت در هر فریم (< 1ms) */
export interface MissionWorldFrame {
  readonly dt: number;
  readonly playerPosition: Vec3;
  readonly playerMovingDistance: number;
  readonly isCarryingFlag: boolean;
  readonly flagPosition: Vec3;
  readonly flagCarriedTime: number;
  readonly crowdCount: number;
  readonly crowdNearPlayer: number;
  readonly morale: number;
  readonly isChanting: boolean;
  readonly chanterCount: number;
  readonly weatherType: WeatherType;
  readonly rainIntensity: number;
  readonly isStorming: boolean;
  readonly timeOfDay: number;
  readonly currentEpisode: number;
}

/** پل اتصال سیستم مأموریت به جهان، جمعیت، روایت و دیالوگ */
export interface MissionWorldBridge {
  readonly onRewardMorale?: (delta: number) => void;
  readonly onRewardRelationship?: (characterId: CharacterId, delta: number) => void;
  readonly onRewardUnlock?: (unlockId: string, description: string) => void;
  readonly onRewardItem?: (itemId: string, description: string) => void;
  readonly onMissionCompletedNarrative?: (missionId: string, episode: number) => void | Promise<void>;
  readonly onMissionStartedCutscene?: (missionId: string) => void;
  readonly onMissionCompletedCutscene?: (missionId: string, episode: number) => void;
}

/** ساختار تایپ‌شده فایل پیکربندی مأموریت */
export interface MissionConfigSchema {
  readonly TYPES: Readonly<
    Record<
      MissionType,
      {
        readonly name: string;
        readonly color: string;
        readonly icon: string;
        readonly priority: number;
        readonly canFail: boolean;
        readonly timeLimited?: boolean;
        readonly secret?: boolean;
        readonly repeatable?: boolean;
      }
    >
  >;
  readonly OBJECTIVES: Readonly<Record<ObjectiveType, { readonly name: string; readonly icon: string }>>;
  readonly PROGRESSION: {
    readonly XP_PER_LEVEL: number;
    readonly MAX_LEVEL: number;
    readonly XP_MULTIPLIERS: Readonly<Record<MissionType, number>>;
  };
  readonly COLLECTION: {
    readonly TOTAL_FLAGS: number;
    readonly TOTAL_STORIES: number;
    readonly TOTAL_LOCATIONS: number;
    readonly TOTAL_NPCS: number;
    readonly TOTAL_PHOTOS: number;
  };
  readonly CHALLENGE: {
    readonly DAILY_LIMIT: number;
    readonly WEEKLY_LIMIT: number;
    readonly DIFFICULTY_LEVELS: readonly ChallengeDifficulty[];
  };
  readonly REWARDS: {
    readonly TYPES: readonly RewardType[];
    readonly RARITY_LEVELS: readonly RarityLevel[];
  };
}
