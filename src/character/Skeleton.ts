import CHARACTER_CONFIG from '@/config/characterConfig';
import { Mat4 } from '@/math/Mat4';
import { Quaternion } from '@/math/Quaternion';
import { Vec3 } from '@/math/Vec3';
import { Bone } from './Bone';
import type { BoneDefinition, SkeletonConfig } from './types';

/**
 * فهرست کامل ۴۹ استخوان اسکلت انسان‌نما مطابق ساختار استاندارد (Root تا انگشتان دست و پا)
 * حداکثر ظرفیت GPU برابر ۶۴ استخوان در نظر گرفته شده است.
 */
export const STANDARD_BONE_DEFINITIONS: readonly BoneDefinition[] = [
  { name: 'Root', parent: null, localPosition: [0, 0, 0] },
  { name: 'Hips', parent: 'Root', localPosition: [0, 0.94, 0] },
  { name: 'Spine', parent: 'Hips', localPosition: [0, 0.16, 0] },
  { name: 'Chest', parent: 'Spine', localPosition: [0, 0.22, 0] },
  { name: 'Neck', parent: 'Chest', localPosition: [0, 0.21, 0] },
  { name: 'Head', parent: 'Neck', localPosition: [0, 0.1, 0] },
  { name: 'Jaw', parent: 'Head', localPosition: [0, -0.02, 0.05] },
  { name: 'LeftEye', parent: 'Head', localPosition: [-0.036, 0.065, 0.095] },
  { name: 'RightEye', parent: 'Head', localPosition: [0.036, 0.065, 0.095] },

  // زنجیره دست چپ (شانه، بازو، ساعد، مچ و ۵ انگشت)
  { name: 'LeftShoulder', parent: 'Chest', localPosition: [-0.11, 0.16, 0] },
  { name: 'LeftUpperArm', parent: 'LeftShoulder', localPosition: [-0.1, -0.02, 0] },
  { name: 'LeftLowerArm', parent: 'LeftUpperArm', localPosition: [0, -0.27, 0] },
  { name: 'LeftHand', parent: 'LeftLowerArm', localPosition: [0, -0.25, 0] },
  { name: 'LeftThumb', parent: 'LeftHand', localPosition: [0.03, -0.03, 0.03] },
  { name: 'LeftIndex', parent: 'LeftHand', localPosition: [0.02, -0.08, 0.01] },
  { name: 'LeftMiddle', parent: 'LeftHand', localPosition: [0.0, -0.085, 0] },
  { name: 'LeftRing', parent: 'LeftHand', localPosition: [-0.02, -0.08, 0] },
  { name: 'LeftPinky', parent: 'LeftHand', localPosition: [-0.035, -0.07, -0.005] },

  // زنجیره دست راست (شانه، بازو، ساعد، مچ و ۵ انگشت)
  { name: 'RightShoulder', parent: 'Chest', localPosition: [0.11, 0.16, 0] },
  { name: 'RightUpperArm', parent: 'RightShoulder', localPosition: [0.1, -0.02, 0] },
  { name: 'RightLowerArm', parent: 'RightUpperArm', localPosition: [0, -0.27, 0] },
  { name: 'RightHand', parent: 'RightLowerArm', localPosition: [0, -0.25, 0] },
  { name: 'RightThumb', parent: 'RightHand', localPosition: [-0.03, -0.03, 0.03] },
  { name: 'RightIndex', parent: 'RightHand', localPosition: [-0.02, -0.08, 0.01] },
  { name: 'RightMiddle', parent: 'RightHand', localPosition: [0.0, -0.085, 0] },
  { name: 'RightRing', parent: 'RightHand', localPosition: [0.02, -0.08, 0] },
  { name: 'RightPinky', parent: 'RightHand', localPosition: [0.035, -0.07, -0.005] },

  // زنجیره پای چپ
  { name: 'LeftUpperLeg', parent: 'Hips', localPosition: [-0.1, -0.04, 0] },
  { name: 'LeftLowerLeg', parent: 'LeftUpperLeg', localPosition: [0, -0.43, 0] },
  { name: 'LeftFoot', parent: 'LeftLowerLeg', localPosition: [0, -0.42, 0] },
  { name: 'LeftToes', parent: 'LeftFoot', localPosition: [0, -0.04, 0.13] },

  // زنجیره پای راست
  { name: 'RightUpperLeg', parent: 'Hips', localPosition: [0.1, -0.04, 0] },
  { name: 'RightLowerLeg', parent: 'RightUpperLeg', localPosition: [0, -0.43, 0] },
  { name: 'RightFoot', parent: 'RightLowerLeg', localPosition: [0, -0.42, 0] },
  { name: 'RightToes', parent: 'RightFoot', localPosition: [0, -0.04, 0.13] },

  // استخوان‌های کمکی مو، چادر، کوله‌پشتی و میله پرچم (مجموع ۴۹ استخوان)
  { name: 'HairRoot', parent: 'Head', localPosition: [0, 0.04, -0.09] },
  { name: 'HairMid', parent: 'HairRoot', localPosition: [0, -0.18, -0.03] },
  { name: 'HairTip', parent: 'HairMid', localPosition: [0, -0.18, -0.02] },
  { name: 'ChadorBack', parent: 'Chest', localPosition: [0, 0.1, -0.13] },
  { name: 'ChadorHem', parent: 'ChadorBack', localPosition: [0, -0.68, -0.04] },
  { name: 'Backpack', parent: 'Chest', localPosition: [0, 0.02, -0.14] },
  { name: 'LeftAccessory', parent: 'LeftHand', localPosition: [0, -0.06, 0.04] },
  { name: 'RightAccessory', parent: 'RightHand', localPosition: [0, -0.06, 0.04] },
  { name: 'LeftBrow', parent: 'Head', localPosition: [-0.036, 0.09, 0.1] },
  { name: 'RightBrow', parent: 'Head', localPosition: [0.036, 0.09, 0.1] },
  { name: 'LeftSkate', parent: 'LeftFoot', localPosition: [0, -0.055, 0.03] },
  { name: 'RightSkate', parent: 'RightFoot', localPosition: [0, -0.055, 0.03] },
  { name: 'FlagAttach', parent: 'RightHand', localPosition: [0.02, -0.02, 0.06] },
  { name: 'CaneTip', parent: 'LeftAccessory', localPosition: [0, -0.82, 0] },
];

