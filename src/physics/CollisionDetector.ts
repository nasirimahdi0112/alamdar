import type { ClothParticle } from '@/config/types';

/**
 * تشخیص و حل برخورد ذرات پارچه با زمین و استوانه میله پرچم
 */
export class CollisionDetector {
  public groundY: number;
  public poleX: number;
  public poleZ: number;
  public poleRadius: number;
  public poleHeight: number;
  public friction: number;

  public constructor(
    groundY = 0,
    poleX = 0,
    poleZ = 0,
    poleRadius = 0.042,
    poleHeight = 5.05,
    friction = 0.35
  ) {
    this.groundY = groundY;
    this.poleX = poleX;
    this.poleZ = poleZ;
    this.poleRadius = poleRadius;
    this.poleHeight = poleHeight;
    this.friction = friction;
  }

  /**
   * بررسی و حل برخورد ذرات با صفحه زمین و میله استوانه‌ای پرچم
   */
  public resolve(particles: readonly ClothParticle[]): void {
    const groundThreshold = this.groundY + 0.015;
    const poleRadiusSq = this.poleRadius * this.poleRadius;
    const keepVelocity = 1.0 - this.friction;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (p.pinned) {
        continue;
      }

      // برخورد با صفحه زمین (y = 0)
      if (p.position.y < groundThreshold) {
        const vx = p.position.x - p.previousPosition.x;
        const vz = p.position.z - p.previousPosition.z;
        p.position.y = groundThreshold;
        p.previousPosition.y = groundThreshold;
        p.previousPosition.x = p.position.x - vx * keepVelocity;
        p.previousPosition.z = p.position.z - vz * keepVelocity;
      }

      // برخورد با استوانه میله پرچم
      if (p.position.y >= this.groundY && p.position.y <= this.poleHeight) {
        const dx = p.position.x - this.poleX;
        const dz = p.position.z - this.poleZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < poleRadiusSq) {
          const dist = Math.sqrt(distSq);
          const nx = dist > 1e-6 ? dx / dist : 1;
          const nz = dist > 1e-6 ? dz / dist : 0;

          const pushX = this.poleX + nx * this.poleRadius;
          const pushZ = this.poleZ + nz * this.poleRadius;

          const vx = p.position.x - p.previousPosition.x;
          const vy = p.position.y - p.previousPosition.y;
          const vz = p.position.z - p.previousPosition.z;

          p.position.x = pushX;
          p.position.z = pushZ;

          p.previousPosition.x = pushX - vx * keepVelocity;
          p.previousPosition.y = p.position.y - vy * keepVelocity;
          p.previousPosition.z = pushZ - vz * keepVelocity;
        }
      }
    }
  }
}
