import type { StoryState } from '@/narrative/StoryState';
import type { StoryStateSnapshot } from '@/narrative/types';
import { DialogueCondition } from './DialogueCondition';
import { DialogueEffect } from './DialogueEffect';
import type { ChoiceConfig, DialogueWorldBridge } from './types';

/**
 * کلاس گزینه انتخابی در دیالوگ با پشتیبانی از انتخاب ساده، شرطی، پنهان، دارای اثر و زمان‌دار
 */
export class DialogueChoice {
  public readonly id: string;
  public readonly text: string;
  public readonly nextNode: string;
  public readonly conditions: DialogueCondition[];
  public readonly effects: DialogueEffect[];
  public readonly priority: number;
  public readonly isDefault: boolean;
  public readonly isHidden: boolean;
  public readonly tooltip: string;
  public readonly timeLimit: number;
  public readonly patternTag?: ChoiceConfig['patternTag'];

  public constructor(config: ChoiceConfig) {
    this.id = config.id;
    this.text = config.text;
    this.nextNode = config.nextNode;
    this.conditions = (config.conditions ?? []).map((c) => DialogueCondition.parse(c));
    this.effects = (config.effects ?? []).map((e) => DialogueEffect.parse(e));
    this.priority = config.priority ?? 0;
    this.isDefault = config.isDefault ?? false;
    this.isHidden = config.isHidden ?? false;
    this.tooltip = config.tooltip ?? '';
    this.timeLimit = config.timeLimit ?? 0;
    this.patternTag = config.patternTag;
  }

  /** بررسی نمایش یا عدم نمایش گزینه بر اساس شرایط داستان (انتخاب‌های پنهان تنها هنگام تحقق شرط دیده می‌شوند) */
  public isVisible(state: StoryStateSnapshot): boolean {
    if (!this.isHidden && this.conditions.length === 0) return true;
    const met = this.conditions.every((cond) => cond.evaluate(state));
    return this.isHidden ? met : true;
  }

  /** بررسی قابل انتخاب بودن گزینه در وضعیت فعلی داستان */
  public isSelectable(state: StoryStateSnapshot): boolean {
    return this.conditions.every((cond) => cond.evaluate(state));
  }

  /** اعمال اثرات انتخاب روی وضعیت داستان و پل جهانی */
  public select(state: StoryState, bridge?: DialogueWorldBridge): void {
    DialogueEffect.batch(this.effects, state, bridge);
  }

  /** دریافت متن نهایی گزینه همراه با جایگزینی متغیرهای داستانی درون {{...}} */
  public getDisplayText(state?: StoryStateSnapshot): string {
    if (!state) return this.text;
    return this.text.replace(/\{\{([^}]+)\}\}/g, (_match, key: string) => {
      const val = state.getVariable(key.trim());
      return val !== undefined ? String(val) : '';
    });
  }
}
