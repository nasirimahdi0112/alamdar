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
 * سیستم ثانویه پروسیجرال هم‌تراز با ClothSimulation پرچم:
 * - زنجیره‌های ۶ تا ۱۰ ذره‌ای (در برابر ۲ ذره‌ای قدیمی) برای مو، چادر، دامن، کت
 * - انتگرال‌گیری Verlet با ۱۲ تکرار و sweep غیرکشسان ۱.۵٪ (مثل پرچم)
 * - آیرودینامیک مثلثی با سرعت نسبی هوا (v_rel) و ضرایب lift/drag کالیبره‌شده
 * - رطوبت (wetness) → دو برابر شدن جرم و میرایی تطبیقی
 * - بیداری/خواب فیزیک via PhysicsOptimizer-like heuristic
 */
export type SecondaryStrandKind = 'hair' | 'chador' | 'coat' | 'scarf' | 'skirt';

export interface StrandConfig {
  readonly kind: SecondaryStrandKind;
  readonly segmentCount: number;
  readonly segmentLength: number;
  readonly bendStiffness: number;
  readonly windInfluence: number;
  readonly gravityScale: number;
  readonly attachBone: string;
  readonly tipBones: readonly string[];
}

const STRAND_PRESETS: Record<SecondaryStrandKind, StrandConfig> = {
  hair: {
    kind: 'hair',
    segmentCount: 8,
    segmentLength: 0.055,
    bendStiffness: 0.24,
    windInfluence: 1.35,
    gravityScale: 1.0,
    attachBone: 'HairRoot',
    tipBones: ['HairMid', 'HairTip'],
  },
  chador: {
    kind: 'chador',
    segmentCount: 7,
    segmentLength: 0.14,
    bendStiffness: 0.22,
    windInfluence: 1.15,
    gravityScale: 0.85,
    attachBone: 'ChadorBack',
    tipBones: ['ChadorBack', 'ChadorHem'],
  },
  coat: {
    kind: 'coat',
    segmentCount: 6,
    segmentLength: 0.11,
    bendStiffness: 0.20,
    windInfluence: 1.05,
    gravityScale: 0.9,
    attachBone: 'Spine',
    tipBones: ['CoatHem'],
  },
  scarf: {
    kind: 'scarf',
    segmentCount: 10,
    segmentLength: 0.07,
    bendStiffness: 0.19,
    windInfluence: 1.45,
    gravityScale: 0.75,
    attachBone: 'Neck',
    tipBones: ['ScarfTip'],
  },
  skirt: {
    kind: 'skirt',
    segmentCount: 6,
    segmentLength: 0.10,
    bendStiffness: 0.21,
    windInfluence: 1.0,
    gravityScale: 0.95,
    attachBone: 'Hips',
    tipBones: ['SkirtHem'],
  },
};

class Strand {
  public readonly config: StrandConfig;
  public readonly particles: ClothParticle[] = [];
  public readonly constraints: Constraint[] = [];
  public readonly windForces: Vec3[] = [];
  public readonly restLengths: number[] = [];
  public wetness = 0;

  public constructor(config: StrandConfig, anchor: Vec3) {
    this.config = config;
    const count = config.segmentCount + 1;
    for (let i = 0; i < count; i++) {
      const pinned = i === 0;
      const py = anchor.y - i * config.segmentLength;
      this.particles.push({
        position: new Vec3(anchor.x, py, anchor.z - i * 0.015),
        previousPosition: new Vec3(anchor.x, py, anchor.z - i * 0.015),
        pinned,
        mass: 1.0,
      });
      this.windForces.push(new Vec3());
      this.restLengths.push(config.segmentLength);
    }
    // structural constraints
    for (let i = 0; i < count - 1; i++) {
      this.constraints.push(new Constraint(this.particles[i], this.particles[i + 1], config.segmentLength, 1.0));
    }
    // bend constraints (skip-one) – stiffness like flag bending 0.22
    for (let i = 0; i < count - 2; i++) {
      this.constraints.push(new Constraint(this.particles[i], this.particles[i + 2], config.segmentLength * 2, config.bendStiffness));
    }
  }

  public setWetness(w: number): void {
    this.wetness = MathUtils.clamp(w, 0, 1);
    const massMult = 1.0 + this.wetness * 1.0;
    for (const p of this.particles) if (!p.pinned) p.mass = massMult;
  }

  public anchorTo(pos: Vec3): void {
    const p0 = this.particles[0];
    p0.position.copy(pos);
    p0.previousPosition.copy(pos);
  }
}

export class SecondaryMotion {
  private readonly strands: Strand[] = [];
  private readonly integrator: VerletIntegration;
  private readonly wind: WindForce;
  private simulationTime = 0;
  private sleepTimer = 0;
  private isSleeping = false;

