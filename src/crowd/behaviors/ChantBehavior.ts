import { CrowdBehavior } from '../CrowdBehavior';
import type { CrowdEntity } from '../CrowdEntity';

/**
 * رفتار ۵: شعار دادن هماهنگ در جای خود با بالا بردن ریتمیک دست‌ها و پرش‌های کوتاه
 * اولویت: ۹
 */
export class ChantBehavior extends CrowdBehavior {
  public readonly name = 'chant';
  public readonly targetState = 'CHANTING' as const;

  public constructor() {
    super(9);
  }

  public override enter(entity: CrowdEntity): void {
    super.enter(entity);
    entity.flags.isChanting = true;
    entity.animation.emotionIntensity = 0.9;
  }

  public update(entity: CrowdEntity, dt: number): void {
    // توقف کامل در جای خود و چرخش به سمت کانون شعار/پرچم
    entity.velocity.x *= Math.exp(-7 * dt);
    entity.velocity.z *= Math.exp(-7 * dt);

    if (entity.target) {
      const dx = entity.target.x - entity.position.x;
      const dz = entity.target.z - entity.position.z;
      if (dx * dx + dz * dz > 0.25) {
        const desiredYaw = Math.atan2(dx, dz);
        let diff = desiredYaw - entity.rotation;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        entity.rotation += diff * Math.min(1, dt * 5.0);
      }
    }
  }

  public override exit(entity: CrowdEntity): void {
    entity.flags.isChanting = false;
  }
}
