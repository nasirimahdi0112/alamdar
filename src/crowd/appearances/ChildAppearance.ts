import CROWD_CONFIG from '@/config/crowdConfig';
import type { BodyType, CrowdAppearance } from '../types';
import { ClothingVariations, HAIR_COLORS, SKIN_TONES } from './ClothingVariations';

/**
 * تولیدکننده ظاهر کودکان و نوجوانان در جمعیت شبانه (قد ۱.۲۰ تا ۱.۵۰ متر و لباس رنگارنگ)
 */
export class ChildAppearance {
  public static generate(): CrowdAppearance {
    const cfg = CROWD_CONFIG.CROWD_TYPES.CHILD;
    const height = cfg.height[0] + Math.random() * (cfg.height[1] - cfg.height[0]);
    const isFemale = Math.random() < 0.48;
    const bodyType: BodyType = Math.random() < 0.65 ? 'slim' : 'average';

    const skinColor = SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)].clone();
    const hairColor = (Math.random() < 0.6 ? HAIR_COLORS.BLACK : HAIR_COLORS.DARK_BROWN).clone();
    const clothingStyle = ClothingVariations.pickStyle(isFemale, false, true);
    const clothingColor = ClothingVariations.pickColor(clothingStyle, true);
    const accessories = ClothingVariations.pickAccessories(isFemale, false, true, clothingStyle);

    return {
      height,
      bodyType,
      skinColor,
      hairColor,
      hairStyle: Math.floor(Math.random() * 6),
      clothingColor,
      clothingStyle,
      accessories,
      isFemale,
      isChild: true,
      isElder: false,
      hasChador: false,
    };
  }
}
