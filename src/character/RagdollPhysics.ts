import { MathUtils } from '@/math/MathUtils';
import { Quaternion } from '@/math/Quaternion';
import { Vec3 } from '@/math/Vec3';
import type { Skeleton } from './Skeleton';

interface VerletNode {
  pos: Vec3;
  prevPos: Vec3;
  restLength: number;
}

/**
 * شبیه‌ساز سبک فیزیک Verlet برای حرکت طبیعی موهای بلند (سارا)، چادر (فاطمه) و واکنش به ضربه/باد
 */
export class RagdollPhysics {
  private readonly hairChain: VerletNode[] = [];
  private readonly chadorChain: VerletNode[] = [];
  private readonly hasHair: boolean;
  private readonly hasCloth: boolean;
  private stumbleImpulse = 0;
  private stumbleDir = 1;
  private activeRagdoll = false;
  private ragdollTimer = 0;

  public constructor(hasHair: boolean, hasCloth: boolean) {
    this.hasHair = hasHair;
    this.hasCloth = hasCloth;

    // زنجیره ۲ مفصلی Verlet برای موهای بلند
    this.hairChain.push(
      { pos: new Vec3(0, 1.45, -0.1), prevPos: new Vec3(0, 1.45, -0.1), restLength: 0.18 },
      { pos: new Vec3(0, 1.27, -0.12), prevPos: new Vec3(0, 1.27, -0.12), restLength: 0.18 }
    );

    // زنجیره ۲ مفصلی Verlet برای پایین چادر
    this.chadorChain.push(
      { pos: new Vec3(0, 0.95, -0.15), prevPos: new Vec3(0, 0.95, -0.15), restLength: 0.35 },
      { pos: new Vec3(0, 0.6, -0.18), prevPos: new Vec3(0, 0.6, -0.18), restLength: 0.35 }
    );
  }

  /** اعمال تکان ناگهانی سکندری خوردن یا ضربه باد شدید */
  public triggerImpulse(strength: number, directionSign = 1): void {
    this.stumbleImpulse = MathUtils.clamp(strength, 0, 1.5);
    this.stumbleDir = directionSign >= 0 ? 1 : -1;
  }

  /** فعال‌سازی یا غیرفعال‌سازی حالت Ragdoll کامل */
  public setRagdollActive(active: boolean): void {
    this.activeRagdoll = active;
    if (active) {
      this.ragdollTimer = 0;
    }
  }

