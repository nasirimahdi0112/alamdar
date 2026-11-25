import DIALOGUE_CONFIG from '@/config/dialogueConfig';
import type { Emotion } from '@/dialogue/types';
import type { CharacterId } from '@/narrative/types';

interface VoiceProfile {
  readonly baseFreq: number;
  readonly formantFreq: number;
  readonly timbre: OscillatorType;
  readonly tempo: number;
}

const VOICE_PROFILES: Readonly<Record<string, VoiceProfile>> = {
  female_young: { baseFreq: 270, formantFreq: 1450, timbre: 'triangle', tempo: 1.15 },
  female_middle: { baseFreq: 225, formantFreq: 1220, timbre: 'triangle', tempo: 1.0 },
  male_young: { baseFreq: 165, formantFreq: 980, timbre: 'sawtooth', tempo: 1.12 },
  male_middle: { baseFreq: 138, formantFreq: 860, timbre: 'sawtooth', tempo: 0.96 },
  male_mature: { baseFreq: 122, formantFreq: 760, timbre: 'triangle', tempo: 0.88 },
  male_elder: { baseFreq: 108, formantFreq: 690, timbre: 'sine', tempo: 0.82 },
  narrator: { baseFreq: 116, formantFreq: 640, timbre: 'sine', tempo: 0.86 },
  none: { baseFreq: 180, formantFreq: 950, timbre: 'sine', tempo: 1.0 },
};

/**
 * مدیر صدای شخصیت‌ها با سنتز فرمنت پروسیجرال (زیرساخت آماده برای افزودن فایل‌های دوبله در آینده)
 */
export class VoiceManager {
  private ctx: AudioContext | null = null;
  private outputNode: AudioNode | null = null;
  private enabled = true;
  private lastSyllableAt = 0;

  public attachContext(ctx: AudioContext, destination: AudioNode): void {
    this.ctx = ctx;
    this.outputNode = destination;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  /** دریافت پروفایل صوتی اختصاصی شخصیت */
  public getVoiceProfile(characterId: CharacterId): VoiceProfile {
    const key = DIALOGUE_CONFIG.CHARACTERS[characterId]?.voice ?? 'none';
    return VOICE_PROFILES[key] ?? VOICE_PROFILES.none;
  }

  /** تولید هجای کوتاه و ظریف متناسب با شخصیت و احساس برای همراهی با انیمیشن تایپ */
  public playCharacterSyllable(characterId: CharacterId, emotion: Emotion = 'neutral'): void {
    if (!this.enabled || !this.ctx || !this.outputNode || this.ctx.state !== 'running') {
      return;
    }
    const now = this.ctx.currentTime;
    if (now - this.lastSyllableAt < 0.048) return;
    this.lastSyllableAt = now;

    const profile = this.getVoiceProfile(characterId);
    const pitchMod =
      emotion === 'happy'
        ? 1.1
        : emotion === 'angry'
          ? 0.94
          : emotion === 'sad'
            ? 0.88
            : emotion === 'surprised'
              ? 1.18
              : emotion === 'fearful'
                ? 1.14
                : 1.0;

    const jitter = 0.95 + Math.random() * 0.1;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = profile.timbre;
    osc.frequency.setValueAtTime(profile.baseFreq * pitchMod * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(profile.baseFreq * pitchMod * 0.92, now + 0.042);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(profile.formantFreq * pitchMod, now);
    filter.Q.setValueAtTime(2.8, now);

    const vol = DIALOGUE_CONFIG.AUDIO.TYPE_SOUND_VOLUME * 0.16;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.outputNode);

    osc.start(now);
    osc.stop(now + 0.05);
  }

  /** پخش خط صوتی شخصیت (در نسخه فعلی آوای ملودیک کوتاه متناسب با شخصیت پخش می‌شود) */
  public playCharacterLine(characterId: CharacterId, _line: string, emotion: Emotion = 'neutral'): void {
    this.playCharacterSyllable(characterId, emotion);
  }

  public dispose(): void {
    this.ctx = null;
    this.outputNode = null;
  }
}