/** نگاشت نام استخوان به اندیس ثابت برای استفاده سریع در سازنده‌های مش */
export const BONE_INDEX: Readonly<Record<string, number>> = Object.fromEntries(
  STANDARD_BONE_DEFINITIONS.map((def, idx) => [def.name, idx])
);

/**
 * کلاس اسکلت کاراکتر با سلسله‌مراتب ۴۹ استخوان و خروجی ماتریس‌های Skinning آماده GPU (۶۴ ماتریس)
 */
export class Skeleton {
  public readonly bones: Bone[] = [];
  private readonly boneMap: Map<string, Bone> = new Map();
  private readonly skinMatrices: Mat4[] = [];
  private readonly packedMatrices: Float32Array;
  public heightScale = 1.0;
  public hunchAngle = 0.0;

  public constructor(config?: SkeletonConfig) {
    this.packedMatrices = new Float32Array(CHARACTER_CONFIG.LIMITS.MAX_BONES * 16);
    for (let i = 0; i < CHARACTER_CONFIG.LIMITS.MAX_BONES; i++) {
      const m = Mat4.identity();
      this.skinMatrices.push(m);
      this.packedMatrices.set(m.data, i * 16);
    }

    this.buildFromConfig(
      config ?? {
        heightScale: 1.0,
        hunchAngle: 0,
        shoulderWidthScale: 1.0,
        bones: STANDARD_BONE_DEFINITIONS,
      }
    );
  }

