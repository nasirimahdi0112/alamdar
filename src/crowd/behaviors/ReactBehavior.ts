import { Vec3 } from '@/math/Vec3';
import { CrowdBehavior } from '../CrowdBehavior';
import type { CrowdEntity } from '../CrowdEntity';

/**
 * رفتار ۸: واکنش فوری به رویدادهای خاص (انفجار دوردست، خبر خوب/بد، باران، ورود شخصیت مهم)
 * اولویت: ۱۰ (بالاترین)
 */
export class ReactBehavior extends CrowdBehavior {
  public readonly name = 'react';
  public readonly targetState = 'REACTING' as const;
  private readonly tempForce: Vec3 = new Vec3();

  public constructor() {
    super(10);
  }

  public override enter(entity: CrowdEntity): void {
    super.enter(entity);
    entity.animation.emotionIntensity = 1.0;
  }

  public override canInterrupt(): boolean {
    return false;
  }

  public update(entity: CrowdEntity, dt: number): void {
    const kind = entity.flags.reactionKind;

    if (kind === 'fear' && entity.target) {
      // دور شدن سریع از کانون انفجار با ترس
      const dx = entity.position.x - entity.target.x;
      const dz = entity.position.z - entity.target.z;
      const dist = Math.max(0.5, Math.hypot(dx, dz));
      entity.speed = entity.baseSpeed * 1.7;
      this.tempForce.set((dx / dist) * 5.8, 0, (dz / dist) * 5.8);
      entity.applyForce(this.tempForce);
      return;
    }

    if (kind === 'shelter') {
      // حرکت آرام‌تر به سمت حاشیه پیاده‌رو و زیر سقف ساختمان‌ها هنگام باران
      entity.speed = entity.baseSpeed * 1.15;
      if (entity.target) {
        const dx = entity.target.x - entity.position.x;
        const dz = entity.target.z - entity.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 1.2) {
          this.tempForce.set((dx / dist) * 3.0, 0, (dz / dist) * 3.0);
          entity.applyForce(this.tempForce);
        }
      }
      return;
    }

    // واکنش شادی، توجه یا غم: توقف و نگاه به کانون رویداد
    entity.velocity.x *= Math.exp(-6 * dt);
    entity.velocity.z *= Math.exp(-6 * dt);
    if (entity.target) {
      const dx = entity.target.x - entity.position.x;
      const dz = entity.target.z - entity.position.z;
      if (dx * dx + dz * dz > 0.25) {
        entity.rotation = Math.atan2(dx, dz);
      }
    }
  }
}
