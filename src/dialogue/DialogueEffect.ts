import type { StoryState } from '@/narrative/StoryState';
import type { DialogueWorldBridge, EffectConfig, EffectParams, EffectType } from './types';

/**
 * کلاس اعمال اثرات گره‌ها و انتخاب‌های دیالوگ روی وضعیت داستان، روابط، روحیه، جمعیت و مأموریت‌ها
 */
export class DialogueEffect {
  public readonly type: EffectType;
  public readonly params: EffectParams;

  public constructor(type: EffectType, params: EffectParams) {
    this.type = type;
    this.params = params;
  }

  /** اعمال اثر روی StoryState و در صورت اتصال پل جهانی، ارسال رویداد به جمعیت و صدا */
  public apply(state: StoryState, bridge?: DialogueWorldBridge): void {
    switch (this.type) {
      case 'SetFlag': {
        if (this.params.flag) {
          state.setFlag(this.params.flag, this.params.flagValue ?? true);
        }
        break;
      }
      case 'SetVariable': {
        if (this.params.variable && this.params.variableValue !== undefined) {
          state.setVariable(this.params.variable, this.params.variableValue);
        }
        break;
      }
      case 'ChangeRelationship': {
        if (this.params.characterId && typeof this.params.delta === 'number') {
          const prev = state.getRelationship(this.params.characterId);
          state.setRelationship(this.params.characterId, prev + this.params.delta);
        }
        break;
      }
      case 'ChangeMorale': {
        if (typeof this.params.delta === 'number') {
          state.morale = Math.max(0, Math.min(100, state.morale + this.params.delta));
          bridge?.onMoraleChange?.(this.params.delta);
        }
        break;
      }
      case 'GiveItem': {
        if (this.params.itemId && this.params.itemName) {
          state.addItem({
            id: this.params.itemId,
            type: this.params.itemType ?? this.params.itemId,
            name: this.params.itemName,
            description: this.params.memoryDescription ?? this.params.itemName,
          });
        }
        break;
      }
      case 'StartQuest': {
        if (this.params.questId && this.params.questTitle) {
          state.addQuest({
            id: this.params.questId,
            title: this.params.questTitle,
            description: this.params.questDescription ?? '',
            completed: false,
            episode: state.currentEpisode,
          });
        }
        break;
      }
      case 'CompleteQuest': {
        if (this.params.questId) {
          state.completeQuest(this.params.questId);
        }
        break;
      }
      case 'TriggerEvent': {
        if (this.params.eventName) {
          bridge?.onCrowdEvent?.(this.params.eventName);
          bridge?.onSoundCue?.(this.params.eventName);
        }
        break;
      }
      case 'ChangeCrowdBehavior': {
        if (this.params.behavior) {
          bridge?.onCrowdBehavior?.(this.params.behavior);
        }
        break;
      }
      case 'UnlockDialogue': {
        if (this.params.dialogueId) {
          state.unlockDialogue(this.params.dialogueId);
        }
        break;
      }
      case 'ChangeEnding': {
        if (this.params.endingId && typeof this.params.delta === 'number') {
          state.addEndingPoints(this.params.endingId, this.params.delta);
        }
        break;
      }
      case 'AddMemory': {
        if (this.params.memoryDescription) {
          state.addMemory({
            id: `mem_eff_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
            timestamp: Date.now(),
            episode: state.currentEpisode,
            type: 'event',
            description: this.params.memoryDescription,
            characters: this.params.characterId ? [this.params.characterId] : ['SARA'],
            importance: this.params.memoryImportance ?? 3,
            tags: this.params.memoryTags ?? ['رویداد'],
            isForgotten: false,
          });
        }
        break;
      }
    }
  }

  public static parse(config: EffectConfig): DialogueEffect {
    return new DialogueEffect(config.type, config.params);
  }

  /** اعمال دسته‌ای چندین اثر به صورت متوالی و یکپارچه */
  public static batch(effects: DialogueEffect[], state?: StoryState, bridge?: DialogueWorldBridge): void {
    if (!state) return;
    for (let i = 0; i < effects.length; i++) {
      effects[i].apply(state, bridge);
    }
  }
}
