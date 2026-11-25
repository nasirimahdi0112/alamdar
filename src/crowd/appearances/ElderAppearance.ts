import CROWD_CONFIG from '@/config/crowdConfig';
import type { BodyType, CrowdAppearance } from '../types';
import { ClothingVariations, HAIR_COLORS, SKIN_TONES } from './ClothingVariations';

/**
 * تولیدکننده ظاهر سالمندان مرد و زن در جمعیت (موی سفید/جوگندمی، لباس سنتی/رسمی و عینک/عصا)
 */
export class ElderAppearance {
  public static generate(isFemale: boolean): CrowdAppearance {
    const cfg = isFemale ? CROWD_CONFIG.CROWD_TYPES.FEMALE_ELDER : CROWD_CONFIG.CROWD_TYPES.MALE_ELDER;
    const baseHeight = cfg.height[0] + Math.random() * (cfg.height[1] - cfg.height[0]);
    const height = baseHeight * (0.95 + Math.random() * 0.08);
    const rBody = Math.random();
    const bodyType: BodyType = rBody < 0.3 ? 'slim' : rBody < 0.78 ? 'average' : 'heavy';

    const skinColor = SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)].clone();
    const hairColor = (Math.random() < 0.55 ? HAIR_COLORS.WHITE : HAIR_COLORS.SALT_PEPPER).clone();

    const clothingStyle = ClothingVariations.pickStyle(isFemale, true, false);
    const clothingColor = ClothingVariations.pickColor(clothingStyle, false);
    const accessories = ClothingVariations.pickAccessories(isFemale, true, false, clothingStyle);

    return {
      height,
      bodyType,
      skinColor,
      hairColor,
      hairStyle: Math.floor(Math.random() * (isFemale ? 10 : 8)),
      clothingColor,
      clothingStyle,
      accessories,
      isFemale,
      isChild: false,
      isElder: true,
      hasChador: isFemale && accessories.includes('chador'),
    };
  }
}
