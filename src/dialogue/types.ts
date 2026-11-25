import type { CharacterId, EndingId, StoryStateSnapshot } from '@/narrative/types';

/**
 * تایپ‌های اصلی سیستم دیالوگ، گره‌ها، شرایط، اثرات و شاخه‌ها
 */
export type NodeType = 'text' | 'choice' | 'event' | 'cutscene' | 'end';

export type Emotion = 'neutral' | 'happy' | 'sad' | 'angry' | 'surprised' | 'fearful';

export type NodeImportance = 'critical' | 'important' | 'optional';

export interface NodeMetadata {
  readonly episode: number;
  readonly act: number;
  readonly importance: NodeImportance;
  readonly tags: string[];
  readonly voiceCue: string;
  readonly animationCue: string;
  readonly cameraCue: string;
}

export type ConditionType =
  | 'HasFlag'
  | 'HasItem'
  | 'RelationshipLevel'
  | 'MoraleLevel'
  | 'CrowdSize'
  | 'EpisodeProgress'
  | 'ChoiceMade'
  | 'TimeOfDay'
  | 'CustomFunction'
  | 'AND'
  | 'OR'
  | 'NOT';

export type ComparisonOp = '>=' | '>' | '<=' | '<' | '==' | '!=';

export interface ConditionParams {
  readonly flag?: string;
  readonly expected?: boolean;
  readonly itemType?: string;
  readonly characterId?: CharacterId;
  readonly operator?: ComparisonOp;
  readonly value?: number | string;
  readonly nodeId?: string;
  readonly choiceId?: string;
  readonly minHour?: number;
  readonly maxHour?: number;
  readonly customFn?: (state: StoryStateSnapshot) => boolean;
  readonly children?: ConditionConfig[];
}

export interface ConditionConfig {
  readonly type: ConditionType;
  readonly params?: ConditionParams;
}

export type EffectType =
  | 'SetFlag'
  | 'SetVariable'
  | 'ChangeRelationship'
  | 'ChangeMorale'
  | 'GiveItem'
  | 'StartQuest'
  | 'CompleteQuest'
  | 'TriggerEvent'
  | 'ChangeCrowdBehavior'
  | 'UnlockDialogue'
  | 'ChangeEnding'
  | 'AddMemory';

export interface EffectParams {
  readonly flag?: string;
  readonly flagValue?: boolean;
  readonly variable?: string;
  readonly variableValue?: number | string;
  readonly characterId?: CharacterId;
  readonly delta?: number;
  readonly itemId?: string;
  readonly itemName?: string;
  readonly itemType?: string;
  readonly questId?: string;
  readonly questTitle?: string;
  readonly questDescription?: string;
  readonly eventName?: string;
  readonly behavior?: string;
  readonly dialogueId?: string;
  readonly endingId?: EndingId;
  readonly memoryDescription?: string;
  readonly memoryImportance?: 1 | 2 | 3 | 4 | 5;
  readonly memoryTags?: string[];
}

export interface EffectConfig {
  readonly type: EffectType;
  readonly params: EffectParams;
}

export interface ChoiceConfig {
  readonly id: string;
  readonly text: string;
  readonly nextNode: string;
  readonly conditions?: ConditionConfig[];
  readonly effects?: EffectConfig[];
  readonly priority?: number;
  readonly isDefault?: boolean;
  readonly isHidden?: boolean;
  readonly tooltip?: string;
  readonly timeLimit?: number;
  readonly patternTag?: 'peaceful' | 'heroic' | 'cautious' | 'bold' | 'social' | 'solitary';
}

export interface NodeConfig {
  readonly id: string;
  readonly type: NodeType;
  readonly speaker: CharacterId;
  readonly text: string;
  readonly emotion?: Emotion;
  readonly choices?: ChoiceConfig[];
  readonly nextNode?: string | null;
  readonly conditions?: ConditionConfig[];
  readonly effects?: EffectConfig[];
  readonly metadata?: Partial<NodeMetadata>;
}

export interface DialogueReward {
  readonly type: 'morale' | 'relationship' | 'item' | 'memory' | 'ending';
  readonly target: string;
  readonly amount: number;
}

export interface TreeConfig {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly nodes: NodeConfig[];
  readonly rootNodeId: string;
  readonly episode: number;
  readonly act: number;
  readonly characters: CharacterId[];
  readonly tags?: string[];
  readonly isMainStory?: boolean;
  readonly prerequisites?: string[];
  readonly rewards?: DialogueReward[];
}

export interface DialogueEntry {
  readonly treeId: string;
  readonly nodeId: string;
  readonly speaker: CharacterId;
  readonly text: string;
  readonly timestamp: number;
  readonly episode: number;
  readonly choiceMade: string | null;
}

/** رابط پل‌زننده برای اعمال اثرات دیالوگ روی جمعیت، صدا و دنیای بازی */
export interface DialogueWorldBridge {
  onMoraleChange?: (delta: number) => void;
  onCrowdEvent?: (eventName: string) => void;
  onCrowdBehavior?: (behavior: string) => void;
  onSoundCue?: (cueName: string) => void;
  getCrowdSize?: () => number;
  getMorale?: () => number;
}
