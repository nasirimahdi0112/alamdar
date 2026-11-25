import CHARACTER_CONFIG from '@/config/characterConfig';
import { Quaternion } from '@/math/Quaternion';
import { Vec3 } from '@/math/Vec3';
import { AnimationClip, AnimationLibrary } from '../Animation';
import type { Skeleton } from '../Skeleton';

/**
 * انیمیشن دویدن (مدت ۰.۶ ثانیه، ۱۸۰ گام در دقیقه، لوپ):
 * خم شدن بدن به جلو، بالا آمدن بیشتر زانوها و نوسان پرانرژی بازوها
 */
export class RunAnimation {
  public static readonly DURATION = 0.6;

  public static generate(): AnimationClip {
    return AnimationLibrary.getOrCreate('anim:run', () => {
      const clip = new AnimationClip('run', RunAnimation.DURATION, true);
      RunAnimation.generateKeyframes(clip);
      return clip;
    });
  }

  public static getClip(_skeleton: Skeleton): AnimationClip {
    return RunAnimation.generate();
  }

  private static generateKeyframes(clip: AnimationClip): void {
    const fps = CHARACTER_CONFIG.ANIMATION.SAMPLE_RATE;
    const steps = Math.round(RunAnimation.DURATION * fps);

    clip.addEvent(0.15, 'footstep_left');
    clip.addEvent(0.45, 'footstep_right');

    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * RunAnimation.DURATION;
      const p = (i / steps) * Math.PI * 2;
      const sinP = Math.sin(p);
      const bob = Math.abs(Math.sin(p)) * 0.085 - 0.03;

      clip.addKeyframe('Hips', t, {
        position: new Vec3(sinP * 0.025, bob, 0),
        rotation: Quaternion.fromEuler(0.14, sinP * 0.14, sinP * 0.06),
      });
      clip.addKeyframe('Spine', t, {
        rotation: Quaternion.fromEuler(0.15, -sinP * 0.11, -sinP * 0.03),
      });
      clip.addKeyframe('Chest', t, {
        position: new Vec3(0, Math.sin(p * 2) * 0.015, 0),
        rotation: Quaternion.fromEuler(0.08, -sinP * 0.13, 0),
      });
      clip.addKeyframe('Head', t, {
        rotation: Quaternion.fromEuler(-0.18 + Math.cos(p * 2) * 0.04, sinP * 0.06, 0),
      });

      const leftHip = sinP * 0.82 - 0.1;
      const rightHip = -sinP * 0.82 - 0.1;
      const leftKnee = Math.max(0, -Math.cos(p - 0.25)) * 1.15 + 0.15;
      const rightKnee = Math.max(0, Math.cos(p - 0.25)) * 1.15 + 0.15;

      clip.addKeyframe('LeftUpperLeg', t, { rotation: Quaternion.fromEuler(leftHip, 0, 0) });
      clip.addKeyframe('LeftLowerLeg', t, { rotation: Quaternion.fromEuler(leftKnee, 0, 0) });
      clip.addKeyframe('LeftFoot', t, { rotation: Quaternion.fromEuler(-leftHip * 0.35 - 0.1, 0, 0) });

      clip.addKeyframe('RightUpperLeg', t, { rotation: Quaternion.fromEuler(rightHip, 0, 0) });
      clip.addKeyframe('RightLowerLeg', t, { rotation: Quaternion.fromEuler(rightKnee, 0, 0) });
      clip.addKeyframe('RightFoot', t, { rotation: Quaternion.fromEuler(-rightHip * 0.35 - 0.1, 0, 0) });

      // بازوهای خم‌شده حدود ۷۵ درجه در حین دویدن
      clip.addKeyframe('LeftUpperArm', t, { rotation: Quaternion.fromEuler(-sinP * 0.88, 0, 0.14) });
      clip.addKeyframe('LeftLowerArm', t, { rotation: Quaternion.fromEuler(-1.15 + sinP * 0.22, 0, 0) });

      clip.addKeyframe('RightUpperArm', t, { rotation: Quaternion.fromEuler(sinP * 0.88, 0, -0.14) });
      clip.addKeyframe('RightLowerArm', t, { rotation: Quaternion.fromEuler(-1.15 - sinP * 0.22, 0, 0) });
    }
  }
}
