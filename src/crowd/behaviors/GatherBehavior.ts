import CROWD_CONFIG from '@/config/crowdConfig';
import { Vec3 } from '@/math/Vec3';
import { CrowdBehavior } from '../CrowdBehavior';
import type { CrowdEntity } from '../CrowdEntity';

/**
 * رفتار ۳: تجمع در میدان مرکزی یا اطراف پرچم و چرخش رو به مرکز تجمع
 * اولویت: ۷
 */
export class GatherBehavior extends CrowdBehavior {
  public readonly name = 'gather';
  public readonly targetState = 'GATHERING' as const;
  private readonly tempForce: Vec3 = new Vec3();

  public constructor() {
    super(7);
  }

  public override enter(entity: CrowdEntity): void {
    super.enter(entity);
    entity.speed = entity.baseSpeed;
  }

  public update(entity: CrowdEntity, dt: number): void {
    const cx = entity.target ? entity.target.x : 0;
    const cz = entity.target ? entity.target.z : 0;
    const dx = cx - entity.position.x;
    const dz = cz - entity.position.z;
    const dist = Math.hypot(dx, dz);

    // حفظ فاصله منطقی در شعاع تجمع تا افراد روی هم انباشته نشوند
    const personalStop = 3.2 + ((entity.id * 17) % Math.max(4, Math.floor(CROWD_CONFIG.BEHAVIOR.GATHER_RADIUS - 3)));
    if (dist > personalStop) {
      const inv = 1 / dist;
      this.tempForce.set(dx * inv * 3.4, 0, dz * inv * 3.4);
      entity.applyForce(this.tempForce);
    } else {
      entity.velocity.x *= Math.exp(-5 * dt);
      entity.velocity.z *= Math.exp(-5 * dt);
      // چرخش نرم رو به مرکز تجمع (پرچم یا سخنران)
      if (dist > 0.25) {
        const desiredYaw = Math.atan2(dx, dz);
        let diff = desiredYaw - entity.rotation;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        entity.rotation += diff * Math.min(1, dt * 4.0);
      }
    }
  }
}
