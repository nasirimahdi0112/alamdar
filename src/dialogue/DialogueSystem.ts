import type { StoryState } from '@/narrative/StoryState';
import type { DialogueChoice } from './DialogueChoice';
import type { DialogueCondition } from './DialogueCondition';
import { DialogueEffect } from './DialogueEffect';
import { DialogueHistory } from './DialogueHistory';
import type { DialogueNode } from './DialogueNode';
import type { DialogueTree } from './DialogueTree';
import type { DialogueWorldBridge } from './types';

/**
 * موتور اجرای درخت‌های دیالوگ: کش درخت‌ها، پیمایش گره‌ها، ارزیابی شرایط، اعمال اثرات و تاریخچه
 */
export class DialogueSystem {
  public readonly trees: Map<string, DialogueTree> = new Map();
  public activeTree: DialogueTree | null = null;
  public currentNode: DialogueNode | null = null;
  public readonly history: DialogueHistory;

  private readonly storyState: StoryState;
  private bridge?: DialogueWorldBridge;
  private visitedInActiveTree = 0;

  public constructor(storyState: StoryState) {
    this.storyState = storyState;
    this.history = new DialogueHistory();
  }

  public setWorldBridge(bridge: DialogueWorldBridge): void {
    this.bridge = bridge;
  }

  public registerTree(id: string, tree: DialogueTree): void {
    this.trees.set(id, tree);
  }

  public hasTree(id: string): boolean {
    return this.trees.has(id);
  }

  public startTree(treeId: string): DialogueNode | null {
    const tree = this.trees.get(treeId);
    if (!tree) return null;
    this.activeTree = tree;
    this.visitedInActiveTree = 0;
    const root = tree.getRootNode();
    this.enterNode(root);
    return this.currentNode;
  }

  public getCurrentNode(): DialogueNode | null {
    return this.currentNode;
  }

  /** پیشرفت به گره بعدی (اگر گره فعلی انتخاب دارد، منتظر انتخاب بازیکن می‌ماند) */
  public advance(): DialogueNode | null {
    if (!this.activeTree || !this.currentNode) return null;

    if (this.currentNode.type === 'choice' && this.getAvailableChoices().length > 0) {
      return this.currentNode;
    }

    const nextId = this.currentNode.nextNode;
    if (!nextId || this.currentNode.type === 'end') {
      this.history.markTreeCompleted(this.activeTree.id);
      this.activeTree = null;
      this.currentNode = null;
      return null;
    }

    const nextNode = this.getNodeById(nextId);
    if (!nextNode) {
      this.history.markTreeCompleted(this.activeTree.id);
      this.activeTree = null;
      this.currentNode = null;
      return null;
    }

    this.enterNode(nextNode);
    return this.currentNode;
  }

  /** انتخاب گزینه توسط بازیکن، اعمال اثرات و حرکت به گره مقصد */
  public selectChoice(index: number): { choice: DialogueChoice; nextNode: DialogueNode | null } | null {
    if (!this.activeTree || !this.currentNode) return null;
    const choices = this.getAvailableChoices();
    const chosen = choices[index];
    if (!chosen || !chosen.isSelectable(this.storyState)) return null;

    const prevNode = this.currentNode;
    this.storyState.recordChoice(prevNode.id, chosen.id);
    chosen.select(this.storyState, this.bridge);

    this.history.addEntry({
      treeId: this.activeTree.id,
      nodeId: prevNode.id,
      speaker: 'PLAYER',
      text: chosen.getDisplayText(this.storyState),
      timestamp: Date.now(),
      episode: prevNode.metadata.episode,
      choiceMade: chosen.id,
    });

    const next = this.getNodeById(chosen.nextNode);
    if (!next) {
      this.history.markTreeCompleted(this.activeTree.id);
      this.activeTree = null;
      this.currentNode = null;
      return { choice: chosen, nextNode: null };
    }

    this.enterNode(next);
    return { choice: chosen, nextNode: this.currentNode };
  }

  /** دریافت انتخاب‌های قابل مشاهده و معتبر گره فعلی بر اساس شرایط وضعیت داستان */
  public getAvailableChoices(): DialogueChoice[] {
    if (!this.currentNode) return [];
    return this.currentNode.getVisibleChoices(this.storyState);
  }

  public evaluateConditions(conditions: DialogueCondition[]): boolean {
    return conditions.every((c) => c.evaluate(this.storyState));
  }

  public applyEffects(effects: DialogueEffect[]): void {
    DialogueEffect.batch(effects, this.storyState, this.bridge);
  }

  public getNodeById(id: string): DialogueNode | null {
    return this.activeTree?.getNode(id) ?? null;
  }

  /** پیشرفت تقریبی بازیکن در درخت فعال (۰ تا ۱) */
  public getTreeProgress(): number {
    if (!this.activeTree || this.activeTree.nodes.size === 0) return 0;
    return Math.min(1, this.visitedInActiveTree / this.activeTree.nodes.size);
  }

  public stopActiveTree(): void {
    if (this.activeTree) {
      this.history.markTreeCompleted(this.activeTree.id);
    }
    this.activeTree = null;
    this.currentNode = null;
  }

  private enterNode(node: DialogueNode): void {
    // اگر گره شرط دارد و شرط آن برآورده نشده، مستقیم به گره بعدی می‌پرد
    if (!node.canAccess(this.storyState) && node.nextNode && this.activeTree) {
      const skipped = this.activeTree.getNode(node.nextNode);
      if (skipped) {
        this.enterNode(skipped);
        return;
      }
    }

    this.currentNode = node;
    this.visitedInActiveTree += 1;
    node.execute(this.storyState, this.bridge);

    if (this.activeTree && node.text.trim().length > 0) {
      this.history.addEntry({
        treeId: this.activeTree.id,
        nodeId: node.id,
        speaker: node.speaker,
        text: node.text,
        timestamp: Date.now(),
        episode: node.metadata.episode,
        choiceMade: null,
      });
    }
  }
}
