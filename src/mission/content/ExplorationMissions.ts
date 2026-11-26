import { CITY_LANDMARKS, type CityLandmarkDef } from '@/config/cityLandmarks';
import type { MissionConfig } from '@/mission/types';

export type CityLandmarkSpec = CityLandmarkDef;
export { CITY_LANDMARKS };

/** ۳۰ مأموریت اکتشافی همگام با ۳۰ مکان واقعی و بدون برخورد شهر سه‌بعدی */
export const EXPLORATION_MISSIONS: readonly MissionConfig[] = CITY_LANDMARKS.map((lm, index) => ({
  id: `exp_${lm.id}`,
  title: `کشف ${lm.name}`,
  description: lm.description,
  type: 'COLLECTION',
  episode: lm.episode,
  act: 1,
  category: 'exploration',
  location: lm.location,
  tags: ['اکتشاف', 'مکان‌ها'],
  objectives: [
    {
      id: `exp_${lm.id}_o1`,
      type: 'EXPLORE',
      description: `از «${lm.name}» بازدید کن`,
      targetValue: 1,
      location: lm.location,
      radius: 10,
      targetEntity: lm.id,
    },
  ],
  rewards: [
    {
      id: `rw_exp_${lm.id}_xp`,
      type: 'xp',
      amount: 45 + (index % 4) * 10,
      description: `${45 + (index % 4) * 10} امتیاز تجربه`,
      rarity: index >= 20 ? 'rare' : 'common',
    },
  ],
}));
