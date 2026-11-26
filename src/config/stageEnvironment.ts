import type { MoodType } from '@/audio/types';
import type { WeatherType } from '@/weather/types';

/**
 * پروفایل محیطی هر مرحله (اپیزود ۱ تا ۱۰):
 * فاکتورهایی که مستقیماً توسط روایت و طراحی مرحله تعیین می‌شوند (آب‌وهوا، باد، تراکم جمعیت، حال‌وهوای صوتی و خط موشک آسمان)
 */
export interface StageEnvironmentProfile {
  readonly episodeNumber: number;
  readonly title: string;
  readonly weather: WeatherType;
  readonly weatherLabel: string;
  readonly windStrength: number;
  readonly windDirection: readonly [number, number, number];
  readonly windDirectionLabel: string;
  readonly windFrequency: number;
  readonly windAmplitude: number;
  readonly targetCrowdSize: number;
  readonly crowdScaleLabel: string;
  readonly initialMorale: number;
  readonly mood: MoodType;
  readonly enableRocketStreak: boolean;
  readonly atmosphereNote: string;
}

/**
 * پیکربندی کامل محیط ۱۰ اپیزود بازی «علم‌دار: ۲۰۰ شب حماسه»
 */
export const STAGE_ENVIRONMENTS: Readonly<Record<number, StageEnvironmentProfile>> = {
  1: {
    episodeNumber: 1,
    title: 'شب اول',
    weather: 'CLEAR',
    weatherLabel: 'آسمان صاف شبانه',
    windStrength: 2.1,
    windDirection: [1.0, 0, 0.3],
    windDirectionLabel: 'شرقی-جنوب‌شرقی',
    windFrequency: 0.48,
    windAmplitude: 1.3,
    targetCrowdSize: 160,
    crowdScaleLabel: 'تجمع آغازین میدان',
    initialMorale: 54,
    mood: 'tense',
    enableRocketStreak: true,
    atmosphereNote: 'شب نخست حمله؛ آسمان صاف و نسیم آرام در میدان مرکزی.',
  },
  2: {
    episodeNumber: 2,
    title: 'اولین پرچم',
    weather: 'CLOUDY',
    weatherLabel: 'ابری و خنک',
    windStrength: 3.4,
    windDirection: [0.9, 0, -0.4],
    windDirectionLabel: 'شرقی-شمال‌شرقی',
    windFrequency: 0.62,
    windAmplitude: 1.7,
    targetCrowdSize: 380,
    crowdScaleLabel: 'شکل‌گیری هسته مقاومت',
    initialMorale: 62,
    mood: 'calm',
    enableRocketStreak: true,
    atmosphereNote: 'باد پیوسته پرچم را برافراشته نگه می‌دارد و مردم به میدان می‌پیوندند.',
  },
  3: {
    episodeNumber: 3,
    title: 'خیابان‌های بیدار',
    weather: 'FOG',
    weatherLabel: 'مه شبانه خیابان‌ها',
    windStrength: 2.8,
    windDirection: [-0.7, 0, 0.7],
    windDirectionLabel: 'جنوب‌غربی',
    windFrequency: 0.55,
    windAmplitude: 1.45,
    targetCrowdSize: 680,
    crowdScaleLabel: 'گسترش در محله‌ها',
    initialMorale: 65,
    mood: 'tense',
    enableRocketStreak: true,
    atmosphereNote: 'مه غلیظ در کوچه‌ها و خیابان‌های بیدار؛ دید محدود اما همبستگی بالا.',
  },
  4: {
    episodeNumber: 4,
    title: 'باران و پرچم',
    weather: 'RAIN_HEAVY',
    weatherLabel: 'باران شدید مقاومتی',
    windStrength: 4.8,
    windDirection: [0.8, 0, 0.6],
    windDirectionLabel: 'جنوب‌شرقی تند',
    windFrequency: 0.78,
    windAmplitude: 2.15,
    targetCrowdSize: 960,
    crowdScaleLabel: 'ایستادگی زیر باران',
    initialMorale: 60,
    mood: 'mournful',
    enableRocketStreak: false,
    atmosphereNote: 'باران سنگین پارچه پرچم را خیس و سنگین می‌کند؛ مردم زیر باران کنار پرچم می‌ایستند.',
  },
  5: {
    episodeNumber: 5,
    title: '۴۰۰ شهر',
    weather: 'CLEAR',
    weatherLabel: 'آسمان پرستاره و شفاف',
    windStrength: 3.7,
    windDirection: [0.4, 0, -0.9],
    windDirectionLabel: 'شمال‌شرقی',
    windFrequency: 0.66,
    windAmplitude: 1.8,
    targetCrowdSize: 1500,
    crowdScaleLabel: 'خیزش سراسری شهرها',
    initialMorale: 74,
    mood: 'epic',
    enableRocketStreak: true,
    atmosphereNote: 'خبر قیام هم‌زمان ۴۰۰ شهر روحیه میدان را اوج می‌دهد.',
  },
  6: {
    episodeNumber: 6,
    title: 'سقوط و برخاستن',
    weather: 'SNOW_LIGHT',
    weatherLabel: 'بارش برف شبانه',
    windStrength: 4.2,
    windDirection: [-0.9, 0, -0.3],
    windDirectionLabel: 'شمال‌غربی سرد',
    windFrequency: 0.72,
    windAmplitude: 1.9,
    targetCrowdSize: 1150,
    crowdScaleLabel: 'آزمون سرمای سخت',
    initialMorale: 56,
    mood: 'mournful',
    enableRocketStreak: false,
    atmosphereNote: 'برف آرام بر سنگفرش می‌نشیند و گام‌ها سنگین‌تر می‌شوند.',
  },
  7: {
    episodeNumber: 7,
    title: 'شب دویستم',
    weather: 'CLOUDY',
    weatherLabel: 'ابری با باد حماسی',
    windStrength: 5.2,
    windDirection: [1.0, 0, 0.15],
    windDirectionLabel: 'شرقی نیرومند',
    windFrequency: 0.86,
    windAmplitude: 2.35,
    targetCrowdSize: 2600,
    crowdScaleLabel: 'تجمع باشکوه شب دویستم',
    initialMorale: 82,
    mood: 'epic',
    enableRocketStreak: true,
    atmosphereNote: 'دویست شب ایستادگی؛ باد نیرومند پرچم را در اوج به اهتزاز درمی‌آورد.',
  },
  8: {
    episodeNumber: 8,
    title: 'علم بر زمین نمی‌ماند',
    weather: 'STORM',
    weatherLabel: 'طوفان و رعد و برق',
    windStrength: 7.4,
    windDirection: [-0.85, 0, 0.5],
    windDirectionLabel: 'طوفانی جنوب‌غربی',
    windFrequency: 1.15,
    windAmplitude: 3.0,
    targetCrowdSize: 2200,
    crowdScaleLabel: 'پایداری در قلب طوفان',
    initialMorale: 75,
    mood: 'epic',
    enableRocketStreak: true,
    atmosphereNote: 'سخت‌ترین شب؛ طوفان شدید، رعد و برق و تندباد پرچم را به چالش می‌کشد.',
  },
  9: {
    episodeNumber: 9,
    title: 'خاطره‌ها',
    weather: 'CLEAR',
    weatherLabel: 'شب آرام و صاف',
    windStrength: 1.8,
    windDirection: [0.6, 0, 0.8],
    windDirectionLabel: 'نسیم آرام جنوبی',
    windFrequency: 0.4,
    windAmplitude: 1.0,
    targetCrowdSize: 1650,
    crowdScaleLabel: 'شمع‌ها و یادمان‌ها',
    initialMorale: 70,
    mood: 'calm',
    enableRocketStreak: false,
    atmosphereNote: 'نسیمی ملایم در سکوت شب پس از طوفان؛ زمان مرور خاطره‌ها و پیوندها.',
  },
  10: {
    episodeNumber: 10,
    title: 'فردا',
    weather: 'CLEAR',
    weatherLabel: 'سپیده‌دم صاف و روشن',
    windStrength: 2.9,
    windDirection: [0.85, 0, 0.5],
    windDirectionLabel: 'نسیم سپیده‌دم',
    windFrequency: 0.52,
    windAmplitude: 1.4,
    targetCrowdSize: 3500,
    crowdScaleLabel: 'دریای جمعیت سپیده‌دم',
    initialMorale: 92,
    mood: 'epic',
    enableRocketStreak: false,
    atmosphereNote: 'آغاز فردا؛ میدان پر از جمعیت است و پرچم در نسیم سپیده‌دم می‌درخشد.',
  },
};

/**
 * دریافت پروفایل محیطی یک مرحله (با بازگشت امن به مرحله ۱ در صورت شماره نامعتبر)
 */
export function getStageEnvironment(episodeNumber: number): StageEnvironmentProfile {
  return STAGE_ENVIRONMENTS[episodeNumber] ?? STAGE_ENVIRONMENTS[1];
}
