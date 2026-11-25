import type { StoryState } from '@/narrative/StoryState';
import type { CharacterId, StoryStateSnapshot } from '@/narrative/types';
import { DialogueChoice } from './DialogueChoice';
import { DialogueCondition } from './DialogueCondition';
import { DialogueEffect } from './DialogueEffect';
import type { DialogueWorldBridge, Emotion, NodeConfig, NodeMetadata, NodeType } from './types';

/**
 * کلاس گره منفرد درخت دیالوگ با پشتیبانی از ۵ نوع گره (text، choice، event، cutscene، end)
 */
export class DialogueNode {
  public readonly id: string;
  public readonly type: NodeType;
  public readonly speaker: CharacterId;
  public readonly text: string;
  public readonly emotion: Emotion;
  public readonly choices: DialogueChoice[];
  public readonly nextNode: string | null;
  public readonly conditions: DialogueCondition[];
  public readonly effects: DialogueEffect[];
  public readonly metadata: NodeMetadata;

  public constructor(config: NodeConfig) {
    this.id = config.id;
    this.type = config.type;
    this.speaker = config.speaker;
    this.text = config.text;
    this.emotion = config.emotion ?? 'neutral';
    this.choices = (config.choices ?? []).map((c) => new DialogueChoice(c));
    this.nextNode = config.nextNode ?? null;
    this.conditions = (config.conditions ?? []).map((c) => DialogueCondition.parse(c));
    this.effects = (config.effects ?? []).map((e) => DialogueEffect.parse(e));
    this.metadata = {
      episode: config.metadata?.episode ?? 1,
      act: config.metadata?.act ?? 1,
      importance: config.metadata?.importance ?? 'important',
      tags: config.metadata?.tags ? [...config.metadata.tags] : [],
      voiceCue: config.metadata?.voiceCue ?? '',
      animationCue: config.metadata?.animationCue ?? '',
      cameraCue: config.metadata?.cameraCue ?? '',
    };
  }

  /** بررسی تحقق تمام شرایط دسترسی به این گره */
  public canAccess(state: StoryStateSnapshot): boolean {
    return this.conditions.every((cond) => cond.evaluate(state));
  }

  /** فیلتر و مرتب‌سازی انتخاب‌های قابل مشاهده (حداکثر ۴ انتخاب بر اساس اولویت) */
  public getVisibleChoices(state: StoryStateSnapshot): DialogueChoice[] {
    return this.choices
      .filter((choice) => choice.isVisible(state))
      .sort((a, b) => b.priority - a.priority)
      .slice(0, 4);
  }

  /** اعمال اثرات این گره روی وضعیت داستان و جهان بازی */
  public execute(state: StoryState, bridge?: DialogueWorldBridge): void {
    DialogueEffect.batch(this.effects, state, bridge);
  }

  /** تشخیص گره پایانی درخت دیالوگ */
  public isTerminal(): boolean {
    return this.type === 'end' || (this.nextNode === null && this.choices.length === 0);
  }
}
