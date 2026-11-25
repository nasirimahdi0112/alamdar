import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import type { CrowdEntity } from './CrowdEntity';
import type { CrowdSystem } from './CrowdSystem';
import type { CrowdEventType, ReactionKind } from './types';

/** برچسب فارسی هر رویداد جمعیت برای نمایش لحظه‌ای در HUD */
const EVENT_LABELS: Readonly<Record<CrowdEventType, string>> = {
  EXPLOSION: 'انفجار دوردست!',
  LEADER_ARRIVAL: 'ورود شخصیت تأثیرگذار',
  FLAG_RAISED: 'برافراشتن پرچم ایران',
  RAIN_START: 'آغاز بارش باران شبانه',
  CHANT_START: 'آغاز شعار همگانی',
  NEWS_GOOD: 'انتشار خبر خوش در میدان',
  NEWS_BAD: 'انتشار خبر نگران‌کننده',
};

/**
 * رویدادهای خاص مؤثر بر کل جمعیت (انفجار، ورود رهبر، برافراشتن پرچم، باران، شعار، خبر خوب و خبر بد)
 */
export class CrowdEvent {
  public readonly type: CrowdEventType;
  public readonly position: Vec3;
  public readonly intensity: number;
  public readonly label: string;
  public readonly duration: number;
  public readonly radius: number;

  private elapsed = 0;
  private triggered = false;
  private readonly affectedEntities: CrowdEntity[] = [];

  public constructor(type: CrowdEventType, position: Vec3, intensity = 1.0) {
    this.type = type;
    this.position = position.clone();
    this.intensity = MathUtils.clamp(intensity, 0.2, 2.0);
    this.label = EVENT_LABELS[type];
    this.duration = type === 'RAIN_START' ? 14 : type === 'EXPLOSION' ? 6.5 : 8.5;
    this.radius = type === 'RAIN_START' || type === 'NEWS_GOOD' || type === 'NEWS_BAD' ? 180 : 65 * this.intensity;
  }

  /** اعمال فوری اثر رویداد روی افراد حاضر در شعاع و ثبت واکنش آن‌ها */
  public trigger(crowdSystem: CrowdSystem): void {
    if (this.triggered) return;
    this.triggered = true;
    this.affectedEntities.length = 0;

    const nearby = crowdSystem.getEntitiesInRadius(this.position, this.radius);
    const { reaction, moraleDelta } = this.resolveEventEffect();

    for (let i = 0; i < nearby.length; i++) {
      const entity = nearby[i];
      entity.morale = MathUtils.clamp(entity.morale + moraleDelta * this.intensity, 5, 100);
      entity.flags.reactionKind = reaction;
      entity.flags.reactionTimer = this.duration * (0.65 + Math.random() * 0.35);

      if (this.type === 'RAIN_START' && (entity.id & 1) === 0) {
        // نیمی از افراد به سمت پیاده‌رو و پناهگاه ساختمان‌ها می‌روند
        entity.setTarget(new Vec3(entity.position.x + (Math.random() - 0.5) * 14, 0, entity.position.z + (Math.random() - 0.5) * 14));
      } else {
        entity.setTarget(this.position);
      }

      this.affectedEntities.push(entity);
    }
  }

  public update(dt: number): void {
    if (!this.triggered) return;
    this.elapsed += dt;
  }

  public isFinished(): boolean {
    return this.triggered && this.elapsed >= this.duration;
  }

  public getAffectedEntities(): CrowdEntity[] {
    return this.affectedEntities;
  }

  /** میزان تغییر روحیه کلان ناشی از این رویداد */
  public getMoraleDelta(): number {
    return this.resolveEventEffect().moraleDelta * this.intensity;
  }

  private resolveEventEffect(): { reaction: ReactionKind; moraleDelta: number } {
    switch (this.type) {
      case 'EXPLOSION':
        return { reaction: 'fear', moraleDelta: -20 };
      case 'LEADER_ARRIVAL':
        return { reaction: 'attention', moraleDelta: 15 };
      case 'FLAG_RAISED':
        return { reaction: 'joy', moraleDelta: 14 };
      case 'RAIN_START':
        return { reaction: 'shelter', moraleDelta: -5 };
      case 'CHANT_START':
        return { reaction: 'joy', moraleDelta: 6 };
      case 'NEWS_GOOD':
        return { reaction: 'joy', moraleDelta: 12 };
      case 'NEWS_BAD':
        return { reaction: 'sadness', moraleDelta: -12 };
    }
  }
}
