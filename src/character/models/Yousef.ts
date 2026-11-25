import type { SkinnedMeshBuilder } from '../CharacterMesh';
import { BONE_INDEX } from '../Skeleton';
import type { CharacterModel } from '../types';
import { BaseCharacter } from './BaseCharacter';

/**
 * مدل پروسیجرال یوسف (اسکیت‌باز ۲۲ ساله، قد ۱۷۵ سانتی‌متر):
 * تیشرت سفید طرح‌دار، شلوار جین آبی، کلاه کپ قرمز برعکس، دستبند، موی ژل‌زده و اسکیت چرخ‌دار
 */
export class Yousef {
  private static cachedModel: CharacterModel | null = null;

  public static generate(): CharacterModel {
    if (Yousef.cachedModel) {
      return Yousef.cachedModel;
    }

    Yousef.cachedModel = BaseCharacter.buildCharacterModel({
      type: 'yousef',
      heightMeters: 1.75,
      shoulderScale: 1.02,
      torsoScale: 0.98,
      skinTone: 'young',
      shirtColor: '#f8fafc',
      shirtPattern: 'graphic',
      pantsColor: '#1d4ed8',
      hairColor: '#18181b',
      eyeColor: '#292524',
      accentColor: '#dc2626',
      hasHairPhysics: false,
      hasClothPhysics: false,
      buildExtras: (b: SkinnedMeshBuilder) => {
        // موی ژل‌زده جلو
        b.addBox(0, 1.75, 0.085, 0.14, 0.045, 0.055, 'hair', BONE_INDEX.Head);

        // کلاه کپ قرمز برعکس (نقاب به سمت پشت سر)
        b.addEllipsoid(0, 1.755, -0.005, 0.114, 0.082, 0.118, 'accent', BONE_INDEX.Head, 7, 10, 1);
        b.addBox(0, 1.73, -0.135, 0.14, 0.014, 0.095, 'accent', BONE_INDEX.Head, BONE_INDEX.Head, 0, 1);

        // دستبند ورزشی روی مچ چپ
        b.addTaperedCylinder(-0.214, 0.94, 0.975, 0, 0.042, 0.042, 'accent', BONE_INDEX.LeftHand, BONE_INDEX.LeftLowerArm, 8, 1, 4);

        // اسکیت سیاه با چرخ‌های رنگی زیر هر دو پا
        for (const side of [-1, 1] as const) {
          const sx = side * 0.1;
          const skateBone = side < 0 ? BONE_INDEX.LeftSkate : BONE_INDEX.RightSkate;
          const footBone = side < 0 ? BONE_INDEX.LeftFoot : BONE_INDEX.RightFoot;
          b.addBox(sx, 0.025, 0.045, 0.082, 0.032, 0.24, 'hair', skateBone, footBone, 0.3, 1);
          // چهار چرخ رنگی اسکیت
          for (const wz of [-0.04, 0.015, 0.07, 0.125]) {
            b.addEllipsoid(sx, 0.012, wz, 0.016, 0.022, 0.022, 'accent', skateBone, 5, 6, 4);
          }
        }
      },
    });

    return Yousef.cachedModel;
  }
}
