import CROWD_CONFIG from '@/config/crowdConfig';
import { Vec3 } from '@/math/Vec3';
import { CrowdBehavior } from '../CrowdBehavior';
import type { CrowdEntity } from '../CrowdEntity';

/**
 * رفتار ۲: دنبال کردن بازیکن یا رهبر با حفظ فاصله ایمن و تنظیم سرعت (راه رفتن یا دویدن)
 * اولویت: ۵
 */
export class FollowBehavior extends CrowdBehavior {
  public readonly name = 'follow';
  public readonly targetState = 'FOLLOWING' as const;
  private readonly tempForce: Vec3 = new Vec3();

  public constructor() {
    super(5);
  }

  public override enter(entity: CrowdEntity): void {
    super.enter(entity);
    entity.speed = entity.baseSpeed * 1.25;
  }

  public update(entity: CrowdEntity, _dt: number): void {
    if (!entity.target) return;

    const dx = entity.target.x - entity.position.x;
    const dz = entity.target.z - entity.position.z;
    const dist = Math.hypot(dx, dz);
    const followDist = CROWD_CONFIG.BEHAVIOR.FOLLOW_DISTANCE;

    if (dist <= followDist) {
      // حفظ فاصله مشخص و چرخش به سمت رهبر
      entity.velocity.x *= 0.88;
      entity.velocity.z *= 0.88;
      if (dist > 0.2) {
        entity.rotation = Math.atan2(dx, dz);
      }
      return;
    }

    // دویدن نرم اگر فاصله از رهبر زیاد شده باشد
    entity.speed = dist > followDist * 2.6 ? entity.baseSpeed * 1.55 : entity.baseSpeed * 1.15;
    const inv = 1 / dist;
    this.tempForce.set(dx * inv * 4.2, 0, dz * inv * 4.2);
    entity.applyForce(this.tempForce);
  }
}