  /**
   * به‌روزرسانی شبیه‌سازی Verlet برای مو و پارچه لباس و اعمال چرخش‌های حاصل روی استخوان‌های اسکلت
   */
  public update(
    dt: number,
    skeleton: Skeleton,
    characterVelocity: Vec3,
    windDirection: Vec3,
    windStrength: number,
    charYaw: number
  ): void {
    const safeDt = Math.min(dt, 0.033);
    const cosY = Math.cos(-charYaw);
    const sinY = Math.sin(-charYaw);

    // تبدیل باد و سرعت کاراکتر به فضای محلی کاراکتر
    const relWx = windDirection.x * windStrength * 0.45 - characterVelocity.x * 0.65;
    const relWz = windDirection.z * windStrength * 0.45 - characterVelocity.z * 0.65;
    const localWindX = relWx * cosY - relWz * sinY;
    const localWindZ = relWx * sinY + relWz * cosY;

    if (this.hasHair) {
      this.simulateChain(this.hairChain, skeleton.getBoneWorldPosition('HairRoot'), localWindX, localWindZ, safeDt, 0.92);
      const rootPos = skeleton.getBoneWorldPosition('HairRoot');
      const midDelta = this.hairChain[0].pos.clone().sub(rootPos);
      const tipDelta = this.hairChain[1].pos.clone().sub(this.hairChain[0].pos);

      const pitch1 = MathUtils.clamp(Math.atan2(-midDelta.z, Math.max(0.05, -midDelta.y)) * 0.75, -0.55, 0.75);
      const roll1 = MathUtils.clamp(Math.atan2(midDelta.x, Math.max(0.05, -midDelta.y)) * 0.65, -0.5, 0.5);
      const pitch2 = MathUtils.clamp(Math.atan2(-tipDelta.z, Math.max(0.05, -tipDelta.y)) * 0.65, -0.55, 0.75);

      const hairMid = skeleton.getBone('HairMid');
      const hairTip = skeleton.getBone('HairTip');
      if (hairMid) hairMid.localRotation.slerp(Quaternion.fromEuler(pitch1, 0, roll1), 0.5);
      if (hairTip) hairTip.localRotation.slerp(Quaternion.fromEuler(pitch2, 0, roll1 * 0.6), 0.5);
    }

    if (this.hasCloth) {
      this.simulateChain(
        this.chadorChain,
        skeleton.getBoneWorldPosition('ChadorBack'),
        localWindX * 0.75,
        localWindZ * 0.75,
        safeDt,
        0.9
      );
      const anchor = skeleton.getBoneWorldPosition('ChadorBack');
      const hemDelta = this.chadorChain[1].pos.clone().sub(anchor);
      const swayX = MathUtils.clamp(hemDelta.z * 0.65, -0.35, 0.45);
      const swayZ = MathUtils.clamp(hemDelta.x * 0.55, -0.3, 0.3);

      const chadorBack = skeleton.getBone('ChadorBack');
      const chadorHem = skeleton.getBone('ChadorHem');
      if (chadorBack) chadorBack.localRotation.slerp(Quaternion.fromEuler(swayX * 0.5, 0, swayZ * 0.5), 0.45);
      if (chadorHem) chadorHem.localRotation.slerp(Quaternion.fromEuler(swayX, 0, swayZ), 0.45);
    }

    // میرایی ضربه سکندری خوردن روی بالاتنه
    if (this.stumbleImpulse > 0.01) {
      this.stumbleImpulse = Math.max(0, this.stumbleImpulse - safeDt * 2.2);
      const spine = skeleton.getBone('Spine');
      if (spine) {
        const tilt = Quaternion.fromEuler(this.stumbleImpulse * 0.35, 0, this.stumbleDir * this.stumbleImpulse * 0.25);
        spine.localRotation.multiply(tilt);
      }
    }

    // افتادن ساده در حالت Ragdoll (در صورت فعال شدن)
    if (this.activeRagdoll) {
      this.ragdollTimer = Math.min(1, this.ragdollTimer + safeDt * 2.5);
      const hips = skeleton.getBone('Hips');
      if (hips) {
        hips.localPosition.y = MathUtils.lerp(hips.restPosition.y, 0.2, this.ragdollTimer);
        hips.localRotation.slerp(Quaternion.fromEuler(-Math.PI * 0.48, 0, 0.2), this.ragdollTimer);
      }
    }
  }

  /** انتگرال‌گیری Verlet با قید طول ثابت برای زنجیره مو یا چادر */
  private simulateChain(
    chain: VerletNode[],
    anchor: Vec3,
    windX: number,
    windZ: number,
    dt: number,
    damping: number
  ): void {
    const dtSq = dt * dt;
    for (let i = 0; i < chain.length; i++) {
      const node = chain[i];
      const vx = (node.pos.x - node.prevPos.x) * damping;
      const vy = (node.pos.y - node.prevPos.y) * damping;
      const vz = (node.pos.z - node.prevPos.z) * damping;

      node.prevPos.copy(node.pos);
      node.pos.x += vx + windX * 1.4 * dtSq;
      node.pos.y += vy - 9.8 * dtSq;
      node.pos.z += vz + (windZ * 1.4 - 0.6) * dtSq;
    }

    // حل ۳ تکرار قید فاصله بین گره‌های زنجیره
    for (let iter = 0; iter < 3; iter++) {
      let prev = anchor;
      for (let i = 0; i < chain.length; i++) {
        const node = chain[i];
        const dx = node.pos.x - prev.x;
        const dy = node.pos.y - prev.y;
        const dz = node.pos.z - prev.z;
        const dist = Math.max(1e-4, Math.hypot(dx, dy, dz));
        const scale = node.restLength / dist;
        node.pos.set(prev.x + dx * scale, prev.y + dy * scale, prev.z + dz * scale);
        prev = node.pos;
      }
    }
  }
}
