import CHARACTER_CONFIG from '@/config/characterConfig';
import { Quaternion } from '@/math/Quaternion';
import { Vec3 } from '@/math/Vec3';
import { AnimationClip, AnimationLibrary } from '../Animation';
import type { Skeleton } from '../Skeleton';

/**
 * انیمیشن پرش ۴ فازی (مدت ۰.۸ ثانیه، بدون لوپ):
 * ۰.۲ث خم شدن زانو → ۰.۳ث پرتاب به بالا → ۰.۱ث اوج → ۰.۲ث فرود با جذب ضربه در زانوها
 */
export class JumpAnimation {
  public static readonly DURATION = 0.8;

  public static generate(): AnimationClip {
    return AnimationLibrary.getOrCreate('anim:jump', () => {
      const clip = new AnimationClip('jump', JumpAnimation.DURATION, false);
      JumpAnimation.generateKeyframes(clip);
      return clip;
    });
  }

  public static getClip(_skeleton: Skeleton): AnimationClip {
    return JumpAnimation.generate();
  }

  private static generateKeyframes(clip: AnimationClip): void {
    const fps = CHARACTER_CONFIG.ANIMATION.SAMPLE_RATE;
    const steps = Math.round(JumpAnimation.DURATION * fps);

    clip.addEvent(0.2, 'jump_takeoff');
    clip.addEvent(0.62, 'jump_land');

    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * JumpAnimation.DURATION;
      let hipOffsetY = 0;
      let kneeBend = 0.08;
      let hipBend = 0;
      let spineBend = 0;
      let armLift = 0;

      if (t <= 0.2) {
        // فاز ۱: جمع شدن و خم شدن زانوها (۰ تا ۰.۲ ثانیه)
        const k = Math.sin((t / 0.2) * Math.PI * 0.5);
        hipOffsetY = -0.16 * k;
        kneeBend = 0.85 * k;
        hipBend = -0.58 * k;
        spineBend = 0.24 * k;
        armLift = 0.45 * k;
      } else if (t <= 0.5) {
        // فاز ۲: جهش و صعود (۰.۲ تا ۰.۵ ثانیه)
        const k = (t - 0.2) / 0.3;
        hipOffsetY = -0.16 * (1 - k) + 0.06 * k;
        kneeBend = 0.85 * (1 - k) + 0.35 * k;
        hipBend = -0.58 * (1 - k) - 0.32 * k;
        spineBend = 0.24 * (1 - k) - 0.08 * k;
        armLift = 0.45 * (1 - k) - 1.25 * k;
      } else if (t <= 0.6) {
        // فاز ۳: لحظه اوج در هوا (۰.۵ تا ۰.۶ ثانیه)
        hipOffsetY = 0.05;
        kneeBend = 0.48;
        hipBend = -0.4;
        spineBend = -0.05;
        armLift = -1.25;
      } else {
        // فاز ۴: فرود نرم با خم شدن زانوها و بازگشت به حالت ایستاده (۰.۶ تا ۰.۸ ثانیه)
        const k = (t - 0.6) / 0.2;
        const absorb = Math.sin(k * Math.PI);
        hipOffsetY = -0.18 * absorb;
        kneeBend = 0.92 * absorb + 0.06;
        hipBend = -0.62 * absorb;
        spineBend = 0.25 * absorb;
        armLift = -0.2 * (1 - k);
      }

      clip.addKeyframe('Hips', t, {
        position: new Vec3(0, hipOffsetY, 0),
        rotation: Quaternion.fromEuler(spineBend * 0.4, 0, 0),
      });
      clip.addKeyframe('Spine', t, { rotation: Quaternion.fromEuler(spineBend, 0, 0) });
      clip.addKeyframe('LeftUpperLeg', t, { rotation: Quaternion.fromEuler(hipBend, 0, -0.06) });
      clip.addKeyframe('RightUpperLeg', t, { rotation: Quaternion.fromEuler(hipBend * 0.92, 0, 0.06) });
      clip.addKeyframe('LeftLowerLeg', t, { rotation: Quaternion.fromEuler(kneeBend, 0, 0) });
      clip.addKeyframe('RightLowerLeg', t, { rotation: Quaternion.fromEuler(kneeBend * 0.95, 0, 0) });
      clip.addKeyframe('LeftUpperArm', t, { rotation: Quaternion.fromEuler(armLift, 0, 0.28) });
      clip.addKeyframe('RightUpperArm', t, { rotation: Quaternion.fromEuler(armLift, 0, -0.28) });
      clip.addKeyframe('LeftLowerArm', t, { rotation: Quaternion.fromEuler(-0.45, 0, 0) });
      clip.addKeyframe('RightLowerArm', t, { rotation: Quaternion.fromEuler(-0.45, 0, 0) });
    }
  }
}
