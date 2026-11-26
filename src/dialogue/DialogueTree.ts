import type { CharacterId, StoryStateSnapshot } from '@/narrative/types';
import { DialogueBranch } from './DialogueBranch';
import { DialogueNode } from './DialogueNode';
import type { DialogueSequence } from './DialogueSequence';
import type { DialogueReward, NodeType, TreeConfig } from './types';

/**
 * کلاس درخت دیالوگ شامل نقشه گره‌ها، ریشه، پیش‌نیازها، پاداش‌ها، اعتبارسنجی گراف و برآورد زمان
 */
export class DialogueTree {
  public readonly id: string;
  public readonly name: string;
  public readonly description: string;
  public readonly nodes: Map<string, DialogueNode> = new Map();
  public readonly rootNodeId: string;
  public readonly episode: number;
  public readonly act: number;
  public readonly characters: CharacterId[];
  public readonly tags: string[];
  public readonly isMainStory: boolean;
  public readonly prerequisites: string[];
  public readonly rewards: DialogueReward[];

  public constructor(config: TreeConfig) {
    this.id = config.id;
    this.name = config.name;
    this.description = config.description;
    this.rootNodeId = config.rootNodeId;
    this.episode = config.episode;
    this.act = config.act;
    this.characters = [...config.characters];
    this.tags = config.tags ? [...config.tags] : [];
    this.isMainStory = config.isMainStory ?? true;
    this.prerequisites = config.prerequisites ? [...config.prerequisites] : [];
    this.rewards = config.rewards ? [...config.rewards] : [];

    for (const nodeCfg of config.nodes) {
      this.nodes.set(nodeCfg.id, new DialogueNode(nodeCfg));
    }
  }

  public getNode(id: string): DialogueNode | null {
    return this.nodes.get(id) ?? null;
  }

  public getRootNode(): DialogueNode {
    const root = this.nodes.get(this.rootNodeId);
    if (!root) {
      throw new Error(`گره ریشه "${this.rootNodeId}" در درخت دیالوگ "${this.id}" یافت نشد.`);
    }
    return root;
  }

  public getNodesByType(type: NodeType): DialogueNode[] {
    const out: DialogueNode[] = [];
    for (const node of this.nodes.values()) {
      if (node.type === type) out.push(node);
    }
    return out;
  }

  public getChoicesCount(): number {
    let total = 0;
    for (const node of this.nodes.values()) {
      total += node.choices.length;
    }
    return total;
  }

  public getBranchesCount(): number {
    let branches = 1;
    for (const node of this.nodes.values()) {
      if (node.choices.length > 1) {
        branches += node.choices.length - 1;
      }
    }
    return branches;
  }

  /** بررسی صحت درخت: وجود ریشه، معتبر بودن تمام لینک‌های خروجی و دسترس‌پذیری گره‌ها */
  public validate(): boolean {
    if (!this.nodes.has(this.rootNodeId)) return false;

    const visited = new Set<string>();
    const stack: string[] = [this.rootNodeId];

    while (stack.length > 0) {
      const id = stack.pop()!;
      if (visited.has(id)) continue;
      const node = this.nodes.get(id);
      if (!node) return false;
      visited.add(id);

      if (node.nextNode) {
        if (!this.nodes.has(node.nextNode)) return false;
        stack.push(node.nextNode);
      }
      for (const ch of node.choices) {
        if (!this.nodes.has(ch.nextNode)) return false;
        stack.push(ch.nextNode);
      }
      if (node.type !== 'end' && !node.nextNode && node.choices.length === 0) {
        return false;
      }
    }

    return visited.size === this.nodes.size;
  }

  /** تخمین مدت زمان خواندن درخت دیالوگ بر حسب ثانیه */
  public getEstimatedDuration(): number {
    let totalChars = 0;
    let choicePauses = 0;
    for (const node of this.nodes.values()) {
      totalChars += node.text.length;
      if (node.choices.length > 0) choicePauses += 4;
    }
    return Math.max(5, Math.round(totalChars / 16 + choicePauses));
  }

  /** ساخت سریع درخت دیالوگ از یک زنجیره خطی DialogueSequence */
  public static fromSequence(
    id: string,
    name: string,
    description: string,
    sequence: DialogueSequence,
    characters: CharacterId[],
    episode = 1,
    act = 1
  ): DialogueTree {
    const nodes = sequence.build(null);
    return new DialogueTree({
      id,
      name,
      description,
      rootNodeId: nodes[0]?.id ?? `${id}_1`,
      episode,
      act,
      characters,
      nodes,
    });
  }

  /** انتخاب شاخه ورودی معتبر بر اساس وضعیت فعلی داستان */
  public static resolveBranch(branches: readonly DialogueBranch[], state: StoryStateSnapshot): DialogueBranch | null {
    return DialogueBranch.resolveBranch(branches, state);
  }
}
