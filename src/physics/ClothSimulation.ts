import { PHYSICS_DEFAULTS } from '@/config/constants';
import type { ClothParticle } from '@/config/types';
import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import { PhysicsOptimizer } from '@/optimization/PhysicsOptimizer';
import { CollisionDetector } from './CollisionDetector';
import { Constraint } from './Constraint';
import { VerletIntegration } from './VerletIntegration';
import { WindForce } from './WindForce';

/**
 * شبیه‌سازی واقعی و غیرکشسان فیزیک پارچه با آیرودینامیک مثلثی (سرعت نسبی هوا) و حل قیدهای کششی
 */
export class ClothSimulation {
  public readonly width: number;
  public readonly height: number;
  public readonly segmentsX: number;
  public readonly segmentsY: number;
  public readonly origin: Vec3;

  public readonly particles: ClothParticle[] = [];
  public readonly constraints: Constraint[] = [];
  public readonly wind: WindForce;
  public readonly collisions: CollisionDetector;
  public readonly integrator: VerletIntegration;
  public readonly optimizer = new PhysicsOptimizer(1 / 120, 4);

  public gravity: number = PHYSICS_DEFAULTS.gravity;
  public windStrength: number = PHYSICS_DEFAULTS.windStrength;
  public readonly windDirection: Vec3;
  public damping: number = PHYSICS_DEFAULTS.damping;
  public stiffness: number = PHYSICS_DEFAULTS.stiffness;
  public iterationCount: number = PHYSICS_DEFAULTS.iterationCount;

  private readonly vertexCount: number;
  private readonly stepX: number;
  private readonly stepY: number;
  private readonly positionData: Float32Array;
  private readonly normalData: Float32Array;
  private readonly uvData: Float32Array;
  private readonly weightData: Float32Array;
  private readonly indices: Uint32Array;
  private readonly windForces: Vec3[] = [];
  private readonly tempCenter: Vec3 = new Vec3();
  private readonly tempWindVel: Vec3 = new Vec3();
  private simulationTime = 0;
  private currentFlagVelocity = 0;
  public wetness = 0;

  public constructor(
    width: number,
    height: number,
    segmentsX: number,
    segmentsY: number,
    position: Vec3
  ) {
    this.width = width;
    this.height = height;
    this.segmentsX = segmentsX;
    this.segmentsY = segmentsY;
    this.origin = position.clone();
    this.stepX = this.width / this.segmentsX;
    this.stepY = this.height / this.segmentsY;

    this.vertexCount = (segmentsX + 1) * (segmentsY + 1);
    this.positionData = new Float32Array(this.vertexCount * 3);
    this.normalData = new Float32Array(this.vertexCount * 3);
    this.uvData = new Float32Array(this.vertexCount * 2);
    this.weightData = new Float32Array(this.vertexCount);
    this.indices = new Uint32Array(segmentsX * segmentsY * 6);

    const [wx, wy, wz] = PHYSICS_DEFAULTS.windDirection;
    this.windDirection = new Vec3(wx, wy, wz).normalize();
    this.wind = new WindForce(
      this.windDirection,
      PHYSICS_DEFAULTS.windStrength,
      PHYSICS_DEFAULTS.windFrequency,
      PHYSICS_DEFAULTS.windAmplitude
    );
    this.collisions = new CollisionDetector(0, 0, 0, 0.04, position.y + 0.08, 0.35);
    this.integrator = new VerletIntegration(this.gravity, this.damping);

    this.optimizer.init();
    this.buildParticles();
    this.buildConstraints();
    this.buildIndices();
    this.syncBuffers();
  }

