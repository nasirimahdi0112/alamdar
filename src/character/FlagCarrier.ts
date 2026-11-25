import CHARACTER_CONFIG from '@/config/characterConfig';
import type { Flag } from '@/entities/Flag';
import { MathUtils } from '@/math/MathUtils';
import { Quaternion } from '@/math/Quaternion';
import { Vec3 } from '@/math/Vec3';
import type { Character } from './Character';

/**
 * مدیر تعامل کاراکتر با پرچم ایران: اتصال میله به دست راست، اثر نیروی باد، خستگی و همگام‌سازی فیزیک پارچه
 */
export class FlagCarrier {
  private readonly character: Character;
  private fatigue = 0;
  private windLeanX = 0;
  private windLeanZ = 0;
  private windSpeedPenalty = 1.0;
  private readonly tempGripPos: Vec3 = new Vec3();
  private readonly tempBasePos: Vec3 = new Vec3();

  public constructor(character: Character) {
    this.character = character;
  }

  /** اتصال پرچم به دست راست کاراکتر و فعال‌سازی لایه انیمیشن حمل پرچم */
  public pickUpFlag(flag: Flag): void {
    this.character.carriedFlag = flag;
    this.character.isCarryingFlag = true;
    this.fatigue = 0;
    flag.setCarried(true);

    const carryClip = this.character.clips.get('flag_carry') ?? null;
    this.character.animationPlayer.setUpperBodyOverlay(carryClip, true);
  }

  /** جدا کردن پرچم از دست کاراکتر و کاشتن آن روی زمین در نقطه فعلی */
  public dropFlag(): void {
    const flag = this.character.carriedFlag;
    if (flag) {
      const fwd = this.character.getForward();
      const dropPos = new Vec3(
        this.character.position.x + fwd.x * 0.85,
        0,
        this.character.position.z + fwd.z * 0.85
      );
      flag.setCarried(false);
      flag.setPlantedPosition(dropPos);
    }
    this.character.carriedFlag = null;
    this.character.isCarryingFlag = false;
    this.fatigue = 0;
    this.windSpeedPenalty = 1.0;
    this.character.animationPlayer.setUpperBodyOverlay(null, false);
  }

  /** محاسبه نیروی باد روی پرچم و انتقال اثر آن به تعادل و سرعت کاراکتر */
  public calculateWindEffect(windVector: Vec3, windStrength: number): void {
    const carryStrength = this.character.stats.getFlagCarryStrength();
    const skatePenalty = this.character.type === 'yousef' ? 1.25 : 1.0;
    const windLoad = (windStrength / 10) * CHARACTER_CONFIG.FLAG_CARRY.WIND_EFFECT_ON_CHARACTER * skatePenalty / carryStrength;

    const cosY = Math.cos(-this.character.rotation);
    const sinY = Math.sin(-this.character.rotation);
    const localWx = windVector.x * cosY - windVector.z * sinY;
    const localWz = windVector.x * sinY + windVector.z * cosY;

    this.windLeanZ = MathUtils.clamp(-localWx * windLoad * 0.9, -0.28, 0.28);
    this.windLeanX = MathUtils.clamp(localWz * windLoad * 0.9, -0.25, 0.25);

    // در باد شدید سرعت کاراکتر کمی کاهش می‌یابد
    this.windSpeedPenalty = MathUtils.clamp(1.0 - windLoad * 0.55, 0.62, 1.0);
  }

  /** دریافت ضریب سرعت ناشی از باد هنگام حمل پرچم */
  public getWindSpeedFactor(): number {
    return this.character.isCarryingFlag ? this.windSpeedPenalty : 1.0;
  }

  /** موقعیت دقیق دست راست کاراکتر در فضای جهانی */
  public getFlagPosition(): Vec3 {
    const handPos = this.character.getRightHandWorldPosition();
    const off = CHARACTER_CONFIG.FLAG_CARRY.POLE_ATTACH_OFFSET;
    const c = Math.cos(this.character.rotation);
    const s = Math.sin(this.character.rotation);
    return this.tempGripPos.set(
      handPos.x + off.x * 0.25 * c,
      handPos.y + off.y * 0.2 - this.fatigue * 0.24,
      handPos.z - off.x * 0.25 * s
    );
  }

  /**
   * به‌روزرسانی موقعیت میله پرچم متصل به دست راست، اعمال خمیدگی باد/خستگی روی اسکلت و سکندری در خستگی شدید
   */
  public update(dt: number): void {
    const flag = this.character.carriedFlag;
    if (!this.character.isCarryingFlag || !flag) return;

    const strengthFactor = this.character.stats.getFlagCarryStrength();
    const moving = Math.hypot(this.character.velocity.x, this.character.velocity.z) > 0.4;
    const fatigueStep = CHARACTER_CONFIG.FLAG_CARRY.FATIGUE_RATE * (moving ? 1.35 : 0.45) / strengthFactor;
    this.fatigue = MathUtils.clamp(this.fatigue + fatigueStep * dt, 0, 1);

    // اعمال خمیدگی باد و سنگینی پرچم روی ستون فقرات و بازوی راست
    const spine = this.character.skeleton.getBone('Spine');
    if (spine) {
      const leanQ = Quaternion.fromEuler(this.windLeanX + this.fatigue * 0.14, 0, this.windLeanZ);
      spine.localRotation.multiply(leanQ).normalize();
    }

    // اگر خستگی بسیار زیاد و استامینا کم شد، انیمیشن سکندری خوردن فعال شود
    if (this.fatigue > 0.92 && this.character.stamina < 12 && this.character.state !== 'stumbling') {
      this.character.state = 'stumbling';
      this.character.playAnimation('stumble', 0.12, 1.0);
      this.character.physics.triggerImpulse(0.7, 1);
      this.fatigue = 0.55;
    }

    // محاسبه پایه و زاویه میله پرچم (۱۵ درجه نسبت به عمود + اثر باد و خستگی)
    const handWorld = this.getFlagPosition();
    const baseTiltRad = MathUtils.degToRad(CHARACTER_CONFIG.FLAG_CARRY.POLE_ANGLE) + this.fatigue * 0.16;
    const poleTiltX = baseTiltRad + this.windLeanX * 0.7;
    const poleTiltZ = this.windLeanZ * 0.7;

    // پایین میله حدود ۱.۰۵ متر زیر دست راست کاراکتر قرار می‌گیرد تا بالای پرچم به زیبایی در آسمان برافراشته شود
    const fwd = this.character.getForward();
    const right = this.character.getRight();
    this.tempBasePos.set(
      handWorld.x - fwd.x * Math.sin(poleTiltX) * 0.95 - right.x * Math.sin(poleTiltZ) * 0.6,
      Math.max(0.18, handWorld.y - 1.05),
      handWorld.z - fwd.z * Math.sin(poleTiltX) * 0.95 - right.z * Math.sin(poleTiltZ) * 0.6
    );

    flag.setCarriedTransform(this.tempBasePos, this.character.rotation, poleTiltX, poleTiltZ);
  }
}
