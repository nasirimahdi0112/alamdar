import type { ConditionConfig, EffectConfig, TreeConfig } from '@/dialogue/types';

/**
 * تایپ‌های کامل سیستم روایت اپیزودیک، حافظه، روابط، پیامدها و پایان‌بندی‌ها
 */
export type CharacterId =
  | 'SARA'
  | 'HAJREZA'
  | 'MEHDI'
  | 'FATEMEH'
  | 'YOUSEF'
  | 'DRNOURI'
  | 'PLAYER'
  | 'NARRATOR';

export type MainCharacterId = 'SARA' | 'HAJREZA' | 'MEHDI' | 'FATEMEH' | 'YOUSEF' | 'DRNOURI';

export type MemoryType = 'event' | 'dialogue' | 'choice' | 'emotion';

export type MemoryImportance = 1 | 2 | 3 | 4 | 5;

export interface MemoryData {
  readonly id: string;
  readonly timestamp: number;
  readonly episode: number;
  readonly type: MemoryType;
  readonly description: string;
  readonly characters: CharacterId[];
  readonly importance: MemoryImportance;
  readonly tags: string[];
  isForgotten: boolean;
}

export type RelationshipStage = 'غریبه' | 'آشنا' | 'دوست' | 'همراه' | 'یار';

export interface RelationshipEvent {
  readonly timestamp: number;
  readonly episode: number;
  readonly delta: number;
  readonly reason: string;
}

export interface RelationshipData {
  readonly characterId: CharacterId;
  level: number; // 0 تا 100
  stage: RelationshipStage;
  readonly history: RelationshipEvent[];
  trust: number; // 0 تا 100
  respect: number; // 0 تا 100
  affection: number; // 0 تا 100
}

export interface StoryItem {
  readonly id: string;
  readonly type: string;
  readonly name: string;
  readonly description: string;
}

export interface StoryQuest {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  completed: boolean;
  readonly episode: number;
}

export type EndingId = 'ending_a' | 'ending_b' | 'ending_c' | 'ending_secret';

export interface EndingDetails {
  readonly id: EndingId;
  readonly title: string;
  readonly subtitle: string;
  readonly description: string;
  readonly minScore: number;
  readonly isHidden: boolean;
  readonly epilogueLines: readonly string[];
}

export type StoryNodeType = 'episode' | 'act' | 'scene' | 'choice' | 'ending';

export interface StoryNodeConfig {
  readonly id: string;
  readonly type: StoryNodeType;
  readonly title: string;
  readonly description: string;
  readonly episode: number;
  readonly act: number;
  readonly prerequisites?: string[];
  readonly unlocks?: string[];
  readonly isMainStory?: boolean;
}

export interface EpisodeData {
  readonly number: number;
  readonly act: number;
  readonly actTitle: string;
  readonly title: string;
  readonly summary: string;
  readonly estimatedMinutes: number;
  readonly openingTreeId: string;
  readonly teaserNext: string;
  readonly trees: readonly TreeConfig[];
  readonly unlockedRegions: readonly string[];
}

export interface ActData {
  readonly number: number;
  readonly title: string;
  readonly subtitle: string;
  readonly episodes: readonly number[];
}

export interface ChoiceRecord {
  readonly nodeId: string;
  readonly choiceId: string;
  readonly timestamp: number;
  readonly episode: number;
  readonly context: string;
  readonly consequences: string[];
  readonly patternTag?: 'peaceful' | 'heroic' | 'cautious' | 'bold' | 'social' | 'solitary';
}

export interface ChoicePattern {
  readonly id: 'peaceful' | 'heroic' | 'cautious' | 'bold' | 'social' | 'solitary';
  readonly label: string;
  readonly description: string;
  readonly choices: string[];
  detected: boolean;
}

export interface PlayerProfile {
  readonly dominantTrait: string;
  readonly detectedPatterns: readonly string[];
  readonly totalChoices: number;
  readonly scores: Readonly<Record<ChoicePattern['id'], number>>;
}

export interface ConsequenceConfig {
  readonly id: string;
  readonly sourceChoice: string;
  readonly description: string;
  readonly triggerCondition: ConditionConfig;
  readonly effects: EffectConfig[];
  readonly episode: number;
}

/** نمای خواندنی وضعیت داستان برای ارزیابی شرایط بدون وابستگی چرخه‌ای */
export interface StoryStateSnapshot {
  readonly currentEpisode: number;
  readonly currentAct: number;
  readonly timeOfDay: number;
  readonly crowdSize: number;
  readonly morale: number;
  getFlag(name: string): boolean;
  getVariable(name: string): number | string | undefined;
  getRelationship(characterId: CharacterId): number;
  hasItem(itemType: string): boolean;
  getChoice(nodeId: string): string | undefined;
  isEpisodeCompleted(episode: number): boolean;
}
