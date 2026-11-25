import type { SkinnedMeshBuilder } from '../CharacterMesh';
import { BONE_INDEX } from '../Skeleton';
import type { CharacterModel } from '../types';
import { BaseCharacter } from './BaseCharacter';

/**
 * مدل پروسیجرال فاطمه (معلم ۴۵ ساله، قد ۱۶۵ سانتی‌متر):
 * چادر مشکی با انیمیشن فیزیک پارچه Verlet، عینک، لباس تیره زیر چادر و کیف دستی چرمی
 */
export class Fatemeh {
  private static cachedModel: CharacterModel | null = null;

  public static generate(): CharacterModel {
    if (Fatemeh.cachedModel) {
      return Fatemeh.cachedModel;
    }

    Fatemeh.cachedModel = BaseCharacter.buildCharacterModel({
      type: 'fatemeh',
      heightMeters: 1.65,
      shoulderScale: 0.94,
      torsoScale: 0.94,
      skinTone: 'female',
      shirtColor: '#1e1b4b',
      shirtPattern: 'solid',
      pantsColor: '#111827',
      hairColor: '#0c0d12',
      eyeColor: '#3b2416',
      accentColor: '#5b3a24',
      hasHairPhysics: false,
      hasClothPhysics: true,
      buildExtras: (b: SkinnedMeshBuilder) => {
        // بخش سرپوش چادر مشکی دور سر و شانه‌ها
        b.addEllipsoid(0, 1.71, -0.018, 0.122, 0.145, 0.132, 'hair', BONE_INDEX.Head, 8, 12, 1);

        // بدنه روان چادر مشکی متصل به استخوان‌های ChadorBack و ChadorHem (با شبیه‌سازی Verlet)
        b.addTaperedCylinder(0, 0.92, 1.56, -0.03, 0.27, 0.21, 'hair', BONE_INDEX.ChadorBack, BONE_INDEX.Chest, 12, 3, 1);
        b.addTaperedCylinder(0, 0.22, 0.92, -0.04, 0.34, 0.27, 'hair', BONE_INDEX.ChadorHem, BONE_INDEX.ChadorBack, 12, 3, 1);

        // عینک ظریف روی صورت
        b.addBox(-0.036, 1.705, 0.114, 0.042, 0.026, 0.008, 'accent', BONE_INDEX.Head, BONE_INDEX.Head, 0, 4);
        b.addBox(0.036, 1.705, 0.114, 0.042, 0.026, 0.008, 'accent', BONE_INDEX.Head, BONE_INDEX.Head, 0, 4);
        b.addBox(0, 1.708, 0.116, 0.028, 0.006, 0.008, 'accent', BONE_INDEX.Head, BONE_INDEX.Head, 0, 4);

        // کیف دستی چرمی در دست چپ
        b.addBox(-0.22, 0.78, 0.02, 0.08, 0.2, 0.24, 'accent', BONE_INDEX.LeftAccessory, BONE_INDEX.LeftHand, 0.25, 1);
      },
    });

    return Fatemeh.cachedModel;
  }
}
