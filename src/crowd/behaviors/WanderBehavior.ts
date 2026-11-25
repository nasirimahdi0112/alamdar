import CROWD_CONFIG from '@/config/crowdConfig';
import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import { CrowdBehavior } from '../CrowdBehavior';
import type { CrowdEntity } from '../CrowdEntity';

/**
 * رفتار ۱: پرسه زدن آزاد در خیابان‌ها و پیاده‌روها با توقف‌های کوتاه و تمایل تدریجی به میدان مرکزی
 * اولویت: ۱ (کمترین)
 */
export class WanderBehavior extends CrowdBehavior {
  public readonly name = 'wander';
  public readonly targetState = 'WANDERING' as const;
  private readonly tempSteer: Vec3 = new Vec3();

  public constructor() {
    super(1);
  }

  public override enter(entity: CrowdEntity): void {
    super.enter(entity);
    entity.speed = entity.baseSpeed * 0.85;
    if (!entity.target) {
      this.pickWanderPoint(entity);
    }
  }

  public update(entity: CrowdEntity, dt: number): void {
    if (entity.waitTimer > 0) {
      entity.waitTimer -= dt;
      // چرخش آرام سر/بدن برای نگاه به اطراف
      entity.rotation += Math.sin(entity.animation.time * 0.8) * dt * 0.25;
      return;
    }

    if (!entity.target) {
      this.pickWanderPoint(entity);
    }

    const target = entity.target!;
    const dx = target.x - entity.position.x;
    const dz = target.z - entity.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist < 1.8) {
      entity.waitTimer = 1.2 + Math.random() * 2.8;
      this.pickWanderPoint(entity);
      return;
    }

    const inv = 1 / dist;
    this.tempSteer.set(dx * inv * 2.6, 0, dz * inv * 2.6);
    entity.applyForce(this.tempSteer);
  }

  private pickWanderPoint(entity: CrowdEntity): void {
    const r = CROWD_CONFIG.BEHAVIOR.WANDER_RADIUS;
    // گرایش ملایم به سمت میدان مرکزی (0,0,0) تا جمعیت آرام‌آرام به مرکز برسد
    const pullX = -entity.position.x * 0.25;
    const pullZ = -entity.position.z * 0.25;
    const angle = Math.random() * Math.PI * 2;
    const dist = 6 + Math.random() * (r * 0.45);
    const tx = MathUtils.clamp(entity.position.x + pullX + Math.cos(angle) * dist, -210, 210);
    const tz = MathUtils.clamp(entity.position.z + pullZ + Math.sin(angle) * dist, -210, 210);
    entity.setTarget(new Vec3(tx, 0, tz));
  }
}