  /** ساخت درخت استخوان‌ها از پیکربندی و ثبت Bind Pose اولیه */
  public buildFromConfig(config: SkeletonConfig): void {
    this.bones.length = 0;
    this.boneMap.clear();
    this.heightScale = config.heightScale;
    this.hunchAngle = config.hunchAngle;

    for (let i = 0; i < config.bones.length; i++) {
      const def = config.bones[i];
      const isShoulder =
        def.name.includes('Shoulder') || def.name.includes('UpperArm') || def.name.includes('UpperLeg');
      const sx = isShoulder ? config.shoulderWidthScale : 1.0;
      const pos = new Vec3(
        def.localPosition[0] * sx * config.heightScale,
        def.localPosition[1] * config.heightScale,
        def.localPosition[2] * config.heightScale
      );
      const bone = new Bone(def.name, i, pos);
      this.bones.push(bone);
      this.boneMap.set(def.name, bone);
    }

    for (let i = 0; i < config.bones.length; i++) {
      const def = config.bones[i];
      if (def.parent) {
        const parentBone = this.boneMap.get(def.parent);
        if (parentBone) {
          this.bones[i].parent = parentBone;
          parentBone.children.push(this.bones[i]);
        }
      }
    }

    // ثبت Bind Pose در حالت T/A طبیعی پیش از اعمال خمیدگی
    for (let i = 0; i < this.bones.length; i++) {
      this.bones[i].updateWorldMatrix();
      this.bones[i].captureBindPose();
    }

    // اعمال خمیدگی طبیعی (مثلاً برای حاج‌رضا) پس از ثبت Bind Pose
    if (Math.abs(this.hunchAngle) > 1e-4) {
      const spine = this.boneMap.get('Spine');
      if (spine) {
        spine.localRotation.multiply(Quaternion.fromEuler(this.hunchAngle, 0, 0));
      }
    }
    this.update();
  }

  /** دریافت استخوان با نام آن */
  public getBone(name: string): Bone | null {
    return this.boneMap.get(name) ?? null;
  }

  /** بازگرداندن تمام استخوان‌ها به حالت استراحت پیش از ترکیب انیمیشن */
  public resetPose(): void {
    for (let i = 0; i < this.bones.length; i++) {
      this.bones[i].resetToRestPose();
    }
    if (Math.abs(this.hunchAngle) > 1e-4) {
      const spine = this.boneMap.get('Spine');
      if (spine) {
        const q = Quaternion.fromEuler(this.hunchAngle, 0, 0);
        spine.localRotation.x = q.x;
        spine.localRotation.y = q.y;
        spine.localRotation.z = q.z;
        spine.localRotation.w = q.w;
      }
    }
  }

  /** محاسبه زنجیره‌ای ماتریس‌های جهانی از ریشه به نوک و بسته‌بندی ماتریس‌های GPU */
  public update(): void {
    for (let i = 0; i < this.bones.length; i++) {
      const bone = this.bones[i];
      bone.updateWorldMatrix();
      bone.computeSkinMatrix(this.skinMatrices[i]);
      this.packedMatrices.set(this.skinMatrices[i].data, i * 16);
    }
  }

  /** دریافت آرایه ماتریس‌های نهایی پوسته‌بندی برای GPU */
  public getBoneMatrices(): Mat4[] {
    return this.skinMatrices;
  }

  /** دریافت آرایه تخت Float32Array (۶۴×۱۶) آماده کپی مستقیم به Uniform Buffer */
  public getPackedBoneMatrices(): Float32Array {
    return this.packedMatrices;
  }

  /** تنظیم مستقیم چرخش محلی یک استخوان */
  public setBoneRotation(name: string, rotation: Quaternion): void {
    const bone = this.boneMap.get(name);
    if (!bone) return;
    bone.localRotation.x = rotation.x;
    bone.localRotation.y = rotation.y;
    bone.localRotation.z = rotation.z;
    bone.localRotation.w = rotation.w;
  }

  /** تنظیم مستقیم موقعیت محلی یک استخوان */
  public setBonePosition(name: string, position: Vec3): void {
    const bone = this.boneMap.get(name);
    if (!bone) return;
    bone.localPosition.copy(position);
  }

  /** دریافت موقعیت جهانی استخوان در فضای محلی کاراکتر */
  public getBoneWorldPosition(name: string, out?: Vec3): Vec3 {
    const bone = this.boneMap.get(name);
    if (!bone) {
      return out ? out.set(0, 0, 0) : new Vec3();
    }
    return bone.getWorldPosition(out);
  }
}
