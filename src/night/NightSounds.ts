import type { AudioManager } from '@/audio/AudioManager';
import { MathUtils } from '@/math/MathUtils';
import type { NightState } from './NightState';
import type { NightPhase } from './types';

/**
 * مدیریت لایه‌های صوتی شبانه، تغییر حس صوتی در ۴ فاز شب، صدای رویدادها و افکت انتقال بین شب‌ها
 */
export class NightSounds {
  private readonly audioManager: AudioManager;
  public baseAmbience: GainNode | null = null;
  public citySounds: GainNode | null = null;
  public crowdSounds: GainNode | null = null;
  public windSounds: GainNode | null = null;
  public readonly eventSounds: Map<string, AudioBuffer> = new Map();

  private currentPhase: NightPhase = 'EARLY_NIGHT';
  private cityIntensity = 0.7;
  private crowdIntensity = 0.5;
  private initialized = false;

  public constructor(audioManager: AudioManager) {
    this.audioManager = audioManager;
  }

  public async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;
  }

  /** تنظیم پویا و سبک لایه‌های صوتی شب بر اساس وضعیت شب و فاز جاری */
  public update(_dt: number, state: NightState): void {
    if (!this.initialized) return;
    if (state.atmosphere.phase !== this.currentPhase) {
      this.setPhase(state.atmosphere.phase);
    }
    const targetCrowd = MathUtils.clamp(state.crowdSize / 2500, 0.25, 1.0);
    this.setCrowdIntensity(targetCrowd);
  }

  /** تغییر حس صوتی و حال‌وهوای موسیقی در چهار فاز شب (آغاز شب، نیمه‌شب، پاس دوم، سپیده‌دم) */
  public setPhase(phase: NightPhase): void {
    this.currentPhase = phase;
    if (phase === 'EARLY_NIGHT') {
      this.setCityIntensity(0.75);
      this.audioManager.setMood('tense');
    } else if (phase === 'MIDNIGHT') {
      this.setCityIntensity(0.9);
      this.audioManager.setMood('epic');
    } else if (phase === 'LATE_NIGHT') {
      this.setCityIntensity(0.45);
      this.audioManager.setMood('mournful');
    } else {
      // PRE_DAWN: سکوت سپیده‌دم و امید
      this.setCityIntensity(0.35);
      this.audioManager.setMood('calm');
      this.playDawnChime();
    }
  }

  /** پخش صدای پروسیجرال کوتاه برای رویدادهای شبانه یا انتقال شب */
  public playEventSound(eventType: string): void {
    const nodes = this.audioManager.getDialogueAudioNodes();
    if (!nodes) return;
    const { ctx: context, sfxGain: destination } = nodes;
    if (context.state !== 'running') return;

    const now = context.currentTime;
    const osc = context.createOscillator();
    const gain = context.createGain();

    if (eventType === 'EXPLOSION') {
      this.audioManager.playThunder(140);
      return;
    }

    if (eventType === 'TRANSITION') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(330, now + 0.9);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.08, now + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.2);
      osc.connect(gain).connect(destination);
      osc.start(now);
      osc.stop(now + 1.25);
      return;
    }

    // نغمه ملایم اعلان رویداد شبانه
    const baseFreq = eventType === 'CHANT' || eventType === 'GATHERING' ? 440 : 352;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, now + 0.28);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);
    osc.connect(gain).connect(destination);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  public setCityIntensity(intensity: number): void {
    this.cityIntensity = MathUtils.clamp(intensity, 0, 1);
    if (this.citySounds) this.citySounds.gain.value = this.cityIntensity;
  }

  public setCrowdIntensity(intensity: number): void {
    this.crowdIntensity = MathUtils.clamp(intensity, 0, 1);
    if (this.crowdSounds) this.crowdSounds.gain.value = this.crowdIntensity;
  }

  public dispose(): void {
    this.eventSounds.clear();
    this.baseAmbience = null;
    this.citySounds = null;
    this.crowdSounds = null;
    this.windSounds = null;
    this.initialized = false;
  }

  /** نوای بسیار لطیف سپیده‌دم (PRE_DAWN) */
  private playDawnChime(): void {
    const nodes = this.audioManager.getDialogueAudioNodes();
    if (!nodes || nodes.ctx.state !== 'running') return;
    const { ctx: context, sfxGain: destination } = nodes;
    const now = context.currentTime;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.6);
    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.9);
    osc.connect(gain).connect(destination);
    osc.start(now);
    osc.stop(now + 0.95);
  }
}
