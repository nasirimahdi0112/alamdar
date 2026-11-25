import CROWD_CONFIG from '@/config/crowdConfig';
import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import { CrowdAppearanceGenerator } from './appearances/CrowdAppearanceGenerator';
import type { CrowdBehavior } from './CrowdBehavior';
import type {
  CrowdAnimationState,
  CrowdAppearance,
  CrowdState,
  CrowdType,
  EntityFlags,
} from './types';

/**
 * موجودیت منفرد یک فرد در سیستم جمعیت با قابلیت Object Pooling (صفر تخصیص حافظه در حلقه اصلی)
 */
export class CrowdEntity {
  public id: number;
  public type: CrowdType;
  public appearance: CrowdAppearance;
  public readonly position: Vec3 = new Vec3();
  public readonly velocity: Vec3 = new Vec3();
  public readonly acceleration: Vec3 = new Vec3();
  public rotation = 0;
  public speed = 1.35;
  public baseSpeed = 1.35;
  public state: CrowdState = 'WANDERING';
  public behavior: CrowdBehavior | null = null;
  public morale: number = CROWD_CONFIG.MORALE.INITIAL_MORALE;
  public influence = 0;
  public target: Vec3 | null = null;
  public readonly targetBuffer: Vec3 = new Vec3();
  public readonly animation: CrowdAnimationState;
  public readonly flags: EntityFlags;

  /** متغیرهای داخلی برای رفتارها و SpatialHash بدون ایجاد شیء جدید */
  public spatialCellX = 0;
  public spatialCellZ = 0;
  public waitTimer = 0;
  public formationSlotIndex = -1;
  public behaviorPriorityBonus = 0;
  public chantSyncPhase = 0;
  public pathWaypoints: Vec3[] | null = null;
  public pathIndex = 0;
  public cameraDistSq = 0;

  public constructor(id: number, type: CrowdType) {
    this.id = id;
    this.type = type;
    this.appearance = CrowdAppearanceGenerator.generate(type);
    this.animation = {
      clipName: 'idle_relaxed',
      time: Math.random() * 10,
      speed: 1.0,
      emotionIntensity: 0.3,
      weights: new Float32Array(CROWD_CONFIG.RENDERING.ANIMATION_BLEND_COUNT),
    };
    this.flags = {
      active: false,
      inFormation: false,
      isChanting: false,
      isLeader: false,
      wantsDespawn: false,
      reactionKind: 'attention',
      reactionTimer: 0,
      fatigue: 0,
      timeInWorld: 0,
    };
    this.refreshBaseSpeed();
  }

  /** مقداردهی اولیه ظاهر، سرعت و وضعیت فرد هنگام دریافت از Object Pool */
  public init(appearance: CrowdAppearance): void {
    this.appearance = appearance;
    this.refreshBaseSpeed();
    this.morale = MathUtils.clamp(CROWD_CONFIG.MORALE.INITIAL_MORALE + (Math.random() - 0.5) * 20, 20, 80);
    this.influence = Math.random() * 0.25;
    this.rotation = Math.random() * Math.PI * 2;
    this.velocity.set(0, 0, 0);
    this.acceleration.set(0, 0, 0);
    this.target = null;
    this.pathWaypoints = null;
    this.pathIndex = 0;
    this.waitTimer = Math.random() * 2.5;
    this.formationSlotIndex = -1;
    this.behaviorPriorityBonus = 0;
    this.flags.active = true;
    this.flags.inFormation = false;
    this.flags.isChanting = false;
    this.flags.isLeader = Math.random() < 0.04;
    this.flags.wantsDespawn = false;
    this.flags.reactionTimer = 0;
    this.flags.fatigue = Math.random() * 0.15;
    this.flags.timeInWorld = 0;
    this.animation.time = Math.random() * 12;
    this.animation.weights.fill(0);
    this.animation.weights[0] = 1;
  }

  /** یکپارچه‌سازی فیزیک حرکتی نرم، جهت‌گیری، خستگی و انیمیشن فرد */
  public update(dt: number): void {
    if (!this.flags.active) return;

    this.flags.timeInWorld += dt;
    if (this.flags.reactionTimer > 0) {
      this.flags.reactionTimer = Math.max(0, this.flags.reactionTimer - dt);
    }

    // اجرای رفتار فعال
    if (this.behavior) {
      this.behavior.update(this, dt);
    }

    // اعمال شتاب و محدودسازی سرعت افقی
    this.velocity.x += this.acceleration.x * dt;
    this.velocity.z += this.acceleration.z * dt;
    this.acceleration.set(0, 0, 0);

    // میرایی ملایم در حالت توقف
    const damp = Math.exp(-4.5 * dt);
    if (this.state === 'CHANTING' || this.state === 'CELEBRATING' || this.state === 'RESTING') {
      this.velocity.x *= damp;
      this.velocity.z *= damp;
    }

    const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    const maxSpd = Math.max(0.35, this.speed);
    if (horizSpeed > maxSpd) {
      const inv = maxSpd / horizSpeed;
      this.velocity.x *= inv;
      this.velocity.z *= inv;
    }

    // به‌روزرسانی موقعیت روی صفحه زمین (Y=0)
    this.position.x = MathUtils.clamp(this.position.x + this.velocity.x * dt, -245, 245);
    this.position.z = MathUtils.clamp(this.position.z + this.velocity.z * dt, -245, 245);
    this.position.y = 0;

    // چرخش نرم بدن به سمت بردار حرکت
    if (horizSpeed > 0.12) {
      const desiredYaw = Math.atan2(this.velocity.x, this.velocity.z);
      let diff = desiredYaw - this.rotation;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.rotation += diff * Math.min(1, dt * 6.5);
    }

    // خستگی تدریجی (بالاتر هنگام دویدن، ریکاوری هنگام استراحت)
    if (this.state === 'RESTING') {
      this.flags.fatigue = Math.max(0, this.flags.fatigue - dt * 0.04);
    } else {
      this.flags.fatigue = Math.min(1, this.flags.fatigue + dt * (0.002 + horizSpeed * 0.0012));
    }

    this.behaviorPriorityBonus *= Math.exp(-1.5 * dt);
    this.updateAnimation(dt);
  }

