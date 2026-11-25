import CROWD_CONFIG from '@/config/crowdConfig';
import type { CrowdAppearance, CrowdType } from '../types';
import { ChildAppearance } from './ChildAppearance';
import { ClothingVariations } from './ClothingVariations';
import { ElderAppearance } from './ElderAppearance';
import { FemaleAppearance } from './FemaleAppearance';
import { MaleAppearance } from './MaleAppearance';

const CROWD_TYPE_LIST: readonly CrowdType[] = [
  'MALE_YOUNG',
  'MALE_MIDDLE',
  'MALE_ELDER',
  'FEMALE_YOUNG',
  'FEMALE_MIDDLE',
  'FEMALE_ELDER',
  'CHILD',
];

/**
 * مولد مرکزی ظاهرهای متنوع و واقع‌گرایانه جمعیت با توزیع سنی و جنسیتی متعادل
 */
export class CrowdAppearanceGenerator {
  /** تولید ظاهر متناسب با نوع جمعیتی فرد */
  public static generate(type: CrowdType): CrowdAppearance {
    switch (type) {
      case 'MALE_YOUNG':
        return MaleAppearance.generate('young');
      case 'MALE_MIDDLE':
        return MaleAppearance.generate('middle');
      case 'MALE_ELDER':
        return ElderAppearance.generate(false);
      case 'FEMALE_YOUNG':
        return FemaleAppearance.generate('young');
      case 'FEMALE_MIDDLE':
        return FemaleAppearance.generate('middle');
      case 'FEMALE_ELDER':
        return ElderAppearance.generate(true);
      case 'CHILD':
        return ChildAppearance.generate();
    }
  }

  /** انتخاب تصادفی نوع جمعیت بر اساس وزن‌های استاندارد پیکربندی */
  public static pickWeightedType(): CrowdType {
    const r = Math.random();
    let acc = 0;
    for (let i = 0; i < CROWD_TYPE_LIST.length; i++) {
      const t = CROWD_TYPE_LIST[i];
      acc += CROWD_CONFIG.CROWD_TYPES[t].weight;
      if (r <= acc) {
        return t;
      }
    }
    return 'MALE_YOUNG';
  }

  public static generateMale(): CrowdAppearance {
    return Math.random() < 0.55 ? MaleAppearance.generate('young') : MaleAppearance.generate('middle');
  }

  public static generateFemale(): CrowdAppearance {
    return Math.random() < 0.57 ? FemaleAppearance.generate('young') : FemaleAppearance.generate('middle');
  }

  public static generateChild(): CrowdAppearance {
    return ChildAppearance.generate();
  }

  public static generateElder(): CrowdAppearance {
    return ElderAppearance.generate(Math.random() < 0.38);
  }

  /** تنوع‌بخشی مجدد به رنگ و سبک لباس یک ظاهر موجود */
  public static randomizeClothing(appearance: CrowdAppearance): void {
    const style = ClothingVariations.pickStyle(appearance.isFemale, appearance.isElder, appearance.isChild);
    appearance.clothingStyle = style;
    appearance.clothingColor.copy(ClothingVariations.pickColor(style, appearance.isChild));
  }

  /** تنوع‌بخشی مجدد به لوازم جانبی یک ظاهر موجود */
  public static randomizeAccessories(appearance: CrowdAppearance): void {
    appearance.accessories = ClothingVariations.pickAccessories(
      appearance.isFemale,
      appearance.isElder,
      appearance.isChild,
      appearance.clothingStyle
    );
    appearance.hasChador = appearance.isFemale && appearance.accessories.includes('chador');
  }
}
