import type { SkinnedMeshBuilder } from '../CharacterMesh';
import { BONE_INDEX } from '../Skeleton';
import type { CharacterModel } from '../types';
import { BaseCharacter } from './BaseCharacter';

/**
 * مدل پروسیجرال سارا (دانش‌آموز ۱۷ ساله، قد ۱۶۰ سانتی‌متر):
 * موهای بلند مشکی با استخوان‌بندی فیزیک مو، یونیفرم مدرسه سرمه‌ای با یقه سفید، کفش ورزشی و کوله‌پشتی صورتی
 */
export class Sara {
  private static cachedModel: CharacterModel | null = null;

  public static generate(): CharacterModel {
    if (Sara.cachedModel) {
      return Sara.cachedModel;
    }

    Sara.cachedModel = BaseCharacter.buildCharacterModel({
      type: 'sara',
      heightMeters: 1.6,
      shoulderScale: 0.9,
      torsoScale: 0.88,
      skinTone: 'young',
      shirtColor: '#1e3a5f',
      shirtPattern: 'collar',
      pantsColor: '#172554',
      hairColor: '#14131a',
      eyeColor: '#5c3a21',
      accentColor: '#f472b6',
      hasHairPhysics: true,
      hasClothPhysics: false,
      buildExtras: (b: SkinnedMeshBuilder) => {
        // کلاهک مو و چتری روی سر
        b.addEllipsoid(0, 1.72, -0.015, 0.114, 0.132, 0.122, 'hair', BONE_INDEX.Head, 8, 12);

        // موهای بلند پشت سر متصل به زنجیره Verlet (HairRoot → HairMid → HairTip)
        b.addTaperedCylinder(0, 1.48, 1.71, -0.09, 0.088, 0.102, 'hair', BONE_INDEX.HairMid, BONE_INDEX.HairRoot, 8, 3);
        b.addTaperedCylinder(0, 1.24, 1.48, -0.105, 0.068, 0.088, 'hair', BONE_INDEX.HairTip, BONE_INDEX.HairMid, 8, 3);

        // کوله‌پشتی صورتی دانش‌آموزی روی پشت
        b.addBox(0, 1.28, -0.17, 0.25, 0.34, 0.12, 'accent', BONE_INDEX.Backpack, BONE_INDEX.Chest, 0.2, 1);
        // جیب جلویی کوله‌پشتی و بندهای شانه
        b.addBox(0, 1.2, -0.24, 0.19, 0.14, 0.04, 'accent', BONE_INDEX.Backpack, BONE_INDEX.Chest, 0.1, 1);
        b.addBox(-0.11, 1.32, -0.09, 0.032, 0.28, 0.16, 'accent', BONE_INDEX.Chest, BONE_INDEX.Chest, 0, 1);
        b.addBox(0.11, 1.32, -0.09, 0.032, 0.28, 0.16, 'accent', BONE_INDEX.Chest, BONE_INDEX.Chest, 0, 1);

        // یقه سفید برجسته مانتوی مدرسه
        b.addTaperedCylinder(0, 1.47, 1.52, 0, 0.085, 0.072, 'eye', BONE_INDEX.Neck, BONE_INDEX.Chest, 10, 1, 1);
      },
    });

    return Sara.cachedModel;
  }
}
