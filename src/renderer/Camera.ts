import CHARACTER_CONFIG from '@/config/characterConfig';
import { CAMERA_DEFAULTS } from '@/config/constants';
import { Mat4 } from '@/math/Mat4';
import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';

/**
 * حالت عملکرد دوربین: سوم‌شخص (پشت شانه کاراکتر)، اول‌شخص یا پرواز آزاد
 */
export type CameraMode = 'third_person' | 'first_person' | 'free';

/**
 * دوربین سه‌بعدی با سه حالت سوم‌شخص، اول‌شخص و دوربین آزاد (پرواز روی شهر)
 */
export class Camera {
  public readonly position: Vec3;
  public readonly target: Vec3;
  public readonly up: Vec3;

  public fov: number;
  public near: number;
  public far: number;
  public aspect: number;
  public minDistance: number;
  public maxDistance: number;
  public smoothFactor: number;
  public mode: CameraMode = 'third_person';

  private radius: number;
  private targetRadius: number;
  private theta: number;
  private targetTheta: number;
  private phi: number;
  private targetPhi: number;
  private shoulderOffset: number = CHARACTER_CONFIG.CAMERA.SHOULDER_OFFSET;

  private readonly desiredPosition: Vec3;
  private readonly desiredTarget: Vec3;
  private readonly tempRight: Vec3 = new Vec3();
  private readonly tempForward: Vec3 = new Vec3();
  private readonly tempUp: Vec3 = new Vec3();

  public constructor(aspect = 16 / 9) {
    const [px, py, pz] = CAMERA_DEFAULTS.initialPosition;
    const [tx, ty, tz] = CAMERA_DEFAULTS.initialTarget;

    this.position = new Vec3(px, py, pz);
    this.target = new Vec3(tx, ty, tz);
    this.up = Vec3.up();

    this.fov = CAMERA_DEFAULTS.fov;
    this.near = CAMERA_DEFAULTS.near;
    this.far = CAMERA_DEFAULTS.far;
    this.aspect = Math.max(aspect, 0.1);
    this.minDistance = CHARACTER_CONFIG.CAMERA.MIN_DISTANCE;
    this.maxDistance = CAMERA_DEFAULTS.maxDistance;
    this.smoothFactor = CAMERA_DEFAULTS.smoothFactor;

    this.desiredPosition = this.position.clone();
    this.desiredTarget = this.target.clone();

    const offset = this.position.clone().sub(this.target);
    this.radius = MathUtils.clamp(offset.length(), this.minDistance, this.maxDistance);
    this.targetRadius = this.radius;
    this.theta = Math.atan2(offset.x, offset.z);
    this.targetTheta = this.theta;
    this.phi = Math.acos(MathUtils.clamp(offset.y / Math.max(this.radius, 1e-4), -0.99, 0.99));
    this.targetPhi = this.phi;
  }

  /** تنظیم موقعیت اولیه دوربین روی خیابان اصلی رو به میدان پرچم */
  public setStreetView(position: Vec3, lookAtTarget: Vec3): void {
    this.position.copy(position);
    this.desiredPosition.copy(position);
    this.target.copy(lookAtTarget);
    this.desiredTarget.copy(lookAtTarget);

    const offset = this.position.clone().sub(this.target);
    this.radius = MathUtils.clamp(offset.length(), this.minDistance, 30);
    this.targetRadius = this.radius;
    this.theta = Math.atan2(offset.x, offset.z);
    this.targetTheta = this.theta;
    this.phi = Math.acos(MathUtils.clamp(offset.y / Math.max(this.radius, 1e-4), -0.98, 0.98));
    this.targetPhi = this.phi;
  }

  /** قاب سینمایی دوربین برای منوی انتخاب کاراکتر (نمایش تمام‌قد شخصیت رو به پرچم شبانه) */
  public setShowcaseView(charPos: Vec3): void {
    this.mode = 'third_person';
    this.shoulderOffset = 0.0;
    // The profile card occupies the right side; frame the character to its left.
    this.desiredTarget.set(charPos.x + 0.8, charPos.y + 1.05, charPos.z);
    this.target.copy(this.desiredTarget);
    this.targetRadius = 2.85;
    this.radius = 2.85;
    this.targetTheta = 0.08;
    this.theta = 0.08;
    this.targetPhi = 1.44;
    this.phi = 1.44;
    this.update(1);
  }

