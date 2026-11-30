import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import { Mat4 } from '@/math/Mat4';
import { MathUtils } from '@/math/MathUtils';
import { Quaternion } from '@/math/Quaternion';
import { Vec3 } from '@/math/Vec3';

/**
 * ریگ فیزیکی دوربین سینمایی: مدیریت موقعیت، چرخش کواترنیونی، FOV، سرعت حرکت و لرزش طبیعی
 */
export class CameraRig {
  public readonly position: Vec3 = new Vec3(0, 4, 18);
  public readonly rotation: Quaternion = new Quaternion();
  public fov: number = CINEMATIC_CONFIG.CAMERA.CINEMATIC_FOV;
  public nearPlane: number = CINEMATIC_CONFIG.CAMERA.NEAR_PLANE;
  public farPlane: number = CINEMATIC_CONFIG.CAMERA.FAR_PLANE;
  public aspect: number = 16 / 9;

  public readonly velocity: Vec3 = new Vec3();
  public readonly angularVelocity: Vec3 = new Vec3();
  public readonly targetPosition: Vec3 = new Vec3(0, 4, 18);
  public readonly targetRotation: Quaternion = new Quaternion();
  public targetFOV: number = CINEMATIC_CONFIG.CAMERA.CINEMATIC_FOV;

  public readonly shakeOffset: Vec3 = new Vec3();
  public shakeIntensity = 0;

  private readonly lookAtPoint: Vec3 = new Vec3(0, 2, 0);
  private readonly prevPosition: Vec3 = new Vec3(0, 4, 18);
  private readonly viewMatrix: Mat4 = Mat4.identity();
  private readonly projectionMatrix: Mat4 = Mat4.identity();
  private readonly forwardVec: Vec3 = new Vec3(0, 0, -1);
  private readonly rightVec: Vec3 = new Vec3(1, 0, 0);
  private readonly upVec: Vec3 = new Vec3(0, 1, 0);

  private shakeDuration = 0;
  private shakeElapsed = 0;
  private shakeSeed = 0;
  private smoothFactor: number = CINEMATIC_CONFIG.CAMERA.SMOOTH_FACTOR;

  public constructor(aspect = 16 / 9) {
    this.aspect = Math.max(0.1, aspect);
    this.lookAt(this.lookAtPoint);
    this.rebuildMatrices();
  }

  /** تنظیم نسبت تصویر بر اساس ابعاد بوم */
  public setAspect(width: number, height: number): void {
    this.aspect = Math.max(width, 1) / Math.max(height, 1);
    this.rebuildMatrices();
  }

  /** تنظیم ضریب نرمی حرکت ریگ */
  public setSmoothFactor(smooth: number): void {
    this.smoothFactor = MathUtils.clamp(smooth, 0.01, 1.0);
  }

  // حالت Verlet-like برای هم‌ترازی با فیزیک پرچم
  private verletPrev = new Vec3(0, 4, 18);
  private dampingVerlet = 0.965;
  private maxExcursion = 28.0;
  private stiffness = 0.92;

