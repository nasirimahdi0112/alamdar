import type { SkinnedMeshBuilder } from '../CharacterMesh';
import { BONE_INDEX } from '../Skeleton';
import type { CharacterModel } from '../types';
import { BaseCharacter } from './BaseCharacter';

/**
 * مدل پروسیجرال مهدی (آتش‌نشان ۳۵ ساله، قد ۱۸۵ سانتی‌متر با اندام نیرومند):
 * لباس آتش‌نشانی نارنجی با نوارهای بازتاب Emissive، کلاه ایمنی زرد، دستکش مشکی، چکمه بلند و چراغ‌قوه
 */
export class Mehdi {
  private static cachedModel: CharacterModel | null = null;

  public static generate(): CharacterModel {
    if (Mehdi.cachedModel) {
      return Mehdi.cachedModel;
    }

    Mehdi.cachedModel = BaseCharacter.buildCharacterModel({
      type: 'mehdi',
      heightMeters: 1.85,
      shoulderScale: 1.15,
      torsoScale: 1.14,
      skinTone: 'male',
      shirtColor: '#ea580c',
      shirtPattern: 'firefighter',
      pantsColor: '#c2410c',
      hairColor: '#1f2937',
      eyeColor: '#3f2c1f',
      accentColor: '#facc15',
      hasHairPhysics: false,
      hasClothPhysics: false,
      buildExtras: (b: SkinnedMeshBuilder) => {
        // کلاه ایمنی زرد آتش‌نشانی با لبه محافظ پشت گردن
        b.addEllipsoid(0, 1.76, -0.005, 0.125, 0.102, 0.135, 'accent', BONE_INDEX.Head, 8, 12, 4);
        b.addBox(0, 1.71, -0.02, 0.25, 0.02, 0.28, 'accent', BONE_INDEX.Head, BONE_INDEX.Head, 0, 4);
        b.addBox(0, 1.79, 0.02, 0.04, 0.055, 0.18, 'accent', BONE_INDEX.Head, BONE_INDEX.Head, 0, 4);

        // نوارهای بازتاب Emissive روی سینه و ساق پا (materialTag = 4)
        b.addBox(0, 1.32, 0.122, 0.39, 0.045, 0.015, 'accent', BONE_INDEX.Chest, BONE_INDEX.Chest, 0, 4);
        b.addBox(0, 1.16, 0.115, 0.34, 0.04, 0.015, 'accent', BONE_INDEX.Spine, BONE_INDEX.Spine, 0, 4);
        b.addBox(0, 1.32, -0.122, 0.39, 0.045, 0.015, 'accent', BONE_INDEX.Chest, BONE_INDEX.Chest, 0, 4);

        // دستکش‌های ایمنی مشکی و چراغ‌قوه دستی در دست چپ
        b.addBox(-0.24, 0.89, 0.01, 0.058, 0.1, 0.072, 'hair', BONE_INDEX.LeftHand, BONE_INDEX.LeftHand, 0, 1);
        b.addBox(0.24, 0.89, 0.01, 0.058, 0.1, 0.072, 'hair', BONE_INDEX.RightHand, BONE_INDEX.RightHand, 0, 1);
        b.addTaperedCylinder(-0.24, 0.84, 0.92, 0.09, 0.022, 0.03, 'accent', BONE_INDEX.LeftAccessory, BONE_INDEX.LeftHand, 8, 1, 4);

        // چکمه‌های سیاه بلند آتش‌نشانی
        b.addTaperedCylinder(-0.11, 0.06, 0.34, 0, 0.062, 0.068, 'hair', BONE_INDEX.LeftFoot, BONE_INDEX.LeftLowerLeg, 8, 2, 1);
        b.addTaperedCylinder(0.11, 0.06, 0.34, 0, 0.062, 0.068, 'hair', BONE_INDEX.RightFoot, BONE_INDEX.RightLowerLeg, 8, 2, 1);
      },
    });

    return Mehdi.cachedModel;
  }
}