  private readonly tempWindVel: Vec3 = new Vec3();

  public constructor(windDir = new Vec3(1, 0, 0.3), windStrength = 2.5) {
    this.integrator = new VerletIntegration(PHYSICS_DEFAULTS.gravity * 0.55, 0.965);
    this.wind = new WindForce(windDir.clone().normalize(), windStrength, PHYSICS_DEFAULTS.windFrequency, PHYSICS_DEFAULTS.windAmplitude);
  }

  public addStrand(kind: SecondaryStrandKind, anchor: Vec3): Strand {
    const cfg = STRAND_PRESETS[kind];
    const s = new Strand(cfg, anchor);
    this.strands.push(s);
    return s;
  }

  public getStrand(kind: SecondaryStrandKind): Strand | undefined {
    return this.strands.find((s) => s.config.kind === kind);
  }

  public setWindStrength(v: number): void {
    this.wind.setStrength(MathUtils.clamp(v, 0, 14));
  }

  public setWindDirection(dir: Vec3): void {
    this.wind.setDirection(dir);
  }

  public setWetness(w: number): void {
    for (const s of this.strands) s.setWetness(w);
    // damping lerp like flag: 0.965 -> 0.978 when wet
    this.integrator.damping = MathUtils.lerp(0.965, 0.978, MathUtils.clamp(w, 0, 1));
  }

  public warmup(steps = 60, skeleton?: Skeleton, charVel?: Vec3, windDir?: Vec3, yaw?: number): void {
    if (!skeleton || !charVel || !windDir) return;
    for (let i = 0; i < steps; i++) this.update(1 / 120, skeleton, charVel, windDir, this.wind.baseStrength, yaw ?? 0);
  }

  public update(dt: number, skeleton: Skeleton, charVel: Vec3, windDir: Vec3, windStr: number, yaw: number): void {
    const safeDt = Math.min(dt, 1 / 60);
    this.simulationTime += safeDt;
    this.wind.baseStrength = MathUtils.clamp(windStr, 0, 14);
    this.wind.updateDirection(safeDt);
    windDir.normalize();

    // sleep heuristic like ClothSimulation PhysicsOptimizer
    const motionMetric = Math.hypot(charVel.x, charVel.z) + windStr * 0.18;
    if (motionMetric < 0.04) {
      this.sleepTimer += safeDt;
      if (this.sleepTimer > 1.2) this.isSleeping = true;
    } else {
      this.sleepTimer = 0;
      this.isSleeping = false;
    }
    if (this.isSleeping && motionMetric < 0.02) return;

    // update anchor positions from skeleton
    for (const strand of this.strands) {
      const bonePos = skeleton.getBoneWorldPosition(strand.config.attachBone);
      if (bonePos) strand.anchorTo(bonePos);
    }

    // per-strand aerodynamic forces (triangle-style lift/drag simplified to segment)
    for (const strand of this.strands) {
      const invDt = 1 / Math.max(safeDt, 1e-5);
      for (let i = 0; i < strand.windForces.length; i++) strand.windForces[i].set(0, 0, 0);

      for (let i = 1; i < strand.particles.length; i++) {
        const p = strand.particles[i];
        if (p.pinned) continue;
        // sample wind at particle
        this.wind.getForce(this.simulationTime, p.position, this.tempWindVel);
        // relative velocity: wind - cloth velocity
        const vcx = (p.position.x - p.previousPosition.x) * invDt;
        const vcy = (p.position.y - p.previousPosition.y) * invDt;
        const vcz = (p.position.z - p.previousPosition.z) * invDt;
        const relx = this.tempWindVel.x - vcx;
        const rely = this.tempWindVel.y - vcy;
        const relz = this.tempWindVel.z - vcz;
        const relMag = Math.hypot(relx, rely, relz);
        if (relMag < 1e-5) continue;

        // segment normal approx (along strand perpendicular to wind)
        const prev = strand.particles[i - 1].position;
        const segx = p.position.x - prev.x;
        const segy = p.position.y - prev.y;
        const segz = p.position.z - prev.z;
        const segLen = Math.hypot(segx, segy, segz) + 1e-6;
        const nx = -segy / segLen;
        const ny = segx / segLen;
        // simplified lift/drag like flag but per segment
        const liftCoeff = 6.5;
        const dragCoeff = 9.0;
        const relDotN = relx * nx + rely * ny;
        const area = strand.config.segmentLength * 0.08;
        const lift = relDotN * Math.abs(relDotN) * liftCoeff * area;
        const drag = relMag * dragCoeff * area * 0.12;

        strand.windForces[i].x += nx * lift + (relx / relMag) * drag * strand.config.windInfluence;
        strand.windForces[i].y += ny * lift + (rely / relMag) * drag * strand.config.windInfluence;
        strand.windForces[i].z += relz * 0.22 + (relz / relMag) * drag * 0.5;
      }

      // integrate with flag-level iteration count (12) and stiffness
      this.integrator.gravity = PHYSICS_DEFAULTS.gravity * strand.config.gravityScale * (1 + strand.wetness * 0.45);
      this.integrator.update(strand.particles, strand.constraints, strand.windForces, safeDt, 0.92, 12);
      this.enforceInextensibility(strand);
    }

    // drive skeleton bones from strand tips (Verlet -> bone rotation)
    this.applyToSkeleton(skeleton, yaw);
  }

