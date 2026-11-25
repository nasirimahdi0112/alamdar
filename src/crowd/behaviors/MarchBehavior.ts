import CROWD_CONFIG from '@/config/crowdConfig';
import { Vec3 } from '@/math/Vec3';
import { CrowdBehavior } from '../CrowdBehavior';
import type { CrowdEntity } from '../CrowdEntity';

/**
 * رفتار ۴: راهپیمایی هماهنگ و گروهی در تشکیل صف یا ستون با گام‌های موزون
 * اولویت: ۸
 */
export class MarchBehavior extends CrowdBehavior {
  public readonly name = 'march';
  public readonly targetState = 'MARCHING' as const;
  private readonly tempForce: Vec3 = new Vec3();

  public constructor() {
    super(8);
  }

  public override enter(entity: CrowdEntity): void {
    super.enter(entity);
    entity.speed = CROWD_CONFIG.BEHAVIOR.MARCH_SPEED;
  }

  public update(entity: CrowdEntity, _dt: number): void {
    if (!entity.target) return;

    const dx = entity.target.x - entity.position.x;
    const dz = entity.target.z - entity.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist < 0.85) {
      entity.velocity.x *= 0.85;
      entity.velocity.z *= 0.85;
      return;
    }

    entity.speed = CROWD_CONFIG.BEHAVIOR.MARCH_SPEED * (dist > 5 ? 1.25 : 1.0);
    const inv = 1 / dist;
    this.tempForce.set(dx * inv * 4.5, 0, dz * inv * 4.5);
    entity.applyForce(this.tempForce);
  }
}
