import CHARACTER_CONFIG from '@/config/characterConfig';
import { Quaternion } from '@/math/Quaternion';
import { Vec3 } from '@/math/Vec3';
import { AnimationClip, AnimationLibrary } from '../Animation';
import type { Skeleton } from '../Skeleton';

/**
 * انیمیشن راه رفتن طبیعی (مدت ۱ ثانیه، ۱۲۰ گام در دقیقه، لوپ):
 * نوسان مخالف بازوها و پاها، چرخش لگن، بالا و پایین رفتن سر و خمش زانوها
 */
export class WalkAnimation {
  public static readonly DURATION = 1.0;

  public static generate(variant: 'normal' | 'cane' | 'skate' = 'normal'): AnimationClip {
    return AnimationLibrary.getOrCreate(`anim:walk:${variant}`, () => {
      const clip = new AnimationClip(`walk_${variant}`, WalkAnimation.DURATION, true);
      WalkAnimation.generateKeyframes(clip, variant);
      return clip;
    });
  }

  public static getClip(_skeleton: Skeleton, variant: 'normal' | 'cane' | 'skate' = 'normal'): AnimationClip {
    return WalkAnimation.generate(variant);
  }

  private static generateKeyframes(clip: AnimationClip, variant: 'normal' | 'cane' | 'skate'): void {
    const fps = CHARACTER_CONFIG.ANIMATION.SAMPLE_RATE;
    const steps = Math.round(WalkAnimation.DURATION * fps);
    const strideAmp = variant === 'cane' ? 0.34 : variant === 'skate' ? 0.42 : 0.48;
    const armAmp = variant === 'cane' ? 0.28 : 0.44;

    // رویدادهای برخورد پا با زمین برای تولید صدای قدم
    clip.addEvent(0.25, 'footstep_left');
    clip.addEvent(0.75, 'footstep_right');

    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * WalkAnimation.DURATION;
      const p = (i / steps) * Math.PI * 2;

      const sinP = Math.sin(p);
      const bob = Math.abs(Math.sin(p)) * (variant === 'skate' ? 0.015 : 0.042);

      // حرکت عمودی و چرخش لگن
      clip.addKeyframe('Hips', t, {
        position: new Vec3(sinP * 0.02, bob - 0.02, 0),
        rotation: Quaternion.fromEuler(0.03, sinP * 0.09, sinP * 0.045),
      });

      // چرخش معکوس بالاتنه و قفسه سینه برای تعادل
      clip.addKeyframe('Spine', t, {
        rotation: Quaternion.fromEuler(0.05, -sinP * 0.06, -sinP * 0.02),
      });
      clip.addKeyframe('Chest', t, {
        rotation: Quaternion.fromEuler(0.03, -sinP * 0.08, 0),
      });
      clip.addKeyframe('Head', t, {
        rotation: Quaternion.fromEuler(-0.04 + Math.cos(p * 2) * 0.025, sinP * 0.04, 0),
      });

      // پاها: چرخه کامل گام‌برداری + خم شدن زانو هنگام بالا آمدن پا
      const leftHip = sinP * strideAmp;
      const rightHip = -sinP * strideAmp;
      const leftKnee = Math.max(0, -Math.cos(p)) * (variant === 'skate' ? 0.42 : 0.65) + 0.06;
      const rightKnee = Math.max(0, Math.cos(p)) * (variant === 'skate' ? 0.42 : 0.65) + 0.06;
      const skateRoll = variant === 'skate' ? sinP * 0.14 : 0;

      clip.addKeyframe('LeftUpperLeg', t, { rotation: Quaternion.fromEuler(leftHip, 0, -skateRoll) });
      clip.addKeyframe('LeftLowerLeg', t, { rotation: Quaternion.fromEuler(leftKnee, 0, 0) });
      clip.addKeyframe('LeftFoot', t, { rotation: Quaternion.fromEuler(-leftHip * 0.35 - leftKnee * 0.2, 0, 0) });

      clip.addKeyframe('RightUpperLeg', t, { rotation: Quaternion.fromEuler(rightHip, 0, skateRoll) });
      clip.addKeyframe('RightLowerLeg', t, { rotation: Quaternion.fromEuler(rightKnee, 0, 0) });
      clip.addKeyframe('RightFoot', t, { rotation: Quaternion.fromEuler(-rightHip * 0.35 - rightKnee * 0.2, 0, 0) });

      // بازوها (مخالف جهت پاها؛ برای حاج‌رضا دست چپ عصا را جلو می‌گذارد)
      const leftArmPitch = variant === 'cane' ? -0.35 + sinP * 0.18 : -sinP * armAmp;
      const leftForearmPitch = variant === 'cane' ? -0.45 : -0.22 - Math.max(0, sinP) * 0.25;

      clip.addKeyframe('LeftUpperArm', t, { rotation: Quaternion.fromEuler(leftArmPitch, 0, 0.08) });
      clip.addKeyframe('LeftLowerArm', t, { rotation: Quaternion.fromEuler(leftForearmPitch, 0, 0) });

      clip.addKeyframe('RightUpperArm', t, { rotation: Quaternion.fromEuler(sinP * armAmp, 0, -0.08) });
      clip.addKeyframe('RightLowerArm', t, {
        rotation: Quaternion.fromEuler(-0.22 - Math.max(0, -sinP) * 0.25, 0, 0),
      });
    }
  }
}
