import { PHYSICS_DEFAULTS } from '@/config/constants';
import type { ClothParticle } from '@/config/types';
import { MathUtils } from '@/math/MathUtils';
import { Quaternion } from '@/math/Quaternion';
import { Vec3 } from '@/math/Vec3';
import { Constraint } from '@/physics/Constraint';
import { VerletIntegration } from '@/physics/VerletIntegration';
import { WindForce } from '@/physics/WindForce';
import type { Skeleton } from './Skeleton';

/**
 * شبیه‌ساز ثانویه پروسیجرال هم‌تراز با ClothSimulation پرچم (۴۰×۲۵، ۱۴ تکرار، آیرودینامیک مثلثی)
 * - زنجیره مو: ۸ سگمنت، چادر/کت: ۷/۶ سگمنت (در برابر ۲ قدیمی)
 * - Verlet با ۱۲ تکرار، بند خمشی ۰.۲۲، sweep غیرکشسان ۱.۵٪
 * - آیرودینامیک نسبی هوا (v_rel) با lift 6.5 و drag 9.0
 * - رطوبت wetness: جرم ۲× و میرایی تطبیقی ۰.۹۲→۰.۹۷۸
 * - Sleep heuristic مانند PhysicsOptimizer پرچم
 */
export class RagdollPhysics {
  private readonly hairParticles: ClothParticle[] = [];
  private readonly hairConstraints: Constraint[] = [];
  private readonly hairWindForces: Vec3[] = [];

  private readonly clothParticles: ClothParticle[] = [];
  private readonly clothConstraints: Constraint[] = [];
  private readonly clothWindForces: Vec3[] = [];

  private readonly hasHair: boolean;
  private readonly hasCloth: boolean;

  private readonly hairIntegrator: VerletIntegration;
  private readonly clothIntegrator: VerletIntegration;
  private readonly wind: WindForce;

  private readonly tmpWindVel: Vec3 = new Vec3();
  private simulationTime = 0;
  private sleepTimer = 0;
  private isSleeping = false;

  private stumbleImpulse = 0;
  private stumbleDir = 1;
  private activeRagdoll = false;
  private ragdollTimer = 0;
  public wetness = 0;

  // presets matching flag bending stiffness
  private readonly HAIR_SEGMENTS = 8;
  private readonly HAIR_SEGMENT_LEN = 0.055;
  private readonly CLOTH_SEGMENTS = 7;
  private readonly CLOTH_SEGMENT_LEN = 0.135;

  public constructor(hasHair: boolean, hasCloth: boolean) {
    this.hasHair = hasHair;
    this.hasCloth = hasCloth;

    this.hairIntegrator = new VerletIntegration(PHYSICS_DEFAULTS.gravity * 0.92, 0.965);
    this.clothIntegrator = new VerletIntegration(PHYSICS_DEFAULTS.gravity * 0.78, 0.958);
    this.wind = new WindForce(new Vec3(1, 0, 0.3), PHYSICS_DEFAULTS.windStrength, PHYSICS_DEFAULTS.windFrequency, PHYSICS_DEFAULTS.windAmplitude);

    if (this.hasHair) this.buildChain(this.hairParticles, this.hairConstraints, this.hairWindForces, this.HAIR_SEGMENTS, this.HAIR_SEGMENT_LEN, new Vec3(0, 1.45, -0.1));
    if (this.hasCloth) this.buildChain(this.clothParticles, this.clothConstraints, this.clothWindForces, this.CLOTH_SEGMENTS, this.CLOTH_SEGMENT_LEN, new Vec3(0, 0.95, -0.15));
  }

  private buildChain(particles: ClothParticle[], constraints: Constraint[], windForces: Vec3[], segments: number, segLen: number, anchor: Vec3): void {
    const count = segments + 1;
    for (let i = 0; i < count; i++) {
      const pinned = i === 0;
      particles.push({
        position: new Vec3(anchor.x, anchor.y - i * segLen, anchor.z - i * 0.012),
        previousPosition: new Vec3(anchor.x, anchor.y - i * segLen, anchor.z - i * 0.012),
        pinned,
        mass: 1.0,
      });
      windForces.push(new Vec3());
    }
    for (let i = 0; i < count - 1; i++) {
      constraints.push(new Constraint(particles[i], particles[i + 1], segLen, 1.0));
    }
    for (let i = 0; i < count - 2; i++) {
      constraints.push(new Constraint(particles[i], particles[i + 2], segLen * 2, 0.22));
    }
  }

  public triggerImpulse(strength: number, directionSign = 1): void {
    this.stumbleImpulse = MathUtils.clamp(strength, 0, 1.5);
    this.stumbleDir = directionSign >= 0 ? 1 : -1;
    this.isSleeping = false;
    this.sleepTimer = 0;
  }

  public setRagdollActive(active: boolean): void {
    this.activeRagdoll = active;
    if (active) this.ragdollTimer = 0;
  }

