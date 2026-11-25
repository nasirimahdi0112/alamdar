import type { StoryStateSnapshot } from '@/narrative/types';
import { DialogueCondition } from './DialogueCondition';
import type { ConditionConfig } from './types';

/**
 * نمایش یک شاخه روایی در درخت دیالوگ همراه با شرایط فعال‌سازی و امتیاز اولویت
 */
export class DialogueBranch {
  public readonly id: string;
  public readonly label: string;
  public readonly entryNodeId: string;
  public readonly conditions: DialogueCondition[];
  public readonly priority: number;

  public constructor(
    id: string,
    label: string,
    entryNodeId: string,
    conditions: ConditionConfig[] = [],
    priority = 0
  ) {
    this.id = id;
    this.label = label;
    this.entryNodeId = entryNodeId;
    this.conditions = conditions.map((c) => DialogueCondition.parse(c));
    this.priority = priority;
  }

  public isActive(state: StoryStateSnapshot): boolean {
    return this.conditions.every((c) => c.evaluate(state));
  }

  /** انتخاب مناسب‌ترین شاخه بر اساس شرایط وضعیت داستان و اولویت */
  public static resolveBranch(branches: readonly DialogueBranch[], state: StoryStateSnapshot): DialogueBranch | null {
    const valid = branches.filter((b) => b.isActive(state)).sort((a, b) => b.priority - a.priority);
    return valid[0] ?? null;
  }
}
