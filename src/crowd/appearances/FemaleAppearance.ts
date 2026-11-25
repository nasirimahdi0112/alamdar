import CROWD_CONFIG from '@/config/crowdConfig';
import type { BodyType, CrowdAppearance } from '../types';
import { ClothingVariations, HAIR_COLORS, SKIN_TONES } from './ClothingVariations';

/**
 * تولیدکننده ظاهر زنان جوان و میانسال در جمعیت (۱۰ مدل مو/پوشش سر و پوشاک متنوع ایرانی)
 */
export class FemaleAppearance {
  public static generate(ageGroup: 'young' | 'middle'): CrowdAppearance {
    const cfg = ageGroup === 'young' ? CROWD_CONFIG.CROWD_TYPES.FEMALE_YOUNG : CROWD_CONFIG.CROWD_TYPES.FEMALE_MIDDLE;
    const baseHeight = cfg.height[0] + Math.random() * (cfg.height[1] - cfg.height[0]);
    const height = baseHeight * (0.95 + Math.random() * 0.1);

    const rBody = Math.random();
    const bodyType: BodyType =
      ageGroup === 'young'
        ? rBody < 0.45 ? 'slim' : rBody < 0.9 ? 'average' : 'heavy'
        : rBody < 0.25 ? 'slim' : rBody < 0.78 ? 'average' : 'heavy';

    const skinColor = SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)].clone();
    const hairColor = (
      Math.random() < 0.55 ? HAIR_COLORS.BLACK : Math.random() < 0.85 ? HAIR_COLORS.DARK_BROWN : HAIR_COLORS.BROWN
    ).clone();

    const clothingStyle = ClothingVariations.pickStyle(true, false, false);
    const clothingColor = ClothingVariations.pickColor(clothingStyle, false);
    const accessories = ClothingVariations.pickAccessories(true, false, false, clothingStyle);

    return {
      height,
      bodyType,
      skinColor,
      hairColor,
      hairStyle: Math.floor(Math.random() * 10), // ۱۰ مدل مو و شال/روسری
      clothingColor,
      clothingStyle,
      accessories,
      isFemale: true,
      isChild: false,
      isElder: false,
      hasChador: accessories.includes('chador'),
    };
  }
}
