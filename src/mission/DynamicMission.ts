import { Mission } from '@/mission/Mission';
import type { DynamicMissionTemplate, MissionConfig } from '@/mission/types';

/**
 * مأموریت پویا و زمان‌دار که براساس وضعیت آب‌وهوا، جمعیت یا روحیه به صورت خودکار تولید می‌شود
 */
export class DynamicMission extends Mission {
  public readonly templateId: string;
  public readonly triggerType: DynamicMissionTemplate['triggerType'];
  public readonly spawnedAt: number;

  public constructor(
    template: DynamicMissionTemplate,
    instanceSuffix: string,
    episode: number,
    location?: readonly [number, number, number] | null
  ) {
    const config: MissionConfig = {
      id: `${template.id}_${instanceSuffix}`,
      title: template.title,
      description: template.description,
      type: 'DYNAMIC',
      episode,
      act: 1,
      objectives: template.objectives,
      rewards: template.rewards,
      timeLimit: template.timeLimit,
      canFail: true,
      isRepeatable: false,
      isHidden: false,
      tags: template.tags,
      location: location ?? template.objectives[0]?.location ?? null,
    };

    super(config);
    this.templateId = template.id;
    this.triggerType = template.triggerType;
    this.spawnedAt = Date.now();
    this.state.forceSet('AVAILABLE');
  }

  /** بررسی انقضای زمان مأموریت پویا */
  public isExpired(): boolean {
    const remaining = this.getRemainingTime();
    return remaining !== null && remaining <= 0;
  }
}
