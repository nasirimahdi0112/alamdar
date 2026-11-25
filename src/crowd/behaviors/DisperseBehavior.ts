import { Vec3 } from '@/math/Vec3';
import { CrowdBehavior } from '../CrowdBehavior';
import type { CrowdEntity } from '../CrowdEntity';

/**
 * رفتار ۷: پراکنده شدن و بازگشت تدریجی به سمت لبه‌های نقشه هنگام خستگی یا افت شدید روحیه
 * اولویت: ۲
 */
export class DisperseBehavior extends CrowdBehavior {
  public readonly name = 'disperse';
  public readonly targetState = 'DISPERSING' as const;
  private readonly tempForce: Vec3 = new Vec3();

  public constructor() {
    super(2);
  }

  public override enter(entity: CrowdEntity): void {
    super.enter(entity);
    entity.speed = entity.baseSpeed * 0.85;
    // انتخاب نزدیک‌ترین لبه نقشه به عنوان نقطه خروج
    const angle = Math.atan2(entity.position.z || 0.1, entity.position.x || 0.1);
    entity.setTarget(new Vec3(Math.cos(angle) * 235, 0, Math.sin(angle) * 235));
  }

  public update(entity: CrowdEntity, _dt: number): void {
    if (!entity.target) return;
    const dx = entity.target.x - entity.position.x;
    const dz = entity.target.z - entity.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist < 12 || Math.hypot(entity.position.x, entity.position.z) > 225) {
      entity.flags.wantsDespawn = true;
      return;
    }

    // کاهش تدریجی سرعت با نزدیک شدن به خستگی کامل
    entity.speed = entity.baseSpeed * Math.max(0.55, 0.9 - entity.flags.fatigue * 0.3);
    const inv = 1 / dist;
    this.tempForce.set(dx * inv * 2.4, 0, dz * inv * 2.4);
    entity.applyForce(this.tempForce);
  }
}
