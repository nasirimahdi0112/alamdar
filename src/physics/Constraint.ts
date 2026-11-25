import type { ClothParticle } from '@/config/types';

/**
 * قید فاصله بین دو ذره در سیستم فیزیک پارچه
 */
export class Constraint {
  public readonly particleA: ClothParticle;
  public readonly particleB: ClothParticle;
  public readonly restLength: number;
  public stiffness: number;

  public constructor(
    particleA: ClothParticle,
    particleB: ClothParticle,
    restLength?: number,
    stiffness = 1.0
  ) {
    this.particleA = particleA;
    this.particleB = particleB;
    this.restLength = restLength ?? particleA.position.distance(particleB.position);
    this.stiffness = stiffness;
  }

  /**
   * حل قید و اصلاح موقعیت ذرات برای حفظ فاصله استراحت
   */
  public solve(globalStiffness: number): void {
    const pA = this.particleA;
    const pB = this.particleB;

    if (pA.pinned && pB.pinned) {
      return;
    }

    const dx = pB.position.x - pA.position.x;
    const dy = pB.position.y - pA.position.y;
    const dz = pB.position.z - pA.position.z;

    const distSq = dx * dx + dy * dy + dz * dz;
    if (distSq < 1e-12) {
      return;
    }

    const dist = Math.sqrt(distSq);
    const diff = ((dist - this.restLength) / dist) * this.stiffness * globalStiffness;

    const corrX = dx * diff;
    const corrY = dy * diff;
    const corrZ = dz * diff;

    if (pA.pinned) {
      pB.position.x -= corrX;
      pB.position.y -= corrY;
      pB.position.z -= corrZ;
    } else if (pB.pinned) {
      pA.position.x += corrX;
      pA.position.y += corrY;
      pA.position.z += corrZ;
    } else {
      const halfX = corrX * 0.5;
      const halfY = corrY * 0.5;
      const halfZ = corrZ * 0.5;

      pA.position.x += halfX;
      pA.position.y += halfY;
      pA.position.z += halfZ;

      pB.position.x -= halfX;
      pB.position.y -= halfY;
      pB.position.z -= halfZ;
    }
  }
}
