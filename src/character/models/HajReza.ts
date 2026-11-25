import type { SkinnedMeshBuilder } from '../CharacterMesh';
import { BONE_INDEX } from '../Skeleton';
import type { CharacterModel } from '../types';
import { BaseCharacter } from './BaseCharacter';

/**
 * مدل پروسیجرال حاج‌رضا (پیرمرد ۷۲ ساله جانباز، قد ۱۷۰ سانتی‌متر با قامت کمی خمیده):
 * موهای سفید کوتاه، ریش سفید کامل، صورت چروکیده، پیراهن سفید، شلوار مشکی، عصای چوبی و انگشتر عقیق
 */
export class HajReza {
  private static cachedModel: CharacterModel | null = null;

  public static generate(): CharacterModel {
    if (HajReza.cachedModel) {
      return HajReza.cachedModel;
    }

    HajReza.cachedModel = BaseCharacter.buildCharacterModel({
      type: 'hajreza',
      heightMeters: 1.7,
      shoulderScale: 0.96,
      torsoScale: 0.98,
      skinTone: 'old',
      shirtColor: '#f1f5f9',
      shirtPattern: 'striped',
      pantsColor: '#18181b',
      hairColor: '#e2e8f0',
      eyeColor: '#475569',
      accentColor: '#7c4a26',
      hasHairPhysics: false,
      hasClothPhysics: false,
      buildExtras: (b: SkinnedMeshBuilder) => {
        // موهای سفید کوتاه
        b.addEllipsoid(0, 1.745, -0.01, 0.108, 0.085, 0.114, 'hair', BONE_INDEX.Head, 7, 10);
        // ریش و سبیل سفید کامل
        b.addEllipsoid(0, 1.615, 0.068, 0.082, 0.074, 0.064, 'hair', BONE_INDEX.Jaw, 7, 10);
        b.addBox(0, 1.65, 0.105, 0.056, 0.016, 0.018, 'hair', BONE_INDEX.Jaw);

        // عصای چوبی در دست چپ متصل به استخوان LeftAccessory
        b.addTaperedCylinder(-0.21, 0.04, 0.89, 0.06, 0.015, 0.02, 'accent', BONE_INDEX.LeftAccessory, BONE_INDEX.LeftHand, 8, 2, 1);
        b.addBox(-0.21, 0.9, 0.09, 0.028, 0.026, 0.11, 'accent', BONE_INDEX.LeftHand, BONE_INDEX.LeftHand, 0, 1);

        // انگشتر عقیق روی دست راست
        b.addEllipsoid(0.21, 0.875, 0.032, 0.013, 0.01, 0.014, 'accent', BONE_INDEX.RightHand, 5, 6, 4);
      },
    });

    return HajReza.cachedModel;
  }
}
