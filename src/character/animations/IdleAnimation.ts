import CHARACTER_CONFIG from '@/config/characterConfig';
import { Quaternion } from '@/math/Quaternion';
import { Vec3 } from '@/math/Vec3';
import { AnimationClip, AnimationLibrary } from '../Animation';
import type { Skeleton } from '../Skeleton';

/**
 * انیمیشن ایستاده پروسیجرال (مدت ۲ ثانیه، لوپ):
 * تنفس ملایم قفسه سینه، تکان نرم سر (۵ درجه)، جابجایی وزن بین دو پا و پلک زدن طبیعی
 */
export class IdleAnimation {
  public static readonly DURATION = 2.0;

  /** تولید پروسیجرال کلیپ با نرخ ۳۰ فریم بر ثانیه */
  public static generate(): AnimationClip {
    return AnimationLibrary.getOrCreate('anim:idle', () => {
      const clip = new AnimationClip('idle', IdleAnimation.DURATION, true);
      IdleAnimation.generateKeyframes(clip);
      return clip;
    });
  }

  /** دریافت کلیپ منطبق با اسکلت کاراکتر */
  public static getClip(_skeleton: Skeleton): AnimationClip {
    return IdleAnimation.generate();
  }

  private static generateKeyframes(clip: AnimationClip): void {
    const fps = CHARACTER_CONFIG.ANIMATION.SAMPLE_RATE;
    const steps = Math.round(IdleAnimation.DURATION * fps);

    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * IdleAnimation.DURATION;
      const phase = (i / steps) * Math.PI * 2;

      // تنفس ملایم در قفسه سینه (amplitude: 0.02)
      const breath = Math.sin(phase);
      const weightShift = Math.sin(phase * 0.5);

      clip.addKeyframe('Hips', t, {
        position: new Vec3(weightShift * 0.015, breath * 0.006, 0),
        rotation: Quaternion.fromEuler(0, weightShift * 0.03, weightShift * 0.02),
      });

      clip.addKeyframe('Spine', t, {
        rotation: Quaternion.fromEuler(breath * 0.018, 0, -weightShift * 0.015),
      });

      clip.addKeyframe('Chest', t, {
        position: new Vec3(0, breath * 0.02, 0),
        rotation: Quaternion.fromEuler(-breath * 0.025, 0, 0),
      });

      // چرخش ملایم سر تا ۵ درجه (0.087 rad)
      clip.addKeyframe('Head', t, {
        rotation: Quaternion.fromEuler(
          Math.sin(phase) * 0.025,
          Math.sin(phase * 0.5 + 0.6) * 0.087,
          Math.cos(phase * 0.5) * 0.02
        ),
      });

      // پلک زدن طبیعی چشم‌ها در اواخر چرخه (مقیاس عمودی چشم)
      const blinkActive = t > 1.72 && t < 1.84;
      const eyeScaleY = blinkActive ? 0.15 : 1.0;
      clip.addKeyframe('LeftEye', t, {
        rotation: new Quaternion(0, 0, 0, 1),
        scale: new Vec3(1, eyeScaleY, 1),
      });
      clip.addKeyframe('RightEye', t, {
        rotation: new Quaternion(0, 0, 0, 1),
        scale: new Vec3(1, eyeScaleY, 1),
      });

      // افتادگی طبیعی و نوسان جزئی دست‌ها در حالت ایستاده
      clip.addKeyframe('LeftUpperArm', t, {
        rotation: Quaternion.fromEuler(0.05 + breath * 0.02, 0, 0.09 + breath * 0.015),
      });
      clip.addKeyframe('RightUpperArm', t, {
        rotation: Quaternion.fromEuler(0.05 + breath * 0.02, 0, -0.09 - breath * 0.015),
      });
      clip.addKeyframe('LeftLowerArm', t, {
        rotation: Quaternion.fromEuler(-0.14, 0, 0),
      });
      clip.addKeyframe('RightLowerArm', t, {
        rotation: Quaternion.fromEuler(-0.14, 0, 0),
      });

      // استقرار متعادل روی هر دو پا
      clip.addKeyframe('LeftUpperLeg', t, {
        rotation: Quaternion.fromEuler(-weightShift * 0.02, 0, -0.03),
      });
      clip.addKeyframe('RightUpperLeg', t, {
        rotation: Quaternion.fromEuler(weightShift * 0.02, 0, 0.03),
      });
      clip.addKeyframe('LeftLowerLeg', t, {
        rotation: Quaternion.fromEuler(0.03, 0, 0),
      });
      clip.addKeyframe('RightLowerLeg', t, {
        rotation: Quaternion.fromEuler(0.03, 0, 0),
      });
    }
  }
}
