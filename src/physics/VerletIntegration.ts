import type { ClothParticle } from '@/config/types';
import type { Vec3 } from '@/math/Vec3';
import type { Constraint } from './Constraint';

/**
 * انتگرال‌گیر Verlet برای شبیه‌سازی پایدار و سریع دینامیک پارچه
 */
export class VerletIntegration {
  public gravity: number;
  public damping: number;

  public constructor(gravity = -9.81, damping = 0.98) {
    this.gravity = gravity;
    this.damping = damping;
  }

  /**
   * به‌روزرسانی موقعیت تمام ذرات غیرثابت و سپس اعمال قیدها
   */
  public update(
    particles: readonly ClothParticle[],
    constraints: readonly Constraint[],
    windForces: readonly Vec3[],
    dt: number,
    stiffness: number,
    iterationCount: number
  ): void {
    const dt2 = dt * dt;
    // نرمال‌سازی ضریب میرایی نسبت به نرخ مرجع ۶۰ هرتز برای رفتار یکنواخت در ۱۲۰ هرتز
    const stepDamping = Math.pow(this.damping, dt * 60);

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (p.pinned) {
        continue;
      }

      const pos = p.position;
      const prev = p.previousPosition;
      const wind = windForces[i];
      const invMass = p.mass > 1e-5 ? 1 / p.mass : 1;

      const vx = (pos.x - prev.x) * stepDamping;
      const vy = (pos.y - prev.y) * stepDamping;
      const vz = (pos.z - prev.z) * stepDamping;

      const ax = wind.x * invMass;
      const ay = this.gravity + wind.y * invMass;
      const az = wind.z * invMass;

      prev.x = pos.x;
      prev.y = pos.y;
      prev.z = pos.z;

      pos.x += vx + ax * dt2;
      pos.y += vy + ay * dt2;
      pos.z += vz + az * dt2;
    }

    // حل تکراری قیدهای ساختاری، برشی و خمشی
    for (let iter = 0; iter < iterationCount; iter++) {
      for (let c = 0; c < constraints.length; c++) {
        constraints[c].solve(stiffness);
      }
    }
  }
}