  private enforceInextensibility(strand: Strand): void {
    const maxStretch = strand.config.segmentLength * 1.015;
    for (let i = 1; i < strand.particles.length; i++) {
      const a = strand.particles[i - 1];
      const b = strand.particles[i];
      const dx = b.position.x - a.position.x;
      const dy = b.position.y - a.position.y;
      const dz = b.position.z - a.position.z;
      const d = Math.hypot(dx, dy, dz);
      if (d > maxStretch) {
        const s = maxStretch / d;
        b.position.set(a.position.x + dx * s, a.position.y + dy * s, a.position.z + dz * s);
      }
    }
    // vertical column correction (like flag Y sweep)
    for (let i = 1; i < strand.particles.length; i++) {
      const up = strand.particles[i - 1];
      const cur = strand.particles[i];
      const dy = cur.position.y - up.position.y;
      if (dy > -0.005) {
        cur.position.y = up.position.y - strand.config.segmentLength * 0.95;
      }
    }
  }

  private applyToSkeleton(skeleton: Skeleton, charYaw: number): void {
    const cosY = Math.cos(-charYaw);
    const sinY = Math.sin(-charYaw);
    for (const strand of this.strands) {
      const tipBones = strand.config.tipBones;
      if (tipBones.length === 0) continue;
      // compute tip direction in local space
      const root = strand.particles[0].position;
      const midIdx = Math.floor(strand.particles.length / 2);
      const tipIdx = strand.particles.length - 1;
      const mid = strand.particles[midIdx].position;
      const tip = strand.particles[tipIdx].position;

      const midDeltaX = mid.x - root.x;
      const midDeltaY = mid.y - root.y;
      const midDeltaZ = mid.z - root.z;
      const tipDeltaX = tip.x - mid.x;
      const tipDeltaY = tip.y - mid.y;
      const tipDeltaZ = tip.z - mid.z;

      // convert to local char space (inverse yaw)
      const toLocal = (x: number, z: number): { x: number; z: number } => ({
        x: x * cosY - z * sinY,
        z: x * sinY + z * cosY,
      });

      if (strand.config.kind === 'hair' && tipBones.length >= 2) {
        const pitch1 = MathUtils.clamp(Math.atan2(-toLocal(midDeltaX, midDeltaZ).z, Math.max(0.04, -midDeltaY)) * 0.85, -0.6, 0.85);
        const roll1 = MathUtils.clamp(Math.atan2(toLocal(midDeltaX, midDeltaZ).x, Math.max(0.04, -midDeltaY)) * 0.7, -0.55, 0.55);
        const pitch2 = MathUtils.clamp(Math.atan2(-toLocal(tipDeltaX, tipDeltaZ).z, Math.max(0.04, -tipDeltaY)) * 0.75, -0.6, 0.75);
        const bMid = skeleton.getBone(tipBones[0]);
        const bTip = skeleton.getBone(tipBones[1]);
        if (bMid) {
          const q = this.quatFromEuler(pitch1, 0, roll1);
          bMid.localRotation.slerp(q, 0.62);
        }
        if (bTip) {
          const q2 = this.quatFromEuler(pitch2, 0, roll1 * 0.55);
          bTip.localRotation.slerp(q2, 0.58);
        }
      } else {
        for (let bi = 0; bi < tipBones.length; bi++) {
          const bone = skeleton.getBone(tipBones[bi]);
          if (!bone) continue;
          const frac = (bi + 1) / tipBones.length;
          const sx = MathUtils.clamp((tip.x - root.x) * 0.85 * frac, -0.45, 0.45);
          const sz = MathUtils.clamp((tip.z - root.z) * 0.75 * frac, -0.4, 0.4);
          const l = toLocal(sx, sz);
          const q = this.quatFromEuler(l.x * 0.9, 0, l.z * 0.7);
          bone.localRotation.slerp(q, 0.5);
        }
      }
    }
  }

  private quatFromEuler(pitch: number, yaw: number, roll: number): Quaternion {
    return Quaternion.fromEuler(pitch, yaw, roll);
  }
}