  public setState(state: CrowdState): void {
    this.state = state;
  }

  public setBehavior(nextBehavior: CrowdBehavior): void {
    if (this.behavior === nextBehavior) return;
    if (this.behavior) {
      this.behavior.exit(this);
    }
    this.behavior = nextBehavior;
    this.behavior.enter(this);
  }

  public setTarget(target: Vec3): void {
    this.targetBuffer.copy(target);
    this.target = this.targetBuffer;
  }

  public clearTarget(): void {
    this.target = null;
  }

  /** به‌روزرسانی سریع وزن‌های ۸تایی انیمیشن برای ارسال به شیدر GPU */
  public updateAnimation(dt: number): void {
    const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    const speedNorm = MathUtils.clamp(horizSpeed / Math.max(0.5, this.baseSpeed), 0, 1.5);
    const animRate = this.state === 'CHANTING' || this.state === 'CELEBRATING' ? 1.35 : 0.75 + speedNorm * 0.85;
    this.animation.time += dt * animRate;
    this.animation.speed = animRate;

    const w = this.animation.weights;
    const blend = Math.min(1, dt * 8.0);
    const tIdle = horizSpeed < 0.18 && this.state !== 'CHANTING' && this.state !== 'CELEBRATING' ? 1 : 0;
    const tWalk = horizSpeed >= 0.18 && this.state !== 'MARCHING' ? Math.min(1, speedNorm) : 0;
    const tMarch = this.state === 'MARCHING' ? Math.max(0.5, Math.min(1, speedNorm)) : 0;
    const tChant = this.state === 'CHANTING' ? 1 : 0;
    const tCeleb = this.state === 'CELEBRATING' ? 1 : 0;
    const tFear = this.state === 'REACTING' && this.flags.reactionKind === 'fear' ? 1 : 0;

    w[0] = MathUtils.lerp(w[0], tIdle, blend);
    w[1] = MathUtils.lerp(w[1], tWalk, blend);
    w[2] = MathUtils.lerp(w[2], tMarch, blend);
    w[3] = MathUtils.lerp(w[3], tChant, blend);
    w[4] = MathUtils.lerp(w[4], tCeleb, blend);
    w[5] = MathUtils.lerp(w[5], tFear, blend);
    // اگر در حال شعار است، فاز هماهنگ جمعی را می‌گیرد تا دست‌ها همزمان بالا بروند
    w[6] = this.flags.isChanting ? this.chantSyncPhase : this.animation.time;
    w[7] = MathUtils.clamp(0.35 + (this.morale / 100) * 0.65, 0.25, 1.2);
  }

  /** اعمال نیروی خارجی (جریان، دافعه برخورد یا دافعه مانع) */
  public applyForce(force: Vec3): void {
    this.acceleration.x += force.x;
    this.acceleration.z += force.z;
  }

  /** اجتناب نرم از برخورد با افراد همسایه (Separation Force) */
  public avoidCollision(neighbors: readonly CrowdEntity[]): void {
    const minDist = 0.92;
    const minDistSq = minDist * minDist;
    let pushX = 0;
    let pushZ = 0;
    let count = 0;

    for (let i = 0; i < neighbors.length; i++) {
      const other = neighbors[i];
      if (other === this || !other.flags.active) continue;
      const dx = this.position.x - other.position.x;
      const dz = this.position.z - other.position.z;
      const dSq = dx * dx + dz * dz;
      if (dSq > 0.0001 && dSq < minDistSq) {
        const d = Math.sqrt(dSq);
        const weight = (minDist - d) / minDist;
        pushX += (dx / d) * weight;
        pushZ += (dz / d) * weight;
        count++;
        if (count >= 8) break;
      }
    }

    if (count > 0) {
      const scale = 6.2 / count;
      this.acceleration.x += pushX * scale;
      this.acceleration.z += pushZ * scale;
    }
  }

  /** بازنشانی کامل موجودیت برای بازگشت به Object Pool بدون آزادسازی حافظه */
  public reset(): void {
    if (this.behavior) {
      this.behavior.exit(this);
      this.behavior = null;
    }
    this.position.set(0, 0, 0);
    this.velocity.set(0, 0, 0);
    this.acceleration.set(0, 0, 0);
    this.rotation = 0;
    this.state = 'WANDERING';
    this.morale = CROWD_CONFIG.MORALE.INITIAL_MORALE;
    this.influence = 0;
    this.target = null;
    this.pathWaypoints = null;
    this.pathIndex = 0;
    this.formationSlotIndex = -1;
    this.behaviorPriorityBonus = 0;
    this.flags.active = false;
    this.flags.inFormation = false;
    this.flags.isChanting = false;
    this.flags.wantsDespawn = false;
    this.flags.reactionTimer = 0;
    this.flags.fatigue = 0;
    this.flags.timeInWorld = 0;
  }

  private refreshBaseSpeed(): void {
    const cfg = CROWD_CONFIG.CROWD_TYPES[this.type];
    this.baseSpeed = cfg.speed[0] + Math.random() * (cfg.speed[1] - cfg.speed[0]);
    this.speed = this.baseSpeed;
  }
}
