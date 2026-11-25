import type { CharacterId } from '@/narrative/types';
import type { Emotion, NodeConfig } from './types';

export interface SequenceLine {
  readonly speaker: CharacterId;
  readonly text: string;
  readonly emotion?: Emotion;
  readonly voiceCue?: string;
  readonly animationCue?: string;
  readonly cameraCue?: string;
}

/**
 * سازنده زنجیره خطی دیالوگ‌ها برای تولید سریع و بدون خطای گره‌های متوالی در اپیزودها و کات‌سین‌ها
 */
export class DialogueSequence {
  private readonly prefix: string;
  private readonly episode: number;
  private readonly act: number;
  private readonly lines: SequenceLine[] = [];

  public constructor(prefix: string, episode = 1, act = 1) {
    this.prefix = prefix;
    this.episode = episode;
    this.act = act;
  }

  public addLine(line: SequenceLine): this {
    this.lines.push(line);
    return this;
  }

  /** تبدیل زنجیره خطوط به آرایه گره‌های متصل به هم با اتصال گره آخر به nextAfterSequence */
  public build(nextAfterSequence: string | null = null): NodeConfig[] {
    return this.lines.map((line, index) => {
      const id = `${this.prefix}_${index + 1}`;
      const nextNode = index < this.lines.length - 1 ? `${this.prefix}_${index + 2}` : nextAfterSequence;
      return {
        id,
        type: nextNode === null ? 'end' : 'text',
        speaker: line.speaker,
        text: line.text,
        emotion: line.emotion ?? 'neutral',
        nextNode,
        metadata: {
          episode: this.episode,
          act: this.act,
          importance: 'important',
          tags: [this.prefix],
          voiceCue: line.voiceCue ?? '',
          animationCue: line.animationCue ?? '',
          cameraCue: line.cameraCue ?? '',
        },
      };
    });
  }
}
