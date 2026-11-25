import CHARACTER_CONFIG from '@/config/characterConfig';
import { Quaternion } from '@/math/Quaternion';
import { Vec3 } from '@/math/Vec3';
import { AnimationClip, AnimationLibrary } from '../Animation';
import type { Skeleton } from '../Skeleton';

/**
 * انیمیشن سکندری خوردن (مدت ۱.۵ ثانیه، بدون لوپ):
 * تکان ناگهانی بدن در اثر باد شدید یا خستگی، باز شدن بازوها برای تعادل و بازیابی قامت
 */
export class StumbleAnimation {
  public static readonly DURATION = 1.5;

  public static generate(): AnimationClip {
    return AnimationLibrary.getOrCreate('anim:stumble', () => {
      const clip = new AnimationClip('stumble', StumbleAnimation.DURATION, false);
      StumbleAnimation.generateKeyframes(clip);
      return clip;
    });
  }

  public static getClip(_skeleton: Skeleton): AnimationClip {
    return StumbleAnimation.generate();
  }

  private static generateKeyframes(clip: AnimationClip): void {
    const fps = CHARACTER_CONFIG.ANIMATION.SAMPLE_RATE;
    const steps = Math.round(StumbleAnimation.DURATION * fps);

    clip.addEvent(0.35, 'footstep_left');
    clip.addEvent(0.75, 'footstep_right');

    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * StumbleAnimation.DURATION;
      const u = t / StumbleAnimation.DURATION;
      const envelope = Math.sin(u * Math.PI) * Math.exp(-u * 1.4);
      const wobble = Math.sin(u * Math.PI * 3.5) * envelope;

      clip.addKeyframe('Hips', t, {
        position: new Vec3(wobble * 0.14, -envelope * 0.12, envelope * 0.18),
        rotation: Quaternion.fromEuler(envelope * 0.35, wobble * 0.22, wobble * 0.28),
      });
      clip.addKeyframe('Spine', t, {
        rotation: Quaternion.fromEuler(envelope * 0.45, -wobble * 0.2, wobble * 0.24),
      });
      clip.addKeyframe('Head', t, {
        rotation: Quaternion.fromEuler(-envelope * 0.25, wobble * 0.28, -wobble * 0.2),
      });

      // باز شدن ناگهانی بازوها برای حفظ تعادل
      clip.addKeyframe('LeftUpperArm', t, {
        rotation: Quaternion.fromEuler(-0.45 * envelope + wobble * 0.5, 0, 0.95 * envelope),
      });
      clip.addKeyframe('RightUpperArm', t, {
        rotation: Quaternion.fromEuler(-0.45 * envelope - wobble * 0.5, 0, -0.95 * envelope),
      });
      clip.addKeyframe('LeftLowerArm', t, {
        rotation: Quaternion.fromEuler(-0.55 * envelope, 0, 0),
      });
      clip.addKeyframe('RightLowerArm', t, {
        rotation: Quaternion.fromEuler(-0.55 * envelope, 0, 0),
      });

      // گام‌های نامنظم برای جلوگیری از افتادن
      clip.addKeyframe('LeftUpperLeg', t, { rotation: Quaternion.fromEuler(-0.55 * envelope + wobble * 0.4, 0, -0.12) });
      clip.addKeyframe('LeftLowerLeg', t, { rotation: Quaternion.fromEuler(0.65 * envelope, 0, 0) });
      clip.addKeyframe('RightUpperLeg', t, { rotation: Quaternion.fromEuler(0.35 * envelope - wobble * 0.4, 0, 0.12) });
      clip.addKeyframe('RightLowerLeg', t, { rotation: Quaternion.fromEuler(0.45 * envelope, 0, 0) });
    }
  }
}
