import CHARACTER_CONFIG from '@/config/characterConfig';
import { Quaternion } from '@/math/Quaternion';
import { Vec3 } from '@/math/Vec3';
import { AnimationClip, AnimationLibrary } from '../Animation';
import type { Skeleton } from '../Skeleton';

/**
 * انیمیشن حمل پرچم (مدت ۱.۲ ثانیه، لوپ):
 * دست راست بالا برای نگه‌داشتن محکم میله پرچم، خمیدگی متعادل بدن به سمت چپ و بازوی چپ برای حفظ تعادل
 */
export class FlagCarryAnimation {
  public static readonly DURATION = 1.2;

  public static generate(): AnimationClip {
    return AnimationLibrary.getOrCreate('anim:flag_carry', () => {
      const clip = new AnimationClip('flag_carry', FlagCarryAnimation.DURATION, true);
      FlagCarryAnimation.generateKeyframes(clip);
      return clip;
    });
  }

  public static getClip(_skeleton: Skeleton): AnimationClip {
    return FlagCarryAnimation.generate();
  }

  private static generateKeyframes(clip: AnimationClip): void {
    const fps = CHARACTER_CONFIG.ANIMATION.SAMPLE_RATE;
    const steps = Math.round(FlagCarryAnimation.DURATION * fps);

    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * FlagCarryAnimation.DURATION;
      const p = (i / steps) * Math.PI * 2;
      const sway = Math.sin(p);

      // خمیدگی ملایم بالاتنه به سمت مخالف (چپ) برای تحمل وزن میله پرچم
      clip.addKeyframe('Spine', t, {
        rotation: Quaternion.fromEuler(0.06 + sway * 0.02, -0.08, -0.07 + sway * 0.025),
      });
      clip.addKeyframe('Chest', t, {
        position: new Vec3(0, Math.sin(p) * 0.014, 0),
        rotation: Quaternion.fromEuler(0.04, -0.06, -0.05),
      });
      clip.addKeyframe('Head', t, {
        rotation: Quaternion.fromEuler(-0.08, 0.06, 0.06),
      });

      // دست راست بالا رفته و رو به جلو برای گرفتن میله پرچم ایران
      clip.addKeyframe('RightShoulder', t, {
        rotation: Quaternion.fromEuler(-0.18, 0, -0.15),
      });
      clip.addKeyframe('RightUpperArm', t, {
        rotation: Quaternion.fromEuler(-1.45 + sway * 0.05, -0.18, -0.16 + sway * 0.03),
      });
      clip.addKeyframe('RightLowerArm', t, {
        rotation: Quaternion.fromEuler(-0.72 + sway * 0.04, 0.1, 0),
      });
      clip.addKeyframe('RightHand', t, {
        rotation: Quaternion.fromEuler(0.28, 0, 0.12),
      });

      // مشت بسته انگشتان دست راست دور میله پرچم
      for (const finger of ['RightThumb', 'RightIndex', 'RightMiddle', 'RightRing', 'RightPinky']) {
        clip.addKeyframe(finger, t, {
          rotation: Quaternion.fromEuler(0.95, 0, 0),
        });
      }

      // دست چپ بازتر برای حفظ تعادل در برابر نیروی باد
      clip.addKeyframe('LeftShoulder', t, {
        rotation: Quaternion.fromEuler(0, 0, 0.08),
      });
      clip.addKeyframe('LeftUpperArm', t, {
        rotation: Quaternion.fromEuler(0.18 + sway * 0.12, 0, 0.32 + sway * 0.05),
      });
      clip.addKeyframe('LeftLowerArm', t, {
        rotation: Quaternion.fromEuler(-0.45 + sway * 0.06, 0, 0),
      });
    }
  }
}
