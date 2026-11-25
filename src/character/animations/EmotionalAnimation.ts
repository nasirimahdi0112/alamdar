import CHARACTER_CONFIG from '@/config/characterConfig';
import { Quaternion } from '@/math/Quaternion';
import { Vec3 } from '@/math/Vec3';
import { AnimationClip, AnimationLibrary } from '../Animation';
import type { Skeleton } from '../Skeleton';
import type { EmotionalType } from '../types';

/**
 * انیمیشن‌های احساسی چهارحالته (گریه، خنده، تعجب، تأکید هنگام گفتگو با NPC)
 */
export class EmotionalAnimation {
  public static readonly DURATION = 2.0;

  public static generate(emotion: EmotionalType = 'emphasis'): AnimationClip {
    return AnimationLibrary.getOrCreate(`anim:emotion:${emotion}`, () => {
      const clip = new AnimationClip(`emotion_${emotion}`, EmotionalAnimation.DURATION, false);
      EmotionalAnimation.generateKeyframes(clip, emotion);
      return clip;
    });
  }

  public static getClip(_skeleton: Skeleton, emotion: EmotionalType = 'emphasis'): AnimationClip {
    return EmotionalAnimation.generate(emotion);
  }

  private static generateKeyframes(clip: AnimationClip, emotion: EmotionalType): void {
    const fps = CHARACTER_CONFIG.ANIMATION.SAMPLE_RATE;
    const steps = Math.round(EmotionalAnimation.DURATION * fps);

    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * EmotionalAnimation.DURATION;
      const u = t / EmotionalAnimation.DURATION;
      const env = Math.sin(u * Math.PI);

      if (emotion === 'cry') {
        // گریه: سر پایین، تکان مکرر شانه‌ها و نزدیک شدن دست به صورت
        const sob = Math.sin(u * Math.PI * 10) * 0.04 * env;
        clip.addKeyframe('Spine', t, { rotation: Quaternion.fromEuler(0.24 * env, 0, 0) });
        clip.addKeyframe('Head', t, { rotation: Quaternion.fromEuler(0.38 * env + sob, 0, 0) });
        clip.addKeyframe('LeftShoulder', t, { position: new Vec3(0, sob * 0.4, 0), rotation: Quaternion.fromEuler(0, 0, sob) });
        clip.addKeyframe('RightShoulder', t, { position: new Vec3(0, sob * 0.4, 0), rotation: Quaternion.fromEuler(0, 0, -sob) });
        clip.addKeyframe('RightUpperArm', t, { rotation: Quaternion.fromEuler(-1.15 * env, 0.25 * env, -0.15) });
        clip.addKeyframe('RightLowerArm', t, { rotation: Quaternion.fromEuler(-1.45 * env, 0, 0) });
      } else if (emotion === 'laugh') {
        // خنده: سر به عقب، شانه‌ها و دست‌ها بالا و ریتم شاد
        const chuckle = Math.sin(u * Math.PI * 8) * 0.08 * env;
        clip.addKeyframe('Spine', t, { rotation: Quaternion.fromEuler(-0.14 * env + chuckle * 0.5, 0, 0) });
        clip.addKeyframe('Head', t, { rotation: Quaternion.fromEuler(-0.22 * env + chuckle, Math.sin(u * Math.PI * 4) * 0.12 * env, 0) });
        clip.addKeyframe('LeftUpperArm', t, { rotation: Quaternion.fromEuler(-0.75 * env, 0, 0.48 * env) });
        clip.addKeyframe('RightUpperArm', t, { rotation: Quaternion.fromEuler(-0.75 * env, 0, -0.48 * env) });
        clip.addKeyframe('LeftLowerArm', t, { rotation: Quaternion.fromEuler(-0.85 * env, 0, 0) });
        clip.addKeyframe('RightLowerArm', t, { rotation: Quaternion.fromEuler(-0.85 * env, 0, 0) });
      } else if (emotion === 'surprise') {
        // تعجب: بالا رفتن ابروها، خم شدن جزئی به عقب و دست نزدیک دهان
        clip.addKeyframe('Spine', t, { rotation: Quaternion.fromEuler(-0.12 * env, 0, 0) });
        clip.addKeyframe('Head', t, { rotation: Quaternion.fromEuler(-0.08 * env, 0, 0) });
        clip.addKeyframe('LeftBrow', t, { position: new Vec3(0, 0.018 * env, 0), rotation: new Quaternion(0, 0, 0, 1) });
        clip.addKeyframe('RightBrow', t, { position: new Vec3(0, 0.018 * env, 0), rotation: new Quaternion(0, 0, 0, 1) });
        clip.addKeyframe('LeftUpperArm', t, { rotation: Quaternion.fromEuler(-1.25 * env, -0.22 * env, 0.14) });
        clip.addKeyframe('LeftLowerArm', t, { rotation: Quaternion.fromEuler(-1.4 * env, 0, 0) });
      } else {
        // تأکید هنگام گفتگو: حرکت زنده دست‌ها و تکان سر
        const gesture = Math.sin(u * Math.PI * 4) * env;
        clip.addKeyframe('Spine', t, { rotation: Quaternion.fromEuler(0.06 * env, gesture * 0.08, 0) });
        clip.addKeyframe('Head', t, { rotation: Quaternion.fromEuler(Math.sin(u * Math.PI * 6) * 0.09 * env, gesture * 0.1, 0) });
        clip.addKeyframe('LeftUpperArm', t, { rotation: Quaternion.fromEuler(-0.62 * env + gesture * 0.25, 0, 0.28 * env) });
        clip.addKeyframe('LeftLowerArm', t, { rotation: Quaternion.fromEuler(-0.95 * env, 0, 0) });
        clip.addKeyframe('RightUpperArm', t, { rotation: Quaternion.fromEuler(-0.55 * env - gesture * 0.22, 0, -0.25 * env) });
        clip.addKeyframe('RightLowerArm', t, { rotation: Quaternion.fromEuler(-0.9 * env, 0, 0) });
      }
    }
  }
}
