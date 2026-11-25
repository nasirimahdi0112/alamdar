import type { StoryStateSnapshot } from '@/narrative/types';
import type { ComparisonOp, ConditionConfig, ConditionParams, ConditionType } from './types';

function compareNumbers(actual: number, expected: number, op: ComparisonOp = '>='): boolean {
  switch (op) {
    case '>=':
      return actual >= expected;
    case '>':
      return actual > expected;
    case '<=':
      return actual <= expected;
    case '<':
      return actual < expected;
    case '==':
      return actual === expected;
    case '!=':
      return actual !== expected;
  }
}

/**
 * ارزیاب شرایط دسترسی به گره‌ها، انتخاب‌ها و پیامدهای داستانی (۹ نوع شرط + ترکیب‌های منطقی AND/OR/NOT)
 */
export class DialogueCondition {
  public readonly type: ConditionType;
  public readonly params: ConditionParams;
  private readonly children: DialogueCondition[];

  public constructor(type: ConditionType, params: ConditionParams = {}, children: DialogueCondition[] = []) {
    this.type = type;
    this.params = params;
    this.children = children;
  }

  public evaluate(state: StoryStateSnapshot): boolean {
    switch (this.type) {
      case 'HasFlag': {
        if (!this.params.flag) return true;
        const expected = this.params.expected ?? true;
        return state.getFlag(this.params.flag) === expected;
      }
      case 'HasItem': {
        if (!this.params.itemType) return false;
        return state.hasItem(this.params.itemType);
      }
      case 'RelationshipLevel': {
        if (!this.params.characterId) return false;
        const level = state.getRelationship(this.params.characterId);
        const target = typeof this.params.value === 'number' ? this.params.value : 0;
        return compareNumbers(level, target, this.params.operator ?? '>=');
      }
      case 'MoraleLevel': {
        const target = typeof this.params.value === 'number' ? this.params.value : 50;
        return compareNumbers(state.morale, target, this.params.operator ?? '>=');
      }
      case 'CrowdSize': {
        const target = typeof this.params.value === 'number' ? this.params.value : 100;
        return compareNumbers(state.crowdSize, target, this.params.operator ?? '>=');
      }
      case 'EpisodeProgress': {
        const ep = typeof this.params.value === 'number' ? this.params.value : 1;
        if (this.params.operator === '==') return state.currentEpisode === ep;
        return state.isEpisodeCompleted(ep) || state.currentEpisode >= ep;
      }
      case 'ChoiceMade': {
        if (!this.params.nodeId) return false;
        const made = state.getChoice(this.params.nodeId);
        return this.params.choiceId ? made === this.params.choiceId : made !== undefined;
      }
      case 'TimeOfDay': {
        const minH = this.params.minHour ?? 0;
        const maxH = this.params.maxHour ?? 24;
        if (minH <= maxH) {
          return state.timeOfDay >= minH && state.timeOfDay <= maxH;
        }
        return state.timeOfDay >= minH || state.timeOfDay <= maxH;
      }
      case 'CustomFunction': {
        return this.params.customFn ? this.params.customFn(state) : true;
      }
      case 'AND': {
        return this.children.every((child) => child.evaluate(state));
      }
      case 'OR': {
        return this.children.length === 0 || this.children.some((child) => child.evaluate(state));
      }
      case 'NOT': {
        return this.children.length === 0 ? false : !this.children[0].evaluate(state);
      }
    }
  }

  public static parse(config: ConditionConfig): DialogueCondition {
    const childList = config.params?.children?.map((c) => DialogueCondition.parse(c)) ?? [];
    return new DialogueCondition(config.type, config.params ?? {}, childList);
  }

  public static AND(conditions: DialogueCondition[]): DialogueCondition {
    return new DialogueCondition('AND', {}, conditions);
  }

  public static OR(conditions: DialogueCondition[]): DialogueCondition {
    return new DialogueCondition('OR', {}, conditions);
  }

  public static NOT(condition: DialogueCondition): DialogueCondition {
    return new DialogueCondition('NOT', {}, [condition]);
  }
}