  /** پیکربندی استاندارد سوم‌شخص پشت شانه کاراکتر پس از خروج از منوی انتخاب */
  public enterCharacterFollow(charPos: Vec3): void {
    this.mode = 'third_person';
    this.shoulderOffset = CHARACTER_CONFIG.CAMERA.SHOULDER_OFFSET;
    this.targetRadius = CHARACTER_CONFIG.CAMERA.DEFAULT_DISTANCE;
    this.targetPhi = 1.28;
    this.desiredTarget.set(charPos.x, charPos.y + 1.48, charPos.z);
  }

  /** تغییر بین دوربین سوم‌شخص و اول‌شخص (کلید C) */
  public toggleFirstThirdPerson(): CameraMode {
    this.mode = this.mode === 'first_person' ? 'third_person' : 'first_person';
    if (this.mode === 'third_person') {
      this.shoulderOffset = CHARACTER_CONFIG.CAMERA.SHOULDER_OFFSET;
      this.targetRadius = MathUtils.clamp(this.targetRadius, this.minDistance, CHARACTER_CONFIG.CAMERA.MAX_DISTANCE);
    }
    return this.mode;
  }

  private savedNonFreeMode: CameraMode = 'third_person';

  /** تغییر بین حالت سوم‌شخص/اول‌شخص و دوربین آزاد (با کلید G) */
  public toggleMode(): CameraMode {
    if (this.mode === 'free') {
      this.mode = this.savedNonFreeMode;
      this.shoulderOffset = CHARACTER_CONFIG.CAMERA.SHOULDER_OFFSET;
      this.targetRadius = CHARACTER_CONFIG.CAMERA.DEFAULT_DISTANCE;
      this.targetPhi = 1.28;
    } else {
      this.savedNonFreeMode = this.mode;
      this.mode = 'free';
      this.desiredPosition.copy(this.position);
      this.desiredTarget.copy(this.target);
    }
    return this.mode;
  }

  /** تنظیم خودکار نسبت تصویر بر اساس ابعاد بوم */
  public setAspect(width: number, height: number): void {
    this.aspect = Math.max(width, 1) / Math.max(height, 1);
  }

  /** چرخش مداری حول کاراکتر در سوم‌شخص یا چرخش نگاه در اول‌شخص و آزاد */
  public orbitAround(target: Vec3, deltaTheta: number, deltaPhi: number): void {
    const minPhi = MathUtils.degToRad(90 - CHARACTER_CONFIG.CAMERA.PITCH_MAX);
    const maxPhi = MathUtils.degToRad(90 - CHARACTER_CONFIG.CAMERA.PITCH_MIN);

    if (this.mode === 'third_person') {
      this.desiredTarget.copy(target);
      this.targetTheta -= deltaTheta;
      this.targetPhi = MathUtils.clamp(this.targetPhi - deltaPhi, Math.max(0.22, minPhi), Math.min(Math.PI * 0.54, maxPhi));
    } else {
      this.targetTheta -= deltaTheta;
      this.targetPhi = MathUtils.clamp(this.targetPhi + deltaPhi, 0.2, Math.PI - 0.2);
    }
  }

  /** جابجایی نقطه هدف/موقعیت دوربین در حالت آزاد (پرواز WASD + Space) */
  public moveFree(forwardInput: number, rightInput: number, upInput: number, speed: number, dt: number): void {
    this.getFlatForward(this.tempForward);
    this.tempRight.crossVectors(this.tempForward, this.up).normalize();

    const step = speed * dt;
    this.desiredPosition.addScaled(this.tempForward, forwardInput * step);
    this.desiredPosition.addScaled(this.tempRight, rightInput * step);
    this.desiredPosition.y = MathUtils.clamp(this.desiredPosition.y + upInput * step, 1.2, 120);
  }

  /** تعقیب نرم کاراکتر در حالت سوم‌شخص (با فاصله افقی از شانه) یا اول‌شخص (ارتفاع چشم) */
  public followCharacter(charPos: Vec3, heightMeters: number): void {
    if (this.mode === 'third_person') {
      this.getFlatForward(this.tempForward);
      this.tempRight.crossVectors(this.tempForward, this.up).normalize();
      this.desiredTarget.set(
        charPos.x + this.tempRight.x * this.shoulderOffset,
        charPos.y + Math.min(heightMeters * 0.84, CHARACTER_CONFIG.CAMERA.DEFAULT_HEIGHT),
        charPos.z + this.tempRight.z * this.shoulderOffset
      );
    } else if (this.mode === 'first_person') {
      this.desiredPosition.set(charPos.x, charPos.y + heightMeters * 0.92, charPos.z);
    }
  }