  /** ساخت شبکه ذرات و اتصال محکم ستون سمت چپ به میله پرچم */
  private buildParticles(): void {
    const cols = this.segmentsX + 1;
    const rows = this.segmentsY + 1;

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const idx = y * cols + x;
        const pinned = x === 0;
        const px = this.origin.x + x * this.stepX;
        const py = this.origin.y - y * this.stepY;
        const pz = this.origin.z + (pinned ? 0 : Math.sin(x * 0.32 + y * 0.18) * 0.02);

        this.particles.push({
          position: new Vec3(px, py, pz),
          previousPosition: new Vec3(px, py, pz),
          pinned,
          mass: 1.0,
        });

        this.windForces.push(new Vec3());
        this.uvData[idx * 2] = x / this.segmentsX;
        this.uvData[idx * 2 + 1] = y / this.segmentsY;
        this.weightData[idx] = pinned ? 0.0 : x / this.segmentsX;
      }
    }
  }

  /** ساخت قیدهای ساختاری، برشی و خمشی */
  private buildConstraints(): void {
    const cols = this.segmentsX + 1;
    const rows = this.segmentsY + 1;
    const getIndex = (x: number, y: number): number => y * cols + x;

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const current = this.particles[getIndex(x, y)];

        if (x < this.segmentsX) {
          this.constraints.push(new Constraint(current, this.particles[getIndex(x + 1, y)], this.stepX, 1.0));
        }
        if (y < this.segmentsY) {
          this.constraints.push(new Constraint(current, this.particles[getIndex(x, y + 1)], this.stepY, 1.0));
        }

        if (x < this.segmentsX && y < this.segmentsY) {
          const diagLen = Math.hypot(this.stepX, this.stepY);
          this.constraints.push(new Constraint(current, this.particles[getIndex(x + 1, y + 1)], diagLen, 0.9));
          this.constraints.push(
            new Constraint(
              this.particles[getIndex(x + 1, y)],
              this.particles[getIndex(x, y + 1)],
              diagLen,
              0.9
            )
          );
        }

        // قیدهای خمشی نرم تا پارچه چین‌وچروک‌های طبیعی و مخملی ایجاد کند
        if (x + 2 < cols) {
          this.constraints.push(new Constraint(current, this.particles[getIndex(x + 2, y)], this.stepX * 2, 0.22));
        }
        if (y + 2 < rows) {
          this.constraints.push(new Constraint(current, this.particles[getIndex(x, y + 2)], this.stepY * 2, 0.22));
        }
      }
    }
  }

  /** ساخت آرایه اندیس مثلث‌های مش پرچم */
  private buildIndices(): void {
    const cols = this.segmentsX + 1;
    let ptr = 0;

    for (let y = 0; y < this.segmentsY; y++) {
      for (let x = 0; x < this.segmentsX; x++) {
        const topLeft = y * cols + x;
        const topRight = topLeft + 1;
        const bottomLeft = (y + 1) * cols + x;
        const bottomRight = bottomLeft + 1;

        this.indices[ptr++] = topLeft;
        this.indices[ptr++] = bottomLeft;
        this.indices[ptr++] = topRight;

        this.indices[ptr++] = topRight;
        this.indices[ptr++] = bottomLeft;
        this.indices[ptr++] = bottomRight;
      }
    }
  }

  /** تنظیم شدت باد (پشتیبانی از طوفان و وزش شدید تا ۱۴) */
  public setWindStrength(strength: number): void {
    this.windStrength = MathUtils.clamp(strength, 0, 14);
    this.wind.setStrength(this.windStrength);
  }

  /** تنظیم میزان خیسی پارچه (۰ خشک تا ۱ خیس‌شده): افزایش وزن ذرات تا ۲ برابر و سنگین‌تر شدن موج */
  public setWetness(wetness: number): void {
    this.wetness = MathUtils.clamp(wetness, 0, 1);
    const massMult = 1.0 + this.wetness;
    for (let i = 0; i < this.particles.length; i++) {
      this.particles[i].mass = massMult;
    }
    this.damping = MathUtils.lerp(PHYSICS_DEFAULTS.damping, 0.962, this.wetness);
  }

  /** برآورد خطر پاره‌شدن پرچم در طوفان و باد شدید (۰ تا ۱) */
  public getTearRisk(): number {
    return MathUtils.clamp((this.windStrength - 7.0) / 6.0 + this.wetness * 0.2, 0, 1);
  }

  /** تنظیم جهت باد */
  public setWindDirection(direction: Vec3): void {
    this.windDirection.copy(direction).normalize();
    this.wind.setDirection(this.windDirection);
  }

  /** تغییر تصادفی جهت باد */
  public randomizeWindDirection(): Vec3 {
    const newDir = this.wind.randomizeDirection();
    this.windDirection.copy(newDir);
    return newDir;
  }

  /** پیش‌اجرای شبیه‌سازی تا پرچم از اولین فریم نمایش در حال اهتزاز طبیعی باشد */
  public warmup(steps = 120, fixedDt = 1 / 120): void {
    for (let i = 0; i < steps; i++) {
      this.update(fixedDt);
    }
  }

  /**
   * جابجایی نقطه اتصال و محور میله پرچم (برای حمل زنده پرچم در دست کاراکتر یا کاشتن در نقطه جدید)
   */
  public setAnchor(topOrigin: Vec3, poleUp: Vec3, poleBaseX: number, poleBaseZ: number): void {
    const dx = topOrigin.x - this.origin.x;
    const dy = topOrigin.y - this.origin.y;
    const dz = topOrigin.z - this.origin.z;
    this.origin.copy(topOrigin);

    const cols = this.segmentsX + 1;
    const rows = this.segmentsY + 1;
    // انتقال نرم ذرات آزاد به نسبت حرکت کاراکتر تا کشش غیرطبیعی ایجاد نشود و اثر باد حرکتی حفظ گردد
    const carryRatio = 0.88;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const p = this.particles[y * cols + x];
        if (p.pinned) {
          const px = topOrigin.x - poleUp.x * (y * this.stepY);
          const py = topOrigin.y - poleUp.y * (y * this.stepY);
          const pz = topOrigin.z - poleUp.z * (y * this.stepY);
          p.position.set(px, py, pz);
          p.previousPosition.set(px, py, pz);
        } else {
          p.position.x += dx * carryRatio;
          p.position.y += dy * carryRatio;
          p.position.z += dz * carryRatio;
          p.previousPosition.x += dx * carryRatio * 0.92;
          p.previousPosition.y += dy * carryRatio * 0.92;
          p.previousPosition.z += dz * carryRatio * 0.92;
        }
      }
    }
    this.collisions.poleX = poleBaseX;
    this.collisions.poleZ = poleBaseZ;
    this.collisions.poleHeight = topOrigin.y + 0.1;
  }

  /**
   * یک گام شبیه‌سازی کامل: نیروهای آیرودینامیک مثلثی، Verlet، قیدها، مهار کشسانی و برخوردها
   */
  public update(dt: number): void {
    const motionMetric = Math.max(this.currentFlagVelocity, this.windStrength * 0.25);
    if (this.optimizer.isBodySleeping() && motionMetric > 0.05) this.optimizer.wake();
    this.optimizer.update(dt, motionMetric);
    if (this.optimizer.isBodySleeping()) return;
    this.simulationTime += dt;
    this.wind.updateDirection(dt);
    this.windDirection.copy(this.wind.direction);

    this.integrator.gravity = this.gravity;
    this.integrator.damping = this.damping;

    const iterations = Math.round(MathUtils.clamp(this.iterationCount, 5, 15));

    // ۱. محاسبه نیروهای واقعی آیرودینامیکی (فشار عمودی + کشش مماسی نسبت به سرعت واقعی هر مثلث)
    this.computeAerodynamicForces(dt);

    // ۲. انتگرال‌گیری Verlet و حل تکراری قیدهای ساختاری، برشی و خمشی
    this.integrator.update(
      this.particles,
      this.constraints,
      this.windForces,
      dt,
      MathUtils.clamp(this.stiffness, 0, 1),
      iterations
    );

    // ۳. جاروب غیرکشسان از سمت میله به بیرون برای حذف کامل حالت کشی و لاستیکی پارچه
    this.enforceInextensibility();

    // ۴. برخورد با میله پرچم و زمین
    this.collisions.resolve(this.particles);
    this.computeFlagVelocity(dt);
    this.syncBuffers();
  }

  /**
   * محاسبه آیرودینامیک مبتنی بر هر مثلث با سرعت نسبی هوا (v_rel = v_wind - v_cloth)
   * این روش هم از شتاب‌گیری غیرطبیعی جلوگیری می‌کند و هم موج‌های طبیعی پارچه را زنده می‌سازد
   */
  private computeAerodynamicForces(dt: number): void {
    for (let i = 0; i < this.windForces.length; i++) {
      this.windForces[i].set(0, 0, 0);
    }

    const invDt = dt > 1e-6 ? 1 / dt : 120;
    // ضرایب آیرودینامیکی کالیبره‌شده برای پارچه پرچم استاندارد (~130 g/m²)
    const liftCoeff = 19.5;
    const skinDragCoeff = 29.0;

    for (let t = 0; t < this.indices.length; t += 3) {
      const i0 = this.indices[t];
      const i1 = this.indices[t + 1];
      const i2 = this.indices[t + 2];

      const p0 = this.particles[i0];
      const p1 = this.particles[i1];
      const p2 = this.particles[i2];

      const ax = p0.position.x, ay = p0.position.y, az = p0.position.z;
      const e1x = p1.position.x - ax, e1y = p1.position.y - ay, e1z = p1.position.z - az;
      const e2x = p2.position.x - ax, e2y = p2.position.y - ay, e2z = p2.position.z - az;

      const cx = e1y * e2z - e1z * e2y;
      const cy = e1z * e2x - e1x * e2z;
      const cz = e1x * e2y - e1y * e2x;

      const area2 = Math.hypot(cx, cy, cz);
      if (area2 < 1e-7) continue;

      const invArea2 = 1 / area2;
      const nx = cx * invArea2, ny = cy * invArea2, nz = cz * invArea2;
      const area = area2 * 0.5;
      const inv3Dt = invDt / 3;

      // مرکز و سرعت لحظه‌ای مثلث
      this.tempCenter.set(
        (ax + p1.position.x + p2.position.x) / 3,
        (ay + p1.position.y + p2.position.y) / 3,
        (az + p1.position.z + p2.position.z) / 3
      );

      const vTriX = (p0.position.x - p0.previousPosition.x + p1.position.x - p1.previousPosition.x + p2.position.x - p2.previousPosition.x) * inv3Dt;
      const vTriY = (p0.position.y - p0.previousPosition.y + p1.position.y - p1.previousPosition.y + p2.position.y - p2.previousPosition.y) * inv3Dt;
      const vTriZ = (p0.position.z - p0.previousPosition.z + p1.position.z - p1.previousPosition.z + p2.position.z - p2.previousPosition.z) * inv3Dt;

      // سرعت جریان هوا در مرکز مثلث و محاسبه سرعت نسبی نسبت به پارچه
      this.wind.getForce(this.simulationTime, this.tempCenter, this.tempWindVel);
      const relX = this.tempWindVel.x - vTriX;
      const relY = this.tempWindVel.y - vTriY;
      const relZ = this.tempWindVel.z - vTriZ;

      const relDotN = relX * nx + relY * ny + relZ * nz;
      const normalForceMag = relDotN * Math.abs(relDotN) * liftCoeff * area;
      const dragFactor = skinDragCoeff * area;

      const fx = (nx * normalForceMag + (relX - nx * relDotN) * dragFactor) / 3;
      const fy = (ny * normalForceMag + (relY - ny * relDotN) * dragFactor) / 3;
      const fz = (nz * normalForceMag + (relZ - nz * relDotN) * dragFactor) / 3;

      if (!p0.pinned) { this.windForces[i0].x += fx; this.windForces[i0].y += fy; this.windForces[i0].z += fz; }
      if (!p1.pinned) { this.windForces[i1].x += fx; this.windForces[i1].y += fy; this.windForces[i1].z += fz; }
      if (!p2.pinned) { this.windForces[i2].x += fx; this.windForces[i2].y += fy; this.windForces[i2].z += fz; }
    }
  }

  /**
   * جاروب جهت‌دار غیرکشسان از ستون متصل به میله به سمت لبه آزاد
   * تا پارچه هرگز بیش از ۱.۵٪ کش نیاید و ظاهر طبیعی پارچه بافته‌شده را حفظ کند
   */
  private enforceInextensibility(): void {
    const cols = this.segmentsX + 1;
    const rows = this.segmentsY + 1;
    const maxStretchX = this.stepX * 1.015;
    const maxStretchY = this.stepY * 1.015;

    for (let y = 0; y < rows; y++) {
      for (let x = 1; x < cols; x++) {
        const left = this.particles[y * cols + (x - 1)];
        const curr = this.particles[y * cols + x];
        const dx = curr.position.x - left.position.x;
        const dy = curr.position.y - left.position.y;
        const dz = curr.position.z - left.position.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist > maxStretchX) {
          const scale = maxStretchX / dist;
          curr.position.x = left.position.x + dx * scale;
          curr.position.y = left.position.y + dy * scale;
          curr.position.z = left.position.z + dz * scale;
        }
      }
    }

    for (let x = 1; x < cols; x++) {
      for (let y = 1; y < rows; y++) {
        const up = this.particles[(y - 1) * cols + x];
        const curr = this.particles[y * cols + x];
        const dx = curr.position.x - up.position.x;
        const dy = curr.position.y - up.position.y;
        const dz = curr.position.z - up.position.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist > maxStretchY) {
          const corr = (dist - maxStretchY) / dist * 0.5;
          up.position.x += dx * corr;
          up.position.y += dy * corr;
          up.position.z += dz * corr;
          curr.position.x -= dx * corr;
          curr.position.y -= dy * corr;
          curr.position.z -= dz * corr;
        }
      }
    }
  }

  /** محاسبه سرعت مؤثر حرکت لبه آزاد پارچه (متر بر ثانیه) برای شبیه‌سازی صدای شلاق پرچم */
  private computeFlagVelocity(dt: number): void {
    if (dt <= 1e-6) {
      return;
    }
    const invDt = 1 / dt;
    let maxSpeed = 0;
    let sumSpeed = 0;
    let freeCount = 0;

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (p.pinned) {
        continue;
      }
      const dx = p.position.x - p.previousPosition.x;
      const dy = p.position.y - p.previousPosition.y;
      const dz = p.position.z - p.previousPosition.z;
      const speed = Math.hypot(dx, dy, dz) * invDt;
      sumSpeed += speed;
      if (speed > maxSpeed) {
        maxSpeed = speed;
      }
      freeCount += 1;
    }

    const avgSpeed = freeCount > 0 ? sumSpeed / freeCount : 0;
    const instantVelocity = avgSpeed * 0.6 + maxSpeed * 0.4;
    this.currentFlagVelocity = MathUtils.lerp(this.currentFlagVelocity, instantVelocity, 0.25);
  }

  /** دریافت سرعت فعلی حرکت پارچه پرچم (متر بر ثانیه) */
  public getFlagVelocity(): number {
    return this.currentFlagVelocity;
  }

  /** همگام‌سازی موقعیت ذرات و محاسبه نرمال‌های نرم رئوس */
  private syncBuffers(): void {
    for (let i = 0; i < this.particles.length; i++) {
      const pos = this.particles[i].position;
      const o = i * 3;
      this.positionData[o] = pos.x; this.positionData[o + 1] = pos.y; this.positionData[o + 2] = pos.z;
    }
    this.normalData.fill(0);

    for (let i = 0; i < this.indices.length; i += 3) {
      const ia = this.indices[i] * 3, ib = this.indices[i + 1] * 3, ic = this.indices[i + 2] * 3;
      const ax = this.positionData[ia], ay = this.positionData[ia + 1], az = this.positionData[ia + 2];
      const e1x = this.positionData[ib] - ax, e1y = this.positionData[ib + 1] - ay, e1z = this.positionData[ib + 2] - az;
      const e2x = this.positionData[ic] - ax, e2y = this.positionData[ic + 1] - ay, e2z = this.positionData[ic + 2] - az;
      const nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
      this.normalData[ia] += nx; this.normalData[ia + 1] += ny; this.normalData[ia + 2] += nz;
      this.normalData[ib] += nx; this.normalData[ib + 1] += ny; this.normalData[ib + 2] += nz;
      this.normalData[ic] += nx; this.normalData[ic + 1] += ny; this.normalData[ic + 2] += nz;
    }

    for (let i = 0; i < this.vertexCount; i++) {
      const o = i * 3;
      const nx = this.normalData[o], ny = this.normalData[o + 1], nz = this.normalData[o + 2];
      const len = Math.hypot(nx, ny, nz);
      if (len > 1e-6) {
        const inv = 1 / len;
        this.normalData[o] = nx * inv; this.normalData[o + 1] = ny * inv; this.normalData[o + 2] = nz * inv;
      } else {
        this.normalData[o] = 0; this.normalData[o + 1] = 0; this.normalData[o + 2] = 1;
      }
    }
  }

  public getPositionData(): Float32Array { return this.positionData; }
  public getNormalData(): Float32Array { return this.normalData; }
  public getUVData(): Float32Array { return this.uvData; }
  public getWeightData(): Float32Array { return this.weightData; }
  public getIndices(): Uint32Array { return this.indices; }
  public getVertexCount(): number { return this.vertexCount; }
  public dispose(): void { this.optimizer.dispose(); }
}