  public setWetness(w: number): void {
    this.wetness = MathUtils.clamp(w, 0, 1);
    const massMult = 1.0 + this.wetness;
    const apply = (particles: ClothParticle[]): void => {
      for (const p of particles) if (!p.pinned) p.mass = massMult;
    };
    apply(this.hairParticles);
    apply(this.clothParticles);
    this.hairIntegrator.damping = MathUtils.lerp(0.965, 0.978, this.wetness);
    this.clothIntegrator.damping = MathUtils.lerp(0.958, 0.972, this.wetness);
    this.hairIntegrator.gravity = PHYSICS_DEFAULTS.gravity * 0.92 * (1 + this.wetness * 0.35);
    this.clothIntegrator.gravity = PHYSICS_DEFAULTS.gravity * 0.78 * (1 + this.wetness * 0.45);
  }

  public warmup(skeleton: Skeleton, steps = 60): void {
    for (let i = 0; i < steps; i++) this.update(1 / 120, skeleton, new Vec3(), new Vec3(1, 0, 0.3), 2.5, 0);
  }

  public update(
    dt: number,
    skeleton: Skeleton,
    characterVelocity: Vec3,
    windDirection: Vec3,
    windStrength: number,
    charYaw: number
  ): void {
    const safeDt = Math.min(dt, 1 / 30);
    this.simulationTime += safeDt;
    this.wind.baseStrength = MathUtils.clamp(windStrength, 0, 14);
    this.wind.updateDirection(safeDt);

    void windDirection;
    const motionMetric = Math.hypot(characterVelocity.x, characterVelocity.z) + windStrength * 0.22;
    if (motionMetric < 0.035) {
      this.sleepTimer += safeDt;
      if (this.sleepTimer > 1.4) this.isSleeping = true;
    } else {
      this.sleepTimer = 0;
      this.isSleeping = false;
    }
    if (this.isSleeping && motionMetric < 0.02 && this.stumbleImpulse < 0.01) {
      // still apply ragdoll fall if active
      if (!this.activeRagdoll) return;
    }

    const cosY = Math.cos(-charYaw);
    const sinY = Math.sin(-charYaw);

    if (this.hasHair && this.hairParticles.length > 0) {
      const anchor = skeleton.getBoneWorldPosition('HairRoot');
      this.hairParticles[0].position.copy(anchor);
      this.hairParticles[0].previousPosition.copy(anchor);
      this.simulateWithAerodynamics(this.hairParticles, this.hairConstraints, this.hairWindForces, this.hairIntegrator, 1.35, safeDt);
      this.enforceInextensibility(this.hairParticles, this.HAIR_SEGMENT_LEN);
      this.applyHairToSkeleton(skeleton, cosY, sinY);
    }

    if (this.hasCloth && this.clothParticles.length > 0) {
      const anchor = skeleton.getBoneWorldPosition('ChadorBack');
      this.clothParticles[0].position.copy(anchor);
      this.clothParticles[0].previousPosition.copy(anchor);
      this.simulateWithAerodynamics(this.clothParticles, this.clothConstraints, this.clothWindForces, this.clothIntegrator, 1.05, safeDt);
      this.enforceInextensibility(this.clothParticles, this.CLOTH_SEGMENT_LEN);
      this.applyClothToSkeleton(skeleton, cosY, sinY);
    }

    if (this.stumbleImpulse > 0.01) {
      this.stumbleImpulse = Math.max(0, this.stumbleImpulse - safeDt * 2.2);
      const spine = skeleton.getBone('Spine');
      if (spine) {
        const tilt = Quaternion.fromEuler(this.stumbleImpulse * 0.35, 0, this.stumbleDir * this.stumbleImpulse * 0.25);
        spine.localRotation.multiply(tilt);
      }
    }

    if (this.activeRagdoll) {
      this.ragdollTimer = Math.min(1, this.ragdollTimer + safeDt * 2.5);
      const hips = skeleton.getBone('Hips');
      if (hips) {
        hips.localPosition.y = MathUtils.lerp(hips.restPosition.y, 0.2, this.ragdollTimer);
        hips.localRotation.slerp(Quaternion.fromEuler(-Math.PI * 0.48, 0, 0.2), this.ragdollTimer);
      }
    }
  }

