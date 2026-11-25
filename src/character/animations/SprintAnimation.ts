import CHARACTER_CONFIG from '@/config/characterConfig';
import { Quaternion } from '@/math/Quaternion';
import { Vec3 } from '@/math/Vec3';
import { AnimationClip, AnimationLibrary } from '../Animation';
import type { Skeleton } from '../Skeleton';

/**
 * انیمیشن دو سرعت (مدت ۰.۴ ثانیه، ۲۲۰ گام در دقیقه، لوپ):
 * خمیدگی شدید به جلو، نوسان حداکثری بازوها و نگاه مستقیم به جلو
 */
export class SprintAnimation {
  public static readonly DURATION = 0.4;

  public static generate(): AnimationClip {
    return AnimationLibrary.getOrCreate('anim:sprint', () => {
      const clip = new AnimationClip('sprint', SprintAnimation.DURATION, true);
      SprintAnimation.generateKeyframes(clip);
      return clip;
    });
  }

  public static getClip(_skeleton: Skeleton): AnimationClip {
    return SprintAnimation.generate();
  }

  private static generateKeyframes(clip: AnimationClip): void {
    const fps = CHARACTER_CONFIG.ANIMATION.SAMPLE_RATE;
    const steps = Math.max(12, Math.round(SprintAnimation.DURATION * fps));

    clip.addEvent(0.1, 'footstep_left');
    clip.addEvent(0.3, 'footstep_right');

    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * SprintAnimation.DURATION;
      const p = (i / steps) * Math.PI * 2;
      const sinP = Math.sin(p);
      const bob = Math.abs(Math.sin(p)) * 0.11 - 0.05;

      clip.addKeyframe('Hips', t, {
        position: new Vec3(sinP * 0.03, bob, 0),
        rotation: Quaternion.fromEuler(0.26, sinP * 0.18, sinP * 0.08),
      });
      clip.addKeyframe('Spine', t, {
        rotation: Quaternion.fromEuler(0.24, -sinP * 0.14, -sinP * 0.04),
      });
      clip.addKeyframe('Chest', t, {
        rotation: Quaternion.fromEuler(0.12, -sinP * 0.16, 0),
      });
      // سر بالا برای نگاه به مسیر روبرو با وجود خمیدگی شدید بدن
      clip.addKeyframe('Head', t, {
        rotation: Quaternion.fromEuler(-0.42 + Math.cos(p * 2) * 0.03, sinP * 0.05, 0),
      });

      const leftHip = sinP * 1.05 - 0.16;
      const rightHip = -sinP * 1.05 - 0.16;
      const leftKnee = Math.max(0, -Math.cos(p - 0.3)) * 1.45 + 0.18;
      const rightKnee = Math.max(0, Math.cos(p - 0.3)) * 1.45 + 0.18;

      clip.addKeyframe('LeftUpperLeg', t, { rotation: Quaternion.fromEuler(leftHip, 0, 0) });
      clip.addKeyframe('LeftLowerLeg', t, { rotation: Quaternion.fromEuler(leftKnee, 0, 0) });
      clip.addKeyframe('LeftFoot', t, { rotation: Quaternion.fromEuler(-leftHip * 0.4, 0, 0) });

      clip.addKeyframe('RightUpperLeg', t, { rotation: Quaternion.fromEuler(rightHip, 0, 0) });
      clip.addKeyframe('RightLowerLeg', t, { rotation: Quaternion.fromEuler(rightKnee, 0, 0) });
      clip.addKeyframe('RightFoot', t, { rotation: Quaternion.fromEuler(-rightHip * 0.4, 0, 0) });

      // حرکت سریع و کشیده بازوها در دو سرعت
      clip.addKeyframe('LeftUpperArm', t, { rotation: Quaternion.fromEuler(-sinP * 1.18, 0, 0.18) });
      clip.addKeyframe('LeftLowerArm', t, { rotation: Quaternion.fromEuler(-1.38 + sinP * 0.25, 0, 0) });

      clip.addKeyframe('RightUpperArm', t, { rotation: Quaternion.fromEuler(sinP * 1.18, 0, -0.18) });
      clip.addKeyframe('RightLowerArm', t, { rotation: Quaternion.fromEuler(-1.38 - sinP * 0.25, 0, 0) });
    }
  }
}
