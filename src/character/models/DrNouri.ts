import type { SkinnedMeshBuilder } from '../CharacterMesh';
import { BONE_INDEX } from '../Skeleton';
import type { CharacterModel } from '../types';
import { BaseCharacter } from './BaseCharacter';

/**
 * مدل پروسیجرال دکتر نوری (روانشناس ۵۰ ساله، قد ۱۷۸ سانتی‌متر):
 * عینک گرد با فریم طلایی، کت قهوه‌ای روی پیراهن سفید، شلوار خاکستری، موهای جوگندمی، ریش کوتاه و کیف چرمی
 */
export class DrNouri {
  private static cachedModel: CharacterModel | null = null;

  public static generate(): CharacterModel {
    if (DrNouri.cachedModel) {
      return DrNouri.cachedModel;
    }

    DrNouri.cachedModel = BaseCharacter.buildCharacterModel({
      type: 'drnouri',
      heightMeters: 1.78,
      shoulderScale: 1.0,
      torsoScale: 1.0,
      skinTone: 'male',
      shirtColor: '#6b4226',
      shirtPattern: 'coat',
      pantsColor: '#4b5563',
      hairColor: '#6b7280',
      eyeColor: '#475569',
      accentColor: '#eab308',
      hasHairPhysics: false,
      hasClothPhysics: false,
      buildExtras: (b: SkinnedMeshBuilder) => {
        // موهای جوگندمی منظم و ریش کوتاه
        b.addEllipsoid(0, 1.745, -0.012, 0.11, 0.09, 0.116, 'hair', BONE_INDEX.Head, 7, 10);
        b.addEllipsoid(0, 1.622, 0.068, 0.072, 0.048, 0.056, 'hair', BONE_INDEX.Jaw, 6, 8);

        // عینک گرد با فریم طلایی (براق)
        b.addEllipsoid(-0.036, 1.705, 0.114, 0.022, 0.022, 0.006, 'accent', BONE_INDEX.Head, 6, 8, 4);
        b.addEllipsoid(0.036, 1.705, 0.114, 0.022, 0.022, 0.006, 'accent', BONE_INDEX.Head, 6, 8, 4);
        b.addBox(0, 1.707, 0.116, 0.026, 0.005, 0.006, 'accent', BONE_INDEX.Head, BONE_INDEX.Head, 0, 4);

        // دامن بلندتر کت قهوه‌ای روی لگن
        b.addBox(0, 0.96, -0.01, 0.35, 0.22, 0.22, 'shirt', BONE_INDEX.Hips, BONE_INDEX.Spine, 0.3, 1);

        // کیف چرمی قهوه‌ای در دست چپ
        b.addBox(-0.23, 0.72, 0.02, 0.09, 0.26, 0.34, 'shirt', BONE_INDEX.LeftAccessory, BONE_INDEX.LeftHand, 0.2, 1);
        b.addBox(-0.23, 0.87, 0.02, 0.03, 0.04, 0.12, 'accent', BONE_INDEX.LeftHand, BONE_INDEX.LeftHand, 0, 4);
      },
    });

    return DrNouri.cachedModel;
  }
}
