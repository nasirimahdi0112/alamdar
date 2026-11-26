import type { Vec3 } from '@/math/Vec3';
import type { WeatherType } from '@/weather/types';
import type { MemoryEntry } from '@/memory/MemoryEntry';
import type { NightEvent } from './NightEvent';

/** فازهای چهارگانه زمانی هر شب (از ساعت ۲۱ تا ۵ صبح) */
export type NightPhase = 'EARLY_NIGHT' | 'MIDNIGHT' | 'LATE_NIGHT' | 'PRE_DAWN';

/** انواع هفت‌گانه رویدادهای پویا در طول هر شب */
export type NightEventType =
  | 'EXPLOSION'
  | 'CHANT'
  | 'GATHERING'
  | 'ARRIVAL'
  | 'DEPARTURE'
  | 'WEATHER'
  | 'PERSONAL';

/** وضعیت پرچم ایران در جریان شب */
export type FlagStatus = 'RAISED' | 'CARRIED' | 'FALLEN' | 'GUARDED';

/** انواع انتقال بصری بین شب‌ها */
export type TransitionType = 'FadeToBlack' | 'Sunrise' | 'TimeLapse';

/** اثر یک رویداد شبانه بر روحیه، جمعیت، تخریب یا آب‌وهوا */
export interface EventEffect {
  readonly kind: 'morale' | 'crowd' | 'destruction' | 'weather' | 'chant' | 'dialogue';
  readonly value: number;
  readonly label: string;
  readonly weatherType?: WeatherType;
}

/** پیکربندی ساخت یک رویداد شبانه */
export interface NightEventConfig {
  readonly id?: string;
  readonly type: NightEventType;
  readonly title: string;
  readonly description: string;
  readonly time: number;
  readonly location?: Vec3 | null;
  readonly importance?: number;
  readonly effects?: EventEffect[];
  readonly duration?: number;
}

/** وضعیت لحظه‌ای جو بصری شب */
export interface AtmosphereState {
  moonPhase: number;
  starDensity: number;
  ambientLight: number;
  cityLights: number;
  fogDensity: number;
  colorTemperature: number;
  skyDarkness: number;
  phase: NightPhase;
}

/** ورودی گزارش ثبت‌شده در NightLog */
export interface LogEntryData {
  readonly timestamp: number;
  readonly night: number;
  readonly type: string;
  readonly title: string;
  readonly description: string;
  readonly location: Vec3 | null;
  readonly importance: number;
  readonly tags: string[];
}

/** رکورد آرشیوی کامل یک شب سپری‌شده */
export interface NightRecordData {
  readonly nightNumber: number;
  readonly startTime: number;
  readonly endTime: number;
  readonly events: NightEvent[];
  readonly weather: WeatherType;
  readonly crowdSize: number;
  readonly morale: number;
  readonly flagStatus: FlagStatus;
  readonly playerActions: string[];
  readonly memories: MemoryEntry[];
}

/** پل اتصال سیستم شب به سایر زیرسیستم‌های جهان بازی */
export interface NightWorldBridge {
  readonly getCrowdSize: () => number;
  readonly getMorale: () => number;
  readonly getFlagStatus: () => FlagStatus;
  readonly getPlayerPosition: () => Vec3;
  readonly getPlayerState: () => string;
  readonly getWeatherType: () => WeatherType;
  readonly onCrowdMoraleDelta?: (delta: number, pos: Vec3) => void;
  readonly onCrowdEvent?: (eventName: string) => void;
  readonly onNightStarted?: (nightNumber: number, atmosphere: AtmosphereState) => void;
  readonly onAtmosphereUpdated?: (atmosphere: AtmosphereState, nightNumber: number) => void;
  readonly onDestructionAdded?: (location: Vec3, level: number) => void;
}
