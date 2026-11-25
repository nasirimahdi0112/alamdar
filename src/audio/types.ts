/**
 * انواع و اینترفیس‌های سیستم صوتی پروسیجرال بازی علم‌دار
 */

/** حالت‌های اصلی سیستم صوتی */
export type AudioState = 'silent' | 'ambient' | 'full' | 'cinematic';

/** حالات احساسی برای موسیقی و محیط شب */
export type MoodType = 'calm' | 'tense' | 'epic' | 'mournful' | 'hopeful';

/** نام کانال‌های میکسر صوتی */
export type ChannelName = 'master' | 'music' | 'ambient' | 'wind' | 'flag' | 'crowd' | 'sfx';

/** مشخصات یک نت موسیقی در مولد ملودی */
export interface Note {
  frequency: number;
  duration: number;
  velocity: number;
}

/** پیکربندی کلی موتور صوتی */
export interface AudioConfig {
  sampleRate: number;
  channels: Record<ChannelName, number>;
  reverb: {
    decay: number;
    preDelay: number;
    mix: number;
  };
}

/** رابط استاندارد لایه‌های صوتی قابل مدیریت */
export interface SoundLayer {
  id: string;
  gain: GainNode;
  enabled: boolean;
  start(): void;
  stop(): void;
  update(dt: number): void;
}

/** وضعیت عمومی نمایش‌داده‌شده در رابط کاربری */
export interface AudioStatusSnapshot {
  readonly unlocked: boolean;
  readonly muted: boolean;
  readonly state: AudioState;
  readonly musicVolume: number;
  readonly supported: boolean;
}
