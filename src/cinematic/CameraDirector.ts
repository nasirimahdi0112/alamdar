import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import type { Mat4 } from '@/math/Mat4';
import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import type { Camera } from '@/renderer/Camera';
import { CameraRig } from './CameraRig';
import type { CameraShot } from './CameraShot';

/**
 * کارگردان دوربین سینمایی (CameraDirector): کنترل حرکت نرم، تعقیب هدف، چرخش مداری، لرزش و همگام‌سازی با دوربین رندرر
 */
export class CameraDirector {
  public readonly camera: CameraRig;
  public currentShot: CameraShot | null = null;
  public readonly targetPosition: Vec3 = new Vec3(0, 4, 18);
  public readonly targetLookAt: Vec3 = new Vec3(0, 2, 0);
  public targetFOV: number = CINEMATIC_CONFIG.CAMERA.CINEMATIC_FOV;
  public transitionProgress = 1;
  public isTransitioning = false;

  private readonly currentLookAt: Vec3 = new Vec3(0, 2, 0);
  private positionSmooth = 0.14;
  private lookSmooth = 0.16;
  private fovSmooth = 0.12;

  // حالت‌های اختیاری دنبال‌کردن و چرخش مداری آزاد
  private followTarget: Vec3 | null = null;
  private followOffset: Vec3 | null = null;
  private orbitCenter: Vec3 | null = null;
  private orbitRadius = 10;
  private orbitSpeed = 0.35;
  private orbitAngle = 0;

  public constructor(camera?: CameraRig) {
    this.camera = camera ?? new CameraRig();
  }

  /** تنظیم نمای جدید سینمایی (با برش فوری یا حرکت نرم بر اساس نوع ترنزیشن) */
  public setShot(shot: CameraShot, snapImmediately = true): void {
    this.currentShot = shot;
    this.followTarget = null;
    this.orbitCenter = null;

    shot.init();
    const startPos = shot.getCameraPosition();
    const startLook = shot.getCameraLookAt();
    const startFov = shot.getCameraFOV();

    this.targetPosition.copy(startPos);
    this.targetLookAt.copy(startLook);
    this.targetFOV = startFov;

    if (snapImmediately) {
      this.camera.setPosition(startPos);
      this.currentLookAt.copy(startLook);
      this.camera.lookAt(startLook);
      this.camera.setFOV(startFov);
      this.transitionProgress = 1;
      this.isTransitioning = false;
    } else {
      this.transitionProgress = 0;
      this.isTransitioning = true;
    }

    if (shot.shakeIntensity > 0) {
      this.shake(shot.shakeIntensity, shot.duration);
    } else {
      this.camera.stopShake();
    }
  }

  /** به‌روزرسانی نرم دوربین سینمایی در هر فریم */
  public update(dt: number): void {
    const safeDt = Math.max(dt, 1 / 240);

    if (this.currentShot) {
      this.currentShot.update(safeDt);
      this.targetPosition.copy(this.currentShot.getCameraPosition());
      this.targetLookAt.copy(this.currentShot.getCameraLookAt());
      this.targetFOV = this.currentShot.getCameraFOV();
    } else if (this.orbitCenter) {
      this.orbitAngle += this.orbitSpeed * safeDt;
      this.targetPosition.set(
        this.orbitCenter.x + Math.sin(this.orbitAngle) * this.orbitRadius,
        this.orbitCenter.y + 4.5,
        this.orbitCenter.z + Math.cos(this.orbitAngle) * this.orbitRadius
      );
      this.targetLookAt.copy(this.orbitCenter);
    } else if (this.followTarget && this.followOffset) {
      this.targetPosition.copy(this.followTarget).add(this.followOffset);
      this.targetLookAt.copy(this.followTarget);
    }

    if (this.isTransitioning) {
      this.transitionProgress = Math.min(1, this.transitionProgress + safeDt * 1.6);
      if (this.transitionProgress >= 1) this.isTransitioning = false;
    }

    const posAlpha = MathUtils.clamp(1 - Math.exp(-this.positionSmooth * 60 * safeDt), 0.02, 1);
    const lookAlpha = MathUtils.clamp(1 - Math.exp(-this.lookSmooth * 60 * safeDt), 0.02, 1);
    const fovAlpha = MathUtils.clamp(1 - Math.exp(-this.fovSmooth * 60 * safeDt), 0.02, 1);

    this.camera.setSmoothFactor(this.positionSmooth);
    this.camera.setTargetPosition(this.targetPosition);
    this.camera.setTargetFOV(MathUtils.lerp(this.camera.getFOV(), this.targetFOV, fovAlpha));
    this.currentLookAt.lerp(this.targetLookAt, Math.max(posAlpha, lookAlpha));
    this.camera.lookAt(this.currentLookAt);
    this.camera.update(safeDt);
  }

  /** انتقال موقعیت و زاویه دوربین سینمایی به دوربین اصلی موتور برای رندر فریم */
  public applyToRendererCamera(rendererCamera: Camera): void {
    const pos = this.camera.getPosition();
    const look = this.camera.getLookAtPoint();
    rendererCamera.position.copy(pos);
    rendererCamera.target.copy(look);
    rendererCamera.fov = this.camera.getFOV();
  }

  public lookAt(target: Vec3, smooth = 0.14): void {
    this.targetLookAt.copy(target);
    this.lookSmooth = MathUtils.clamp(smooth, 0.01, 1);
  }

  public moveTo(position: Vec3, smooth = 0.12): void {
    this.targetPosition.copy(position);
    this.positionSmooth = MathUtils.clamp(smooth, 0.01, 1);
  }

  public setFOV(fov: number, smooth = 0.12): void {
    this.targetFOV = MathUtils.clamp(fov, 18, 110);
    this.fovSmooth = MathUtils.clamp(smooth, 0.01, 1);
  }

  public follow(target: Vec3, offset: Vec3): void {
    this.currentShot = null;
    this.orbitCenter = null;
    this.followTarget = target;
    this.followOffset = offset.clone();
  }

  public orbit(center: Vec3, radius: number, speed: number): void {
    this.currentShot = null;
    this.followTarget = null;
    this.orbitCenter = center.clone();
    this.orbitRadius = Math.max(1.5, radius);
    this.orbitSpeed = speed;
  }

  public shake(intensity: number, duration: number): void {
    this.camera.shake(intensity, duration);
  }

  public getCamera(): CameraRig {
    return this.camera;
  }

  public getViewMatrix(): Mat4 {
    return this.camera.getViewMatrix();
  }

  public getProjectionMatrix(): Mat4 {
    return this.camera.getProjectionMatrix();
  }

  public dispose(): void {
    this.currentShot = null;
    this.followTarget = null;
    this.followOffset = null;
    this.orbitCenter = null;
    this.camera.dispose();
  }
}
