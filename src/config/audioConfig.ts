import type { AudioConfig, ChannelName } from '@/audio/types';

/**
 * ثابت‌ها و پیکربندی پیش‌فرض سیستم صوتی پروسیجرال علم‌دار
 */

export const SAMPLE_RATE = 44100;
export const MASTER_VOLUME = 0.8;
export const MAX_CONCURRENT_VOICES = 32;

export const CHANNELS: Readonly<Record<ChannelName, number>> = {
  master: 0.8,
  music: 0.6,
  ambient: 0.5,
  sfx: 0.7,
  wind: 0.55,
  flag: 0.65,
  crowd: 0.4,
};

export const REVERB = {
  decay: 2.5,
  preDelay: 0.03,
  mix: 0.3,
} as const;

export const WIND = {
  baseFrequency: 200,
  maxFrequency: 800,
  gustInterval: [2, 6] as readonly [number, number],
  turbulence: 0.4,
} as const;

export const FLAG = {
  flapThreshold: 1.5,
  maxFlapRate: 12,
  resonance: 0.7,
  maxConcurrentFlaps: 8,
  minFlapInterval: 0.05,
} as const;

export const MUSIC = {
  bpm: 72,
  scale: 'D minor' as const,
  rootFrequency: 146.83,
  layers: ['drone', 'melody', 'percussion'] as const,
} as const;

/** ساخت شیء پیکربندی صوتی کامل */
export function createAudioConfig(): AudioConfig {
  return {
    sampleRate: SAMPLE_RATE,
    channels: { ...CHANNELS },
    reverb: {
      decay: REVERB.decay,
      preDelay: REVERB.preDelay,
      mix: REVERB.mix,
    },
  };
}
