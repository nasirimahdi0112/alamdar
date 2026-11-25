import CROWD_CONFIG from '@/config/crowdConfig';
import { Vec3 } from '@/math/Vec3';
import type { ClothingStyle } from '../types';

/** پالت رنگ پوست واقع‌گرایانه ایرانی (۵ طیف طبیعی) */
export const SKIN_TONES: readonly Vec3[] = [
  new Vec3(0.93, 0.78, 0.67),
  new Vec3(0.88, 0.71, 0.58),
  new Vec3(0.82, 0.64, 0.50),
  new Vec3(0.75, 0.56, 0.43),
  new Vec3(0.68, 0.49, 0.37),
];

/** پالت رنگ مو (مشکی، قهوه‌ای تیره، قهوه‌ای، جوگندمی، سفید) */
export const HAIR_COLORS = {
  BLACK: new Vec3(0.09, 0.08, 0.08),
  DARK_BROWN: new Vec3(0.22, 0.14, 0.10),
  BROWN: new Vec3(0.35, 0.23, 0.15),
  SALT_PEPPER: new Vec3(0.48, 0.47, 0.46),
  WHITE: new Vec3(0.82, 0.81, 0.79),
} as const;

/**
 * مدیریت تنوع لباس‌ها، رنگ‌بندی و لوازم جانبی متناسب با سبک پوشاک هر گروه سنی
 */
export class ClothingVariations {
  /** انتخاب رنگ لباس از پالت پیکربندی با کمی تنوع نوری طبیعی */
  public static pickColor(style: ClothingStyle, isChild = false): Vec3 {
    if (style === 'religious') {
      return new Vec3(0.14 + Math.random() * 0.08, 0.14 + Math.random() * 0.08, 0.17 + Math.random() * 0.08);
    }
    if (isChild) {
      const childPalette: ReadonlyArray<readonly [number, number, number]> = [
        [0.25, 0.52, 0.68],
        [0.65, 0.32, 0.28],
        [0.28, 0.55, 0.34],
        [0.72, 0.58, 0.24],
        [0.42, 0.35, 0.58],
      ];
      const c = childPalette[Math.floor(Math.random() * childPalette.length)];
      return new Vec3(c[0], c[1], c[2]);
    }
    const base = CROWD_CONFIG.CLOTHING.COLORS[Math.floor(Math.random() * CROWD_CONFIG.CLOTHING.COLORS.length)];
    const jitter = (Math.random() - 0.5) * 0.08;
    return new Vec3(
      Math.min(0.85, Math.max(0.1, base[0] + jitter)),
      Math.min(0.85, Math.max(0.1, base[1] + jitter)),
      Math.min(0.85, Math.max(0.1, base[2] + jitter))
    );
  }

  /** انتخاب سبک لباس بر اساس جنسیت و رده سنی */
  public static pickStyle(isFemale: boolean, isElder: boolean, isChild: boolean): ClothingStyle {
    if (isChild) return 'casual';
    const r = Math.random();
    if (isElder) {
      if (isFemale) return r < 0.55 ? 'religious' : r < 0.85 ? 'traditional' : 'formal';
      return r < 0.45 ? 'formal' : r < 0.8 ? 'traditional' : 'casual';
    }
    if (isFemale) {
      if (r < 0.42) return 'casual';
      if (r < 0.68) return 'formal';
      if (r < 0.84) return 'traditional';
      return 'religious';
    }
    if (r < 0.55) return 'casual';
    if (r < 0.82) return 'formal';
    if (r < 0.94) return 'traditional';
    return 'religious';
  }

  /** انتخاب لوازم جانبی سازگار با سن، جنسیت و سبک پوشاک */
  public static pickAccessories(
    isFemale: boolean,
    isElder: boolean,
    isChild: boolean,
    style: ClothingStyle
  ): string[] {
    const items: string[] = [];
    if (isChild) {
      if (Math.random() < 0.45) items.push('backpack');
      if (Math.random() < 0.25) items.push('hat');
      return items;
    }
    if (isFemale) {
      if (style === 'religious') {
        items.push('chador');
      } else {
        items.push('scarf');
      }
      if (Math.random() < 0.45) items.push('bag');
      if (Math.random() < (isElder ? 0.45 : 0.16)) items.push('glasses');
      return items;
    }
    if (isElder) {
      if (Math.random() < 0.52) items.push('glasses');
      if (Math.random() < 0.35) items.push('cane');
      if (Math.random() < 0.25) items.push('hat');
    } else {
      if (Math.random() < 0.22) items.push('glasses');
      if (Math.random() < 0.18) items.push('hat');
      if (Math.random() < 0.25) items.push('backpack');
    }
    return items;
  }
}
