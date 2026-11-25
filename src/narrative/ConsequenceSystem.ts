import { DialogueCondition } from '@/dialogue/DialogueCondition';
import { DialogueEffect } from '@/dialogue/DialogueEffect';
import type { DialogueWorldBridge } from '@/dialogue/types';
import type { StoryState } from './StoryState';
import type { ConsequenceConfig } from './types';

const STORAGE_KEY = 'alamdar_consequences_v1';

/**
 * کلاس پیامد یک انتخاب (فوری، تأخیری، شرطی یا زنجیره‌ای)
 */
export class Consequence {
  public readonly id: string;
  public readonly sourceChoice: string;
  public readonly description: string;
  public readonly triggerCondition: DialogueCondition;
  public readonly effects: DialogueEffect[];
  public readonly episode: number;
  public isResolved: boolean;

  public constructor(config: ConsequenceConfig, isResolved = false) {
    this.id = config.id;
    this.sourceChoice = config.sourceChoice;
    this.description = config.description;
    this.triggerCondition = DialogueCondition.parse(config.triggerCondition);
    this.effects = config.effects.map((e) => DialogueEffect.parse(e));
    this.episode = config.episode;
    this.isResolved = isResolved;
  }
}

/**
 * سیستم مدیریت پیامدهای فوری، تأخیری، شرطی و زنجیره‌ای انتخاب‌های بازیکن
 */
export class ConsequenceSystem {
  public readonly activeConsequences: Consequence[] = [];
  public readonly pendingConsequences: Consequence[] = [];
  public readonly resolvedConsequences: Consequence[] = [];

  private readonly rawConfigs: Map<string, ConsequenceConfig> = new Map();

  public addConsequence(consequence: Consequence, config?: ConsequenceConfig): void {
    if (
      this.pendingConsequences.some((c) => c.id === consequence.id) ||
      this.resolvedConsequences.some((c) => c.id === consequence.id)
    ) {
      return;
    }
    if (config) {
      this.rawConfigs.set(consequence.id, config);
    }
    this.pendingConsequences.push(consequence);
  }

  /** بررسی تمام پیامدهای معلق و اعمال خودکار مواردی که شرطشان برآورده شده است */
  public update(state: StoryState, bridge?: DialogueWorldBridge): void {
    for (let i = this.pendingConsequences.length - 1; i >= 0; i--) {
      const c = this.pendingConsequences[i];
      if (!c.isResolved && c.triggerCondition.evaluate(state)) {
        DialogueEffect.batch(c.effects, state, bridge);
        c.isResolved = true;
        this.pendingConsequences.splice(i, 1);
        this.activeConsequences.push(c);
        this.resolvedConsequences.push(c);
      }
    }
  }

  public getActiveConsequences(): Consequence[] {
    return [...this.activeConsequences];
  }

  public getConsequencesByChoice(choiceId: string): Consequence[] {
    return [
      ...this.pendingConsequences,
      ...this.activeConsequences,
      ...this.resolvedConsequences,
    ].filter((c) => c.sourceChoice === choiceId);
  }

  public resolveConsequence(id: string): void {
    const idx = this.pendingConsequences.findIndex((c) => c.id === id);
    if (idx >= 0) {
      const c = this.pendingConsequences.splice(idx, 1)[0];
      c.isResolved = true;
      this.resolvedConsequences.push(c);
    }
  }

  public save(): void {
    try {
      const resolvedIds = this.resolvedConsequences.map((c) => c.id);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ resolvedIds }));
    } catch {
      // بدون خطا در صورت محدودیت حافظه مرورگر
    }
  }

  public load(): void {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { resolvedIds?: string[] };
      if (!Array.isArray(parsed.resolvedIds)) return;
      for (const id of parsed.resolvedIds) {
        this.resolveConsequence(id);
      }
    } catch {
      // حفظ حالت پیش‌فرض
    }
  }
}