  /** دریافت بردار افقی جلوی دوربین (برای حرکت WASD و قطب‌نما) */
  public getFlatForward(out: Vec3): Vec3 {
    out.set(-Math.sin(this.theta), 0, -Math.cos(this.theta));
    return out.lengthSquared() > 1e-6 ? out.normalize() : out.set(0, 0, -1);
  }

  /** زاویه جهت نگاه دوربین به رادیان برای نمایش در قطب‌نما (۰ = شمال، -Z) */
  public getHeadingRadians(): number {
    this.getFlatForward(this.tempForward);
    return Math.atan2(this.tempForward.x, -this.tempForward.z);
  }

  /** زوم دوربین با حفظ محدوده مجاز */
  public zoom(delta: number): void {
    if (this.mode === 'third_person') {
      this.targetRadius = MathUtils.clamp(
        this.targetRadius + delta,
        CHARACTER_CONFIG.CAMERA.MIN_DISTANCE,
        CHARACTER_CONFIG.CAMERA.MAX_DISTANCE
      );
    } else if (this.mode === 'free') {
      this.getFlatForward(this.tempForward);
      this.desiredPosition.addScaled(this.tempForward, -delta * 1.2);
    }
  }

  /** جابجایی جانبی (Pan) دوربین */
  public pan(dx: number, dy: number): void {
    this.tempForward.copy(this.target).sub(this.position).normalize();
    this.tempRight.crossVectors(this.tempForward, this.up).normalize();
    this.tempUp.crossVectors(this.tempRight, this.tempForward).normalize();

    const panScale = this.radius * 0.0015;
    this.desiredTarget.addScaled(this.tempRight, -dx * panScale);
    this.desiredTarget.addScaled(this.tempUp, dy * panScale);
    this.desiredTarget.y = Math.max(0.5, this.desiredTarget.y);
  }

  /** تنظیم مستقیم نقطه هدف تعقیب در حالت سوم‌شخص */
  public setFollowTarget(target: Vec3): void {
    if (this.mode === 'third_person') {
      this.desiredTarget.copy(target);
    }
  }

  /** درون‌یابی نرم دوربین در هر فریم */
  public update(dt: number): void {
    const t = MathUtils.clamp(1 - Math.exp(-this.smoothFactor * dt), 0, 1);

    this.theta = MathUtils.lerp(this.theta, this.targetTheta, t);
    this.phi = MathUtils.lerp(this.phi, this.targetPhi, t);
    this.radius = MathUtils.lerp(this.radius, this.targetRadius, t);

    if (this.mode === 'third_person') {
      this.target.lerp(this.desiredTarget, Math.min(1, t * 1.6 + 0.14));
      const sinPhi = Math.sin(this.phi);
      const cosPhi = Math.cos(this.phi);

      this.desiredPosition.set(
        this.target.x + this.radius * sinPhi * Math.sin(this.theta),
        Math.max(0.45, this.target.y + this.radius * cosPhi),
        this.target.z + this.radius * sinPhi * Math.cos(this.theta)
      );
      this.position.lerp(this.desiredPosition, Math.min(1, t * 1.6 + 0.18));
    } else if (this.mode === 'first_person') {
      this.position.lerp(this.desiredPosition, Math.min(1, t * 2.5 + 0.35));
      const sinPhi = Math.sin(this.phi);
      const cosPhi = Math.cos(this.phi);
      this.target.set(
        this.position.x - sinPhi * Math.sin(this.theta) * 10,
        this.position.y - cosPhi * 10,
        this.position.z - sinPhi * Math.cos(this.theta) * 10
      );
    } else {
      this.position.lerp(this.desiredPosition, Math.min(1, t * 1.3 + 0.12));
      const sinPhi = Math.sin(this.phi);
      const cosPhi = Math.cos(this.phi);
      this.target.set(
        this.position.x - sinPhi * Math.sin(this.theta) * 10,
        this.position.y - cosPhi * 10,
        this.position.z - sinPhi * Math.cos(this.theta) * 10
      );
    }
  }

  public getViewMatrix(): Mat4 {
    return Mat4.lookAt(this.position, this.target, this.up);
  }

  public getProjectionMatrix(zeroToOne = true): Mat4 {
    return Mat4.perspective(MathUtils.degToRad(this.fov), this.aspect, this.near, this.far, zeroToOne);
  }
}
