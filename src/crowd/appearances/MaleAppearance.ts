import CROWD_CONFIG from '@/config/crowdConfig';
import type { BodyType, CrowdAppearance } from '../types';
import { ClothingVariations, HAIR_COLORS, SKIN_TONES } from './ClothingVariations';

/**
 * تولیدکننده ظاهر مردان جوان و میانسال در جمعیت (۸ مدل مو و تناسب اندام متنوع)
 */
export class MaleAppearance {
  public static generate(ageGroup: 'young' | 'middle'): CrowdAppearance {
    const cfg = ageGroup === 'young' ? CROWD_CONFIG.CROWD_TYPES.MALE_YOUNG : CROWD_CONFIG.CROWD_TYPES.MALE_MIDDLE;
    const baseHeight = cfg.height[0] + Math.random() * (cfg.height[1] - cfg.height[0]);
    const height = baseHeight * (0.95 + Math.random() * 0.1);

    const rBody = Math.random();
    const bodyType: BodyType =
      ageGroup === 'young'
        ? rBody < 0.4 ? 'slim' : rBody < 0.88 ? 'average' : 'heavy'
        : rBody < 0.2 ? 'slim' : rBody < 0.72 ? 'average' : 'heavy';

    const skinColor = SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)].clone();
    const hairColor =
      ageGroup === 'young'
        ? (Math.random() < 0.65 ? HAIR_COLORS.BLACK : Math.random() < 0.85 ? HAIR_COLORS.DARK_BROWN : HAIR_COLORS.BROWN).clone()
        : (Math.random() < 0.4 ? HAIR_COLORS.BLACK : Math.random() < 0.75 ? HAIR_COLORS.DARK_BROWN : HAIR_COLORS.SALT_PEPPER).clone();

    const clothingStyle = ClothingVariations.pickStyle(false, false, false);
    const clothingColor = ClothingVariations.pickColor(clothingStyle, false);
    const accessories = ClothingVariations.pickAccessories(false, false, false, clothingStyle);

    return {
      height,
      bodyType,
      skinColor,
      hairColor,
      hairStyle: Math.floor(Math.random() * 8), // ۸ مدل مو برای مردان
      clothingColor,
      clothingStyle,
      accessories,
      isFemale: false,
      isChild: false,
      isElder: false,
      hasChador: false,
    };
  }
}
