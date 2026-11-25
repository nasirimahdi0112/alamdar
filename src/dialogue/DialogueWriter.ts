import type { CharacterId } from '@/narrative/types';
import type { ChoiceConfig, ConditionConfig, EffectConfig, Emotion, NodeConfig, TreeConfig } from './types';

/**
 * ابزار Fluent برای نگارش تمیز، ایمن و بدون تکرار درخت‌های دیالوگ فارسی و شاخه‌بندی‌های روایی
 */
export class DialogueWriter {
  private readonly id: string;
  private readonly name: string;
  private readonly description: string;
  private readonly episode: number;
  private readonly act: number;
  private readonly characters: Set<CharacterId> = new Set();
  private readonly nodes: NodeConfig[] = [];
  private readonly tags: string[] = [];
  private rootNodeId = '';
  private isMainStory = true;

  public constructor(id: string, name: string, description: string, episode = 1, act = 1) {
    this.id = id;
    this.name = name;
    this.description = description;
    this.episode = episode;
    this.act = act;
  }

  public setMainStory(flag: boolean): this {
    this.isMainStory = flag;
    return this;
  }

  public addTags(...tags: string[]): this {
    this.tags.push(...tags);
    return this;
  }

  public text(
    id: string,
    speaker: CharacterId,
    text: string,
    nextNode: string | null,
    opts?: {
      emotion?: Emotion;
      effects?: EffectConfig[];
      conditions?: ConditionConfig[];
      voiceCue?: string;
      animationCue?: string;
      cameraCue?: string;
    }
  ): this {
    if (!this.rootNodeId) this.rootNodeId = id;
    this.characters.add(speaker);
    this.nodes.push({
      id,
      type: nextNode === null ? 'end' : 'text',
      speaker,
      text,
      emotion: opts?.emotion ?? 'neutral',
      nextNode,
      effects: opts?.effects,
      conditions: opts?.conditions,
      metadata: {
        episode: this.episode,
        act: this.act,
        importance: this.isMainStory ? 'important' : 'optional',
        tags: [...this.tags],
        voiceCue: opts?.voiceCue ?? '',
        animationCue: opts?.animationCue ?? '',
        cameraCue: opts?.cameraCue ?? '',
      },
    });
    return this;
  }

  public choice(
    id: string,
    speaker: CharacterId,
    text: string,
    choices: ChoiceConfig[],
    opts?: { emotion?: Emotion; effects?: EffectConfig[] }
  ): this {
    if (!this.rootNodeId) this.rootNodeId = id;
    this.characters.add(speaker);
    this.nodes.push({
      id,
      type: 'choice',
      speaker,
      text,
      emotion: opts?.emotion ?? 'neutral',
      choices,
      nextNode: null,
      effects: opts?.effects,
      metadata: {
        episode: this.episode,
        act: this.act,
        importance: 'critical',
        tags: [...this.tags, 'انتخاب'],
        voiceCue: '',
        animationCue: '',
        cameraCue: '',
      },
    });
    return this;
  }

  public event(
    id: string,
    description: string,
    nextNode: string | null,
    effects: EffectConfig[],
    voiceCue = ''
  ): this {
    if (!this.rootNodeId) this.rootNodeId = id;
    this.characters.add('NARRATOR');
    this.nodes.push({
      id,
      type: 'event',
      speaker: 'NARRATOR',
      text: description,
      emotion: 'surprised',
      nextNode,
      effects,
      metadata: {
        episode: this.episode,
        act: this.act,
        importance: 'critical',
        tags: [...this.tags, 'رویداد'],
        voiceCue,
        animationCue: '',
        cameraCue: 'shake',
      },
    });
    return this;
  }

  public cutscene(id: string, text: string, nextNode: string | null, cameraCue = 'pan'): this {
    if (!this.rootNodeId) this.rootNodeId = id;
    this.characters.add('NARRATOR');
    this.nodes.push({
      id,
      type: 'cutscene',
      speaker: 'NARRATOR',
      text,
      emotion: 'neutral',
      nextNode,
      metadata: {
        episode: this.episode,
        act: this.act,
        importance: 'critical',
        tags: [...this.tags, 'کات‌سین'],
        voiceCue: '',
        animationCue: '',
        cameraCue,
      },
    });
    return this;
  }

  public end(id: string, speaker: CharacterId, text: string, effects?: EffectConfig[], emotion: Emotion = 'neutral'): this {
    if (!this.rootNodeId) this.rootNodeId = id;
    this.characters.add(speaker);
    this.nodes.push({
      id,
      type: 'end',
      speaker,
      text,
      emotion,
      nextNode: null,
      effects,
      metadata: {
        episode: this.episode,
        act: this.act,
        importance: 'important',
        tags: [...this.tags],
        voiceCue: '',
        animationCue: '',
        cameraCue: '',
      },
    });
    return this;
  }

  public build(): TreeConfig {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      nodes: this.nodes,
      rootNodeId: this.rootNodeId,
      episode: this.episode,
      act: this.act,
      characters: Array.from(this.characters),
      tags: [...this.tags],
      isMainStory: this.isMainStory,
    };
  }
}