  /** به‌روزرسانی فیزیکی هم‌تراز پرچم: Verlet + enforceInextensibility + ۱۲ iteration-like smoothing */
  public update(dt: number): void {
    const safeDt = Math.max(dt, 1 / 240);
    this.prevPosition.copy(this.position);

    // Verlet-style spring به سمت targetPosition – مشابه ClothSimulation.enforceInextensibility
    // v = (pos - prev) * dampingVerlet^(dt*60)
    const stepDamping = Math.pow(this.dampingVerlet, safeDt * 60);
    const vx = (this.position.x - this.verletPrev.x) * stepDamping;
    const vy = (this.position.y - this.verletPrev.y) * stepDamping;
    const vz = (this.position.z - this.verletPrev.z) * stepDamping;

    // لایه دوم lerp کلاسیک برای پایداری + فنر Verlet
    const alpha = MathUtils.clamp(1 - Math.exp(-this.smoothFactor * 60 * safeDt), 0.01, 1);
    // force spring factor مشابه stiffness حل قیدهای پرچم (0.92، 14 iter)
    const springFactor = this.stiffness * alpha;

    this.verletPrev.copy(this.position);
    this.position.x += vx * 0.22 + (this.targetPosition.x - this.position.x) * springFactor;
    this.position.y += vy * 0.22 + (this.targetPosition.y - this.position.y) * springFactor;
    this.position.z += vz * 0.22 + (this.targetPosition.z - this.position.z) * springFactor;

    // enforceInextensibility دوربین: سقف جهش از target به اندازه maxExcursion * 1.015 (مثل پارچه)
    const dx = this.position.x - this.targetPosition.x;
    const dy = this.position.y - this.targetPosition.y;
    const dz = this.position.z - this.targetPosition.z;
    const dist = Math.hypot(dx, dy, dz);
    const maxStretch = this.maxExcursion * 1.015;
    if (dist > maxStretch) {
      const s = maxStretch / dist;
      this.position.set(this.targetPosition.x + dx * s, this.targetPosition.y + dy * s, this.targetPosition.z + dz * s);
    }

    this.rotation.slerp(this.targetRotation, alpha);
    this.fov = MathUtils.lerp(this.fov, this.targetFOV, alpha);

    // محاسبه سرعت خطی دوربین برای افکت محو حرکتی (MotionBlur)
    this.velocity
      .copy(this.position)
      .sub(this.prevPosition)
      .scale(1 / safeDt);

    // به‌روزرسانی لرزش دوربین با نوسان ترکیبی شبه‌پرلین
    if (this.shakeIntensity > 0.001 && this.shakeDuration > 0) {
      this.shakeElapsed += safeDt;
      if (this.shakeElapsed >= this.shakeDuration) {
        this.stopShake();
      } else {
        const decay = 1 - this.shakeElapsed / this.shakeDuration;
        const amp = this.shakeIntensity * decay * decay;
        const t = (this.shakeElapsed + this.shakeSeed) * 28;
        this.shakeOffset.set(
          (Math.sin(t * 1.17) + Math.cos(t * 2.43) * 0.5) * amp,
          (Math.cos(t * 1.53) + Math.sin(t * 2.91) * 0.5) * amp * 0.85,
          Math.sin(t * 1.89) * amp * 0.45
        );
      }
    } else {
      this.shakeOffset.set(0, 0, 0);
    }

    this.rebuildMatrices();
  }

  public setDampingVerlet(d: number): void {
    this.dampingVerlet = MathUtils.clamp(d, 0.88, 0.992);
  }

  public setMaxExcursion(m: number): void {
    this.maxExcursion = Math.max(2, m);
  }

  /** تنظیم فوری موقعیت دوربین بدون پرش سرعت */
  public setPosition(pos: Vec3): void {
    this.position.copy(pos);
    this.targetPosition.copy(pos);
    this.prevPosition.copy(pos);
    this.verletPrev.copy(pos);
    this.rebuildMatrices();
  }

  /** تنظیم موقعیت هدف برای درون‌یابی نرم */
  public setTargetPosition(pos: Vec3): void {
    this.targetPosition.copy(pos);
  }

  /** تنظیم فوری چرخش کواترنیونی */
  public setRotation(rot: Quaternion): void {
    this.rotation.x = rot.x;
    this.rotation.y = rot.y;
    this.rotation.z = rot.z;
    this.rotation.w = rot.w;
    this.rotation.normalize();
    this.targetRotation.x = this.rotation.x;
    this.targetRotation.y = this.rotation.y;
    this.targetRotation.z = this.rotation.z;
    this.targetRotation.w = this.rotation.w;
    this.rebuildMatrices();
  }

  /** تنظیم فوری میدان دید (FOV) */
  public setFOV(fov: number): void {
    const clamped = MathUtils.clamp(fov, 18, 110);
    this.fov = clamped;
    this.targetFOV = clamped;
    this.rebuildMatrices();
  }

