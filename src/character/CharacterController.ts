import CHARACTER_CONFIG from '@/config/characterConfig';
import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import type { Camera } from '@/renderer/Camera';
import type { Character } from './Character';
import type { CharacterInputData } from './types';

/**
 * کنترل‌کننده حرکت کاراکتر با ورودی WASD، Shift (دویدن)، Ctrl (دو سرعت با مصرف استامینا)،
 * Space (پرش و جاذبه)، چرخش نرم کاراکتر، و تشخیص برخورد AABB با لغزش روی دیوارهای شهر
 */
export class CharacterController {
  private character: Character;
  private readonly camera: Camera;
  private readonly tempForward: Vec3 = new Vec3();
  private readonly tempRight: Vec3 = new Vec3();
  private readonly tempMoveDir: Vec3 = new Vec3();
  private readonly tempCandidate: Vec3 = new Vec3();
  private sprintExhausted = false;
  private onLandCallback: ((pos: Vec3) => void) | null = null;

  public constructor(character: Character, camera: Camera) {
    this.character = character;
    this.camera = camera;
  }

  /** تغییر کاراکتر تحت کنترل (پس از سوییچ شخصیت) */
  public setCharacter(character: Character): void {
    this.character = character;
    this.sprintExhausted = false;
  }

  /** ثبت شنونده لحظه فرود روی زمین برای پخش صدای فرود */
  public setOnLandCallback(cb: (pos: Vec3) => void): void {
    this.onLandCallback = cb;
  }

  /**
   * اجرای کامل الگوریتم حرکت، مدیریت استامینا، چرخش به سمت مسیر، برخورد با ساختمان‌ها و جاذبه
   */
  public update(dt: number, input: CharacterInputData): void {
    const c = this.character;
    const mov = CHARACTER_CONFIG.MOVEMENT;

    // ۱. محاسبه جهت حرکت افقی نسبت به دوربین
    this.camera.getFlatForward(this.tempForward);
    this.tempRight.crossVectors(this.tempForward, this.camera.up).normalize();
    this.tempMoveDir.set(0, 0, 0);

    if (input.canMove) {
      this.tempMoveDir.addScaled(this.tempForward, input.forward);
      this.tempMoveDir.addScaled(this.tempRight, input.right);
    }

    const hasMoveInput = this.tempMoveDir.lengthSquared() > 1e-4;
    if (hasMoveInput) {
      this.tempMoveDir.normalize();
    }

    // ۲. مدیریت استامینا و تعیین سرعت هدف (walk / run / sprint + ضریب حمل پرچم + آمار کاراکتر)
    if (c.stamina <= 0.6) {
      this.sprintExhausted = true;
    } else if (c.stamina >= 18) {
      this.sprintExhausted = false;
    }

    const wantsSprint = hasMoveInput && input.sprint && !this.sprintExhausted && !c.isCarryingFlag;
    const wantsRun = hasMoveInput && (input.run || (input.sprint && c.isCarryingFlag));

    let baseSpeed = 0;
    if (hasMoveInput) {
      if (wantsSprint && c.useStamina(20.0 * c.weatherFatigueRate * dt)) {
        baseSpeed = mov.SPRINT_SPEED;
      } else if (wantsRun) {
        if (c.isCarryingFlag || c.weatherFatigueRate > 1.2) {
          c.useStamina(5.0 * c.weatherFatigueRate * dt);
        }
        baseSpeed = mov.RUN_SPEED;
      } else {
        baseSpeed = mov.WALK_SPEED;
        c.recoverStamina((3.0 / c.weatherFatigueRate) * dt);
      }
    } else {
      c.recoverStamina(10.0 * dt);
    }

    let targetSpeed = c.stats.getMovementSpeed(baseSpeed) * c.weatherSpeedMultiplier;
    if (c.isCarryingFlag) {
      targetSpeed *= mov.FLAG_CARRY_SPEED_FACTOR * c.flagCarrier.getWindSpeedFactor();
    }
    if (c.state === 'stumbling') {
      targetSpeed *= 0.35;
    }

    // ۳. درون‌یابی شتاب و کاهش سرعت افقی (با اثر لغزندگی روی سطوح خیس و برفی)
    const targetVx = hasMoveInput ? this.tempMoveDir.x * targetSpeed : 0;
    const targetVz = hasMoveInput ? this.tempMoveDir.z * targetSpeed : 0;
    const slipScale = 1.0 - c.weatherSlipFactor * 0.62;
    const accelRate = (hasMoveInput ? mov.ACCELERATION : mov.DECELERATION) * slipScale;
    const blend = MathUtils.clamp(accelRate * dt, 0, 1);

    c.velocity.x = MathUtils.lerp(c.velocity.x, targetVx, blend);
    c.velocity.z = MathUtils.lerp(c.velocity.z, targetVz, blend);

    // ۴. چرخش نرم کاراکتر رو به جهت حرکت
    if (hasMoveInput) {
      const targetYaw = Math.atan2(this.tempMoveDir.x, this.tempMoveDir.z);
      let diff = targetYaw - c.rotation;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      c.rotation += diff * MathUtils.clamp(mov.TURN_SPEED * dt, 0, 1);
    }

    // ۵. پرش عمودی و اعمال جاذبه
    if (input.canMove && input.jumpPressed && c.onGround) {
      c.jump(mov.JUMP_VELOCITY);
    }

    const wasInAir = !c.onGround;
    if (!c.onGround || c.velocity.y > 0) {
      c.velocity.y += mov.GRAVITY * dt;
      c.position.y += c.velocity.y * dt;
      if (c.position.y <= 0) {
        c.position.y = 0;
        c.velocity.y = 0;
        c.onGround = true;
        if (wasInAir && this.onLandCallback) {
          this.onLandCallback(c.position);
        }
      }
    }

    // ۶. اعمال جابجایی افقی با تشخیص برخورد محور X و Z به‌صورت مجزا برای لغزش نرم روی دیوار ساختمان‌ها
    const dx = c.velocity.x * dt;
    const dz = c.velocity.z * dt;
    const check = input.collisionCheck;
    const radius = 0.55;

    this.tempCandidate.set(c.position.x + dx, c.position.y + 1.0, c.position.z);
    if (!check || !check(this.tempCandidate, radius)) {
      c.position.x = MathUtils.clamp(c.position.x + dx, -236, 236);
    } else {
      c.velocity.x = 0;
    }

    this.tempCandidate.set(c.position.x, c.position.y + 1.0, c.position.z + dz);
    if (!check || !check(this.tempCandidate, radius)) {
      c.position.z = MathUtils.clamp(c.position.z + dz, -236, 236);
    } else {
      c.velocity.z = 0;
    }
  }
}