  private simulateWithAerodynamics(
    particles: ClothParticle[],
    constraints: Constraint[],
    windForces: Vec3[],
    integrator: VerletIntegration,
    windInfluence: number,
    dt: number
  ): void {
    for (const wf of windForces) wf.set(0, 0, 0);
    const invDt = 1 / Math.max(dt, 1e-5);
    for (let i = 1; i < particles.length; i++) {
      const p = particles[i];
      if (p.pinned) continue;
      this.wind.getForce(this.simulationTime, p.position, this.tmpWindVel);
      const vcx = (p.position.x - p.previousPosition.x) * invDt;
      const vcy = (p.position.y - p.previousPosition.y) * invDt;
      const vcz = (p.position.z - p.previousPosition.z) * invDt;
      const relx = this.tmpWindVel.x - vcx;
      const rely = this.tmpWindVel.y - vcy;
      const relz = this.tmpWindVel.z - vcz;
      const relMag = Math.hypot(relx, rely, relz);
      if (relMag < 1e-4) continue;

      const prev = particles[i - 1].position;
      const segx = p.position.x - prev.x, segy = p.position.y - prev.y, segz = p.position.z - prev.z;
      const segLen = Math.hypot(segx, segy, segz) + 1e-6;
      const nx = -segy / segLen, ny = segx / segLen;
      const liftCoeff = 6.5, dragCoeff = 9.0;
      const relDotN = relx * nx + rely * ny;
      const area = 0.08 * 0.06;
      const lift = relDotN * Math.abs(relDotN) * liftCoeff * area;
      const drag = relMag * dragCoeff * area * 0.12;
      windForces[i].x += nx * lift + (relx / relMag) * drag * windInfluence;
      windForces[i].y += ny * lift + (rely / relMag) * drag * windInfluence;
      windForces[i].z += relz * 0.22 + (relz / relMag) * drag * 0.5 * windInfluence;
    }
    integrator.update(particles, constraints, windForces, dt, 0.92, 12);
  }

  private enforceInextensibility(particles: ClothParticle[], segLen: number): void {
    const maxStretch = segLen * 1.015;
    for (let i = 1; i < particles.length; i++) {
      const a = particles[i - 1], b = particles[i];
      const dx = b.position.x - a.position.x, dy = b.position.y - a.position.y, dz = b.position.z - a.position.z;
      const d = Math.hypot(dx, dy, dz);
      if (d > maxStretch) {
        const s = maxStretch / d;
        b.position.set(a.position.x + dx * s, a.position.y + dy * s, a.position.z + dz * s);
      }
    }
    // prevent upward folding like flag Y sweep
    for (let i = 1; i < particles.length; i++) {
      if (particles[i].position.y > particles[i - 1].position.y - 0.005) {
        particles[i].position.y = particles[i - 1].position.y - segLen * 0.92;
      }
    }
  }

  private applyHairToSkeleton(skeleton: Skeleton, cosY: number, sinY: number): void {
    if (this.hairParticles.length < 3) return;
    const root = this.hairParticles[0].position;
    const midIdx = Math.floor(this.hairParticles.length * 0.5);
    const tipIdx = this.hairParticles.length - 1;
    const mid = this.hairParticles[midIdx].position;
    const tip = this.hairParticles[tipIdx].position;

    const toLocal = (x: number, z: number): { x: number; z: number } => ({ x: x * cosY - z * sinY, z: x * sinY + z * cosY });

    const midDx = mid.x - root.x, midDy = mid.y - root.y, midDz = mid.z - root.z;
    const tipDx = tip.x - mid.x, tipDy = tip.y - mid.y, tipDz = tip.z - mid.z;

    const localMid = toLocal(midDx, midDz);
    const localTip = toLocal(tipDx, tipDz);

    const pitch1 = MathUtils.clamp(Math.atan2(-localMid.z, Math.max(0.04, -midDy)) * 0.85, -0.65, 0.9);
    const roll1 = MathUtils.clamp(Math.atan2(localMid.x, Math.max(0.04, -midDy)) * 0.72, -0.6, 0.6);
    const pitch2 = MathUtils.clamp(Math.atan2(-localTip.z, Math.max(0.04, -tipDy)) * 0.75, -0.65, 0.9);

    const hairMid = skeleton.getBone('HairMid');
    const hairTip = skeleton.getBone('HairTip');
    if (hairMid) hairMid.localRotation.slerp(Quaternion.fromEuler(pitch1, 0, roll1), 0.62);
    if (hairTip) hairTip.localRotation.slerp(Quaternion.fromEuler(pitch2, 0, roll1 * 0.55), 0.58);
  }

  private applyClothToSkeleton(skeleton: Skeleton, cosY: number, sinY: number): void {
    if (this.clothParticles.length < 2) return;
    const root = this.clothParticles[0].position;
    const tip = this.clothParticles[this.clothParticles.length - 1].position;
    const dx = tip.x - root.x, dy = tip.y - root.y, dz = tip.z - root.z;
    const local = { x: dx * cosY - dz * sinY, z: dx * sinY + dz * cosY };
    void dy;
    const swayX = MathUtils.clamp(local.x * 0.55, -0.45, 0.45);
    const swayZ = MathUtils.clamp(local.z * 0.48, -0.4, 0.4);
    const chadorBack = skeleton.getBone('ChadorBack');
    const chadorHem = skeleton.getBone('ChadorHem');
    if (chadorBack) chadorBack.localRotation.slerp(Quaternion.fromEuler(swayX * 0.5, 0, swayZ * 0.5), 0.48);
    if (chadorHem) chadorHem.localRotation.slerp(Quaternion.fromEuler(swayX, 0, swayZ), 0.48);
  }
}
