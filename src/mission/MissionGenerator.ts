import { DYNAMIC_MISSION_TEMPLATES } from '@/mission/content/DynamicMissions';
import { DynamicMission } from '@/mission/DynamicMission';
import type { DynamicMissionTemplate, MissionEvalContext } from '@/mission/types';
import type { StoryState } from '@/narrative/StoryState';

/**
 * تولیدکننده هوشمند مأموریت‌های پویا بر اساس باران، طوفان، روحیه جمعیت، انفجار و زمان
 */
export class MissionGenerator {
  private templates: DynamicMissionTemplate[] = [];
  private activeDynamic: DynamicMission[] = [];
  private readonly maxActive: number;
  private generationCooldown: number;
  private cooldownTimer = 25;
  private readonly templateCooldowns: Map<string, number> = new Map();
  private instanceCounter = 1;
  private onGeneratedCallback: ((mission: DynamicMission) => void) | null = null;

  public constructor(maxActive = 2, generationCooldown = 45) {
    this.maxActive = maxActive;
    this.generationCooldown = generationCooldown;
  }

  public init(): void {
    this.templates = [...DYNAMIC_MISSION_TEMPLATES];
  }

  public onMissionGenerated(cb: (mission: DynamicMission) => void): void {
    this.onGeneratedCallback = cb;
  }

  public update(dt: number, ctxOrState: MissionEvalContext | StoryState): DynamicMission | null {
    // پاکسازی مأموریت‌های پویا که تمام یا منقضی شده‌اند
    this.activeDynamic = this.activeDynamic.filter(
      (m) => m.state.isActive() || m.state.isAvailable()
    );

    if (this.cooldownTimer > 0) {
      this.cooldownTimer = Math.max(0, this.cooldownTimer - dt);
    }

    this.templateCooldowns.forEach((remain, id) => {
      const next = remain - dt;
      if (next <= 0) this.templateCooldowns.delete(id);
      else this.templateCooldowns.set(id, next);
    });

    if (this.activeDynamic.length >= this.maxActive || this.cooldownTimer > 0) {
      return null;
    }

    const generated = this.generateMission(ctxOrState);
    if (generated) {
      this.activeDynamic.push(generated);
      this.cooldownTimer = this.generationCooldown;
      this.onGeneratedCallback?.(generated);
    }
    return generated;
  }

  /** انتخاب قالب مناسب با وضعیت فعلی بازی و تولید نمونه مأموریت پویا */
  public generateMission(ctxOrState: MissionEvalContext | StoryState): DynamicMission | null {
    if (this.templates.length === 0) return null;

    const isFullCtx = 'weatherType' in ctxOrState && 'storyState' in ctxOrState;
    const weather = isFullCtx ? ctxOrState.weatherType : 'CLEAR';
    const morale = isFullCtx ? ctxOrState.morale : ctxOrState.morale;
    const crowdSize = isFullCtx ? ctxOrState.crowdSize : ctxOrState.crowdSize;
    const episode = isFullCtx ? ctxOrState.storyState.currentEpisode : ctxOrState.currentEpisode;

    const candidates = this.templates.filter((tpl) => {
      if (this.templateCooldowns.has(tpl.id)) return false;
      if (this.activeDynamic.some((m) => m.templateId === tpl.id)) return false;

      switch (tpl.triggerType) {
        case 'storm':
          return weather === 'STORM';
        case 'rain':
          return weather === 'RAIN_LIGHT' || weather === 'RAIN_HEAVY';
        case 'high_morale':
          return morale >= 65 && crowdSize >= 20;
        case 'tired_crowd':
          return morale <= 45;
        case 'explosion':
          return episode >= 3 && Math.random() < 0.2;
        case 'random':
          return Math.random() < 0.35;
        default:
          return false;
      }
    });

    if (candidates.length === 0) return null;

    // اولویت با شرایط آب‌وهوایی خاص (طوفان و باران)
    const prioritized =
      candidates.find((c) => c.triggerType === 'storm' || c.triggerType === 'rain') ??
      candidates[Math.floor(Math.random() * candidates.length)];

    if (!prioritized) return null;

    this.templateCooldowns.set(prioritized.id, prioritized.cooldown);
    const suffix = String(this.instanceCounter++);
    return new DynamicMission(prioritized, suffix, episode);
  }

  /** تولید فوری یک مأموریت پویا بر اساس نوع محرک خاص (مثلاً شروع طوفان یا انفجار) */
  public triggerByType(
    triggerType: DynamicMissionTemplate['triggerType'],
    episode: number
  ): DynamicMission | null {
    if (this.activeDynamic.length >= this.maxActive) return null;
    const tpl = this.templates.find((t) => t.triggerType === triggerType);
    if (!tpl || this.templateCooldowns.has(tpl.id)) return null;
    if (this.activeDynamic.some((m) => m.templateId === tpl.id)) return null;

    this.templateCooldowns.set(tpl.id, tpl.cooldown);
    const mission = new DynamicMission(tpl, String(this.instanceCounter++), episode);
    this.activeDynamic.push(mission);
    this.cooldownTimer = this.generationCooldown;
    this.onGeneratedCallback?.(mission);
    return mission;
  }

  public getActiveDynamic(): DynamicMission[] {
    return [...this.activeDynamic];
  }

  public getTemplates(): DynamicMissionTemplate[] {
    return [...this.templates];
  }

  public dispose(): void {
    this.activeDynamic = [];
    this.templateCooldowns.clear();
  }
}