  /** تنظیم میدان دید هدف برای زوم نرم */
  public setTargetFOV(fov: number): void {
    this.targetFOV = MathUtils.clamp(fov, 18, 110);
  }

  public getPosition(): Vec3 {
    return this.position.clone().add(this.shakeOffset);
  }

  public getLookAtPoint(): Vec3 {
    return this.lookAtPoint.clone();
  }

  public getRotation(): Quaternion {
    return new Quaternion(this.rotation.x, this.rotation.y, this.rotation.z, this.rotation.w);
  }

  public getFOV(): number {
    return this.fov;
  }

  public getForward(): Vec3 {
    return this.forwardVec.clone();
  }

  public getRight(): Vec3 {
    return this.rightVec.clone();
  }

  public getUp(): Vec3 {
    return this.upVec.clone();
  }

  public getViewMatrix(): Mat4 {
    return this.viewMatrix;
  }

  public getProjectionMatrix(zeroToOne = true): Mat4 {
    return Mat4.perspective(
      MathUtils.degToRad(this.fov),
      this.aspect,
      this.nearPlane,
      this.farPlane,
      zeroToOne
    );
  }

  /** چرخش دوربین به سمت نقطه هدف در فضای سه‌بعدی */
  public lookAt(target: Vec3): void {
    this.lookAtPoint.copy(target);
    const dir = target.clone().sub(this.position);
    const horiz = Math.hypot(dir.x, dir.z);
    if (dir.lengthSquared() < 1e-6) return;
    const yaw = Math.atan2(-dir.x, -dir.z);
    const pitch = Math.atan2(dir.y, Math.max(horiz, 1e-5));
    const q = Quaternion.fromEuler(pitch, yaw, 0).normalize();
    this.targetRotation.x = q.x;
    this.targetRotation.y = q.y;
    this.targetRotation.z = q.z;
    this.targetRotation.w = q.w;
    this.rebuildMatrices();
  }

  /** شروع لرزش سینمایی دوربین (برای انفجار یا حرکات دراماتیک) */
  public shake(intensity: number, duration: number): void {
    this.shakeIntensity = Math.max(0, intensity);
    this.shakeDuration = Math.max(0.05, duration);
    this.shakeElapsed = 0;
    this.shakeSeed = Math.random() * 100;
  }

  /** توقف فوری لرزش دوربین */
  public stopShake(): void {
    this.shakeIntensity = 0;
    this.shakeDuration = 0;
    this.shakeElapsed = 0;
    this.shakeOffset.set(0, 0, 0);
  }

  /** محاسبه مجدد بردارهای جهت و ماتریس‌های دید/پرسپکتیو */
  private rebuildMatrices(): void {
    const eye = this.position.clone().add(this.shakeOffset);
    const target = this.lookAtPoint.clone().add(this.shakeOffset);
    const worldUp = Vec3.up();

    this.forwardVec.copy(target).sub(eye);
    if (this.forwardVec.lengthSquared() < 1e-6) {
      this.forwardVec.set(0, 0, -1);
    } else {
      this.forwardVec.normalize();
    }

    this.rightVec.crossVectors(this.forwardVec, worldUp);
    if (this.rightVec.lengthSquared() < 1e-6) {
      this.rightVec.set(1, 0, 0);
    } else {
      this.rightVec.normalize();
    }
    this.upVec.crossVectors(this.rightVec, this.forwardVec).normalize();

    const view = Mat4.lookAt(eye, target, worldUp);
    this.viewMatrix.data.set(view.data);

    const proj = Mat4.perspective(
      MathUtils.degToRad(this.fov),
      this.aspect,
      this.nearPlane,
      this.farPlane,
      true
    );
    this.projectionMatrix.data.set(proj.data);
  }

  public dispose(): void {
    this.stopShake();
  }
}
