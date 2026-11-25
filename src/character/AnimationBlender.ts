import { Quaternion } from '@/math/Quaternion';
import { Vec3 } from '@/math/Vec3';
import type { AnimationClip } from './AnimationClip';
import type { BoneTransform } from './types';

/** مجموعه نام استخوان‌های بالاتنه برای ترکیب جداگانه بالاتنه/پایین‌تنه (مثلاً حمل پرچم حین دویدن) */
export const UPPER_BODY_BONES: ReadonlySet<string> = new Set([
  'Spine',
  'Chest',
  'Neck',
  'Head',
  'Jaw',
  'LeftEye',
  'RightEye',
  'LeftShoulder',
  'LeftUpperArm',
  'LeftLowerArm',
  'LeftHand',
  'LeftThumb',
  'LeftIndex',
  'LeftMiddle',
  'LeftRing',
  'LeftPinky',
  'RightShoulder',
  'RightUpperArm',
  'RightLowerArm',
  'RightHand',
  'RightThumb',
  'RightIndex',
  'RightMiddle',
  'RightRing',
  'RightPinky',
  'FlagAttach',
  'LeftAccessory',
  'RightAccessory',
]);

/** یک لایه انیمیشن در سیستم ترکیب لایه‌ای */
export interface AnimationLayer {
  readonly id: number;
  priority: number;
  weight: number;
  clip: AnimationClip | null;
  time: number;
  mask: ReadonlySet<string> | null;
  additive: boolean;
}

/**
 * ترکیب‌کننده نرم انیمیشن‌ها (AnimationBlender): پشتیبانی از لایه‌ها، ترکیب بالاتنه/پایین‌تنه و لایه‌های افزایشی
 */
export class AnimationBlender {
  private readonly layers: AnimationLayer[] = [];
  private nextLayerId = 0;

  /** افزودن یک لایه جدید با اولویت مشخص */
  public addLayer(priority: number, mask: ReadonlySet<string> | null = null, additive = false): AnimationLayer {
    const layer: AnimationLayer = {
      id: this.nextLayerId++,
      priority,
      weight: 1.0,
      clip: null,
      time: 0,
      mask,
      additive,
    };
    this.layers.push(layer);
    this.layers.sort((a, b) => a.priority - b.priority);
    return layer;
  }

  /** تنظیم وزن یک لایه بر اساس اندیس یا شناسه */
  public setLayerWeight(layerIndex: number, weight: number): void {
    const layer = this.layers[layerIndex];
    if (layer) {
      layer.weight = Math.max(0, Math.min(1, weight));
    }
  }

  /** ترکیب مستقیم دو انیمیشن جداگانه برای بالاتنه (مثل حمل پرچم) و پایین‌تنه (مثل راه رفتن/دویدن) */
  public blendUpperLower(
    upper: AnimationClip,
    lower: AnimationClip,
    upperTime = 0,
    lowerTime = 0,
    upperWeight = 1.0
  ): Map<string, BoneTransform> {
    const result = lower.sample(lowerTime);
    const upperPose = upper.sample(upperTime);

    for (const [boneName, upperTr] of upperPose.entries()) {
      if (!UPPER_BODY_BONES.has(boneName)) continue;
      const existing = result.get(boneName);
      if (!existing || upperWeight >= 0.999) {
        result.set(boneName, upperTr);
      } else {
        result.set(boneName, AnimationBlender.interpolateTransform(existing, upperTr, upperWeight));
      }
    }
    return result;
  }

  /** ترکیب افزایشی (Additive) مثل اضافه کردن خمیدگی باد یا انیمیشن احساسی روی انیمیشن پایه */
  public blendAdditive(
    base: AnimationClip,
    additive: AnimationClip,
    weight: number,
    baseTime = 0,
    additiveTime = 0
  ): Map<string, BoneTransform> {
    const result = base.sample(baseTime);
    if (weight <= 0.001) return result;

    const addPose = additive.sample(additiveTime);
    const identityQ = new Quaternion(0, 0, 0, 1);

    for (const [boneName, addTr] of addPose.entries()) {
      const scaledRot = new Quaternion(0, 0, 0, 1).slerp(addTr.rotation, Math.max(0, Math.min(1, weight)));
      const existing = result.get(boneName);
      if (existing) {
        existing.rotation.multiply(scaledRot).normalize();
        if (addTr.position) {
          if (!existing.position) existing.position = new Vec3();
          existing.position.addScaled(addTr.position, weight);
        }
      } else {
        result.set(boneName, {
          rotation: identityQ.slerp(addTr.rotation, weight),
          position: addTr.position ? addTr.position.clone().scale(weight) : undefined,
        });
      }
    }
    return result;
  }

  /** ترکیب نهایی تمام لایه‌های ثبت‌شده بر اساس اولویت، ماسک استخوان و وزن */
  public blend(): Map<string, BoneTransform> {
    const combined = new Map<string, BoneTransform>();

    for (let i = 0; i < this.layers.length; i++) {
      const layer = this.layers[i];
      if (!layer.clip || layer.weight <= 0.001) continue;

      const sampled = layer.clip.sample(layer.time);
      for (const [boneName, tr] of sampled.entries()) {
        if (layer.mask && !layer.mask.has(boneName)) continue;
        const current = combined.get(boneName);
        if (!current) {
          combined.set(boneName, tr);
        } else if (layer.additive) {
          const scaled = new Quaternion(0, 0, 0, 1).slerp(tr.rotation, layer.weight);
          current.rotation.multiply(scaled).normalize();
          if (tr.position && current.position) {
            current.position.addScaled(tr.position, layer.weight);
          }
        } else {
          combined.set(boneName, AnimationBlender.interpolateTransform(current, tr, layer.weight));
        }
      }
    }

    return combined;
  }

  /** درون‌یابی بین دو BoneTransform با slerp و lerp */
  public static interpolateTransform(a: BoneTransform, b: BoneTransform, t: number): BoneTransform {
    const rot = new Quaternion(a.rotation.x, a.rotation.y, a.rotation.z, a.rotation.w).slerp(b.rotation, t);
    let pos: Vec3 | undefined;
    if (a.position && b.position) {
      pos = a.position.clone().lerp(b.position, t);
    } else if (b.position) {
      pos = b.position.clone();
    } else if (a.position) {
      pos = a.position.clone();
    }

    let scale: Vec3 | undefined;
    if (a.scale && b.scale) {
      scale = a.scale.clone().lerp(b.scale, t);
    } else {
      scale = b.scale?.clone() ?? a.scale?.clone();
    }

    return { rotation: rot, position: pos, scale };
  }
}
