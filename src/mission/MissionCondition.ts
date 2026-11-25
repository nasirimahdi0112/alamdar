import type { ConditionParams, ConditionType, MissionEvalContext } from '@/mission/types';
import type { StoryState } from '@/narrative/StoryState';

/**
 * سیستم شرط‌های مأموریت شامل ۱۰ شرط پایه به همراه عملگرهای منطقی AND، OR و NOT
 */
export class MissionCondition {
  public readonly type: ConditionType;
  public readonly params: ConditionParams;
  private readonly children: readonly MissionCondition[];

  public constructor(
    type: ConditionType,
    params: ConditionParams = {},
    children: readonly MissionCondition[] = []
  ) {
    this.type = type;
    this.params = params;
    this.children = children;
  }

  /** ارزیابی شرط با زمینه کامل مأموریت یا صرفاً وضعیت داستان */
  public evaluate(contextOrState: MissionEvalContext | StoryState): boolean {
    const ctx = MissionCondition.normalizeContext(contextOrState);

    switch (this.type) {
      case 'AND':
        return this.children.every((c) => c.evaluate(ctx));

      case 'OR':
        return this.children.some((c) => c.evaluate(ctx));

      case 'NOT':
        return this.children.length > 0 ? !this.children[0].evaluate(ctx) : true;

      case 'HasCompletedMission':
        return this.params.missionId ? ctx.completedMissions.has(this.params.missionId) : false;

      case 'HasReachedLevel':
        return ctx.playerLevel >= (this.params.level ?? 1);

      case 'HasRelationship': {
        if (!this.params.characterId) return false;
        const val = ctx.storyState.getRelationship(this.params.characterId);
        return val >= (this.params.minValue ?? 0);
      }

      case 'HasMorale': {
        const min = this.params.minValue ?? 0;
        const max = this.params.maxValue ?? 100;
        return ctx.morale >= min && ctx.morale <= max;
      }

      case 'HasCrowdSize': {
        const min = this.params.minValue ?? 0;
        const max = this.params.maxValue ?? Number.POSITIVE_INFINITY;
        return ctx.crowdSize >= min && ctx.crowdSize <= max;
      }

      case 'HasWeather': {
        if (!this.params.weather) return false;
        if (Array.isArray(this.params.weather)) {
          return this.params.weather.includes(ctx.weatherType);
        }
        return ctx.weatherType === this.params.weather;
      }

      case 'HasTime': {
        const minH = this.params.minHour ?? 0;
        const maxH = this.params.maxHour ?? 24;
        if (minH <= maxH) {
          return ctx.timeOfDay >= minH && ctx.timeOfDay <= maxH;
        }
        // بازه عبور از نیمه‌شب (مثلاً ۲۲ تا ۰۲)
        return ctx.timeOfDay >= minH || ctx.timeOfDay <= maxH;
      }

      case 'HasItem':
        return this.params.itemId ? ctx.storyState.hasItem(this.params.itemId) : false;

      case 'HasFlag': {
        if (!this.params.flagName) return false;
        const expected = this.params.flagValue ?? true;
        return ctx.storyState.getFlag(this.params.flagName) === expected;
      }

      case 'CustomFunction':
        return this.params.fn ? this.params.fn(ctx) : false;

      default:
        return false;
    }
  }

  private static normalizeContext(input: MissionEvalContext | StoryState): MissionEvalContext {
    if ('storyState' in input && 'completedMissions' in input) {
      return input;
    }
    return {
      storyState: input,
      completedMissions: new Set<string>(),
      playerLevel: 1,
      weatherType: 'CLEAR',
      crowdSize: input.crowdSize,
      morale: input.morale,
      timeOfDay: input.timeOfDay,
    };
  }

  public static AND(conditions: MissionCondition[]): MissionCondition {
    return new MissionCondition('AND', {}, conditions);
  }

  public static OR(conditions: MissionCondition[]): MissionCondition {
    return new MissionCondition('OR', {}, conditions);
  }

  public static NOT(condition: MissionCondition): MissionCondition {
    return new MissionCondition('NOT', {}, [condition]);
  }
}
