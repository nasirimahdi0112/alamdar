import { CrowdBehavior } from '../CrowdBehavior';
import type { CrowdEntity } from '../CrowdEntity';

/**
 * رفتار ۶: جشن و شادی در روحیه بالا (پرش، تکان دادن دست‌ها و چرخش‌های کوتاه شادمانه)
 * اولویت: ۶
 */
export class CelebrateBehavior extends CrowdBehavior {
  public readonly name = 'celebrate';
  public readonly targetState = 'CELEBRATING' as const;

  public constructor() {
    super(6);
  }

  public override enter(entity: CrowdEntity): void {
    super.enter(entity);
    entity.animation.emotionIntensity = 1.0;
  }

  public update(entity: CrowdEntity, dt: number): void {
    entity.velocity.x *= Math.exp(-6 * dt);
    entity.velocity.z *= Math.exp(-6 * dt);
    // چرخش شادمانه خفیف برای تنوع حرکت در میان جمعیت
    if ((entity.id & 3) === 0) {
      entity.rotation += Math.sin(entity.animation.time * 2.1) * dt * 1.1;
    }
  }
}
