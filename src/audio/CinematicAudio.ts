import type { AudioManager } from '@/audio/AudioManager';
import type { CinematicMusicTrack, CutsceneDialogueLine } from '@/cinematic/types';

/** گام‌های موسیقی مقامی ایرانی و سینمایی (بر حسب فرکانس هرتز) */
const TRACK_SCALES: Record<Exclude<CinematicMusicTrack, 'silence'>, readonly number[]> = {
  main: [220, 246.94, 261.63, 293.66, 329.63, 349.23, 392.0, 440.0],
  epic: [146.83, 174.61, 196.0, 220.0, 261.63, 293.66, 349.23, 392.0],
  sad: [196.0, 207.65, 246.94, 261.63, 293.66, 311.13, 349.23, 392.0],
  fear: [110.0, 116.54, 138.59, 146.83, 164.81, 174.61, 207.65, 220.0],
  hope: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25],
  piano: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33],
};

/**
 * سیستم صوتی پروسیجرال کات‌سین‌ها: موسیقی سینمایی (اصلی، حماسی، غم‌انگیز، ترس، امید، پیانو)،
 * جلوه‌های صوتی ویژه (انفجار، آژیر، ضربان قلب، شعار، باران، رعد، پرچم) و کاهش صدای محیط
 */
export class CinematicAudio {
  private readonly audioManager: AudioManager;
  private musicInterval: number | null = null;
  private currentTrack: CinematicMusicTrack = 'silence';
  private noteStep = 0;
  private ambientDuckGain: GainNode | null = null;
  private activeNodes: Set<AudioNode> = new Set();

  public constructor(audioManager: AudioManager) {
    this.audioManager = audioManager;
  }

  /** آغاز کات‌سین: کاهش صدای محیط بازی و شروع تم موسیقی */
  public startCutscene(track: CinematicMusicTrack = 'main'): void {
    this.audioManager.setCinematicDucking(true);
    const nodes = this.audioManager.getDialogueAudioNodes();
    if (nodes) {
      this.ambientDuckGain = nodes.ambientGain;
    }
    this.playMusic(track);
  }

  /** پایان کات‌سین: توقف موسیقی سینمایی و بازگرداندن صدای محیط */
  public endCutscene(): void {
    this.stopMusic();
    this.audioManager.setCinematicDucking(false);
    this.ambientDuckGain = null;
  }

  /** پخش پروسیجرال یکی از تم‌های موسیقی کات‌سین */
  public playMusic(trackId: string): void {
    const normalized = this.normalizeTrack(trackId);
    if (normalized === this.currentTrack && this.musicInterval !== null) return;
    this.stopMusic();
    this.currentTrack = normalized;
    if (normalized === 'silence') return;

    const tempoMs =
      normalized === 'epic'
        ? 460
        : normalized === 'fear'
          ? 700
          : normalized === 'sad' || normalized === 'piano'
            ? 820
            : 620;

    this.noteStep = 0;
    this.playMusicBeat(normalized);
    this.musicInterval = window.setInterval(() => {
      this.playMusicBeat(normalized);
    }, tempoMs);
  }

  /** پخش جلوه صوتی پروسیجرال ویژه کات‌سین */
  public playSFX(sfxId: string): void {
    const nodes = this.audioManager.getDialogueAudioNodes();
    if (!nodes) return;
    const { ctx, sfxGain } = nodes;
    const now = ctx.currentTime;

    switch (sfxId) {
      case 'explosion':
        this.playExplosion(ctx, sfxGain, now, 0.42);
        break;
      case 'distant_explosion':
        this.playExplosion(ctx, sfxGain, now, 0.24);
        break;
      case 'siren':
      case 'fire_truck':
        this.playSiren(ctx, sfxGain, now, sfxId === 'fire_truck' ? 680 : 520);
        break;
      case 'heartbeat':
        this.playHeartbeat(ctx, sfxGain, now);
        break;
      case 'breath':
      case 'rain_start':
      case 'crowd_murmur':
        this.playNoiseSweep(ctx, sfxGain, now, sfxId === 'crowd_murmur' ? 420 : 1200, 1.3, 0.14);
        break;
      case 'thunder':
        this.audioManager.playThunder(140);
        break;
      case 'chant_start':
      case 'flag_rise':
        this.playHarmonicSwell(ctx, sfxGain, now, sfxId === 'flag_rise' ? 293.66 : 220);
        break;
      case 'school_bell':
      case 'phone_ring':
        this.playBell(ctx, sfxGain, now, sfxId === 'school_bell' ? 880 : 1120);
        break;
      case 'footsteps':
        this.audioManager.playCharacterFootstep('asphalt', 4.2);
        break;
      default:
        this.playSoftCue(ctx, sfxGain, now, 330);
        break;
    }
  }

  /** نوای کوتاه و لطیف همراه با آغاز هر خط دیالوگ/زیرنویس در کات‌سین */
  public playDialogue(line: CutsceneDialogueLine): void {
    const nodes = this.audioManager.getDialogueAudioNodes();
    if (!nodes) return;
    const { ctx, sfxGain } = nodes;
    const baseFreq = line.speaker.includes('سارا')
      ? 420
      : line.speaker.includes('حاج')
        ? 230
        : line.speaker.includes('مهدی')
          ? 275
          : line.speaker.includes('فاطمه')
            ? 380
            : line.speaker.includes('یوسف')
              ? 350
              : 310;
    this.playSoftCue(ctx, sfxGain, ctx.currentTime, baseFreq);
  }

  public getAmbientDuckGain(): GainNode | null {
    return this.ambientDuckGain;
  }

  public stopAll(): void {
    this.stopMusic();
    this.activeNodes.clear();
  }

  public dispose(): void {
    this.endCutscene();
    this.stopAll();
  }

  private stopMusic(): void {
    if (this.musicInterval !== null) {
      window.clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
    this.currentTrack = 'silence';
  }

  private normalizeTrack(id: string): CinematicMusicTrack {
    const valid: readonly CinematicMusicTrack[] = ['main', 'epic', 'sad', 'fear', 'hope', 'piano', 'silence'];
    return (valid as readonly string[]).includes(id) ? (id as CinematicMusicTrack) : 'main';
  }

  private playMusicBeat(track: Exclude<CinematicMusicTrack, 'silence'>): void {
    const nodes = this.audioManager.getDialogueAudioNodes();
    if (!nodes) return;
    const { ctx, musicGain } = nodes;
    const now = ctx.currentTime;
    const scale = TRACK_SCALES[track];
    const pattern =
      track === 'epic'
        ? [0, 3, 4, 5, 4, 2, 3, 7]
        : track === 'fear'
          ? [0, 1, 0, 2, 1, 0, 3, 1]
          : track === 'hope'
            ? [0, 2, 3, 5, 4, 6, 5, 7]
            : [0, 2, 4, 3, 5, 4, 2, 1];

    const idx = pattern[this.noteStep % pattern.length];
    const freq = scale[idx % scale.length];
    this.noteStep += 1;

    // لایه ملودی اصلی
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    osc.type = track === 'epic' ? 'sawtooth' : track === 'fear' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(track === 'epic' ? 1400 : track === 'fear' ? 520 : 1850, now);

    const dur = track === 'epic' ? 0.65 : 1.15;
    const peak = track === 'epic' ? 0.14 : track === 'fear' ? 0.11 : 0.1;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(musicGain);
    osc.start(now);
    osc.stop(now + dur + 0.04);

    // پد بم حماسی روی ضرب‌های اول هر میزان
    if (this.noteStep % 4 === 1) {
      const bass = ctx.createOscillator();
      const bGain = ctx.createGain();
      bass.type = 'triangle';
      bass.frequency.setValueAtTime(scale[0] * 0.5, now);
      bGain.gain.setValueAtTime(0.0001, now);
      bGain.gain.exponentialRampToValueAtTime(track === 'epic' ? 0.16 : 0.09, now + 0.2);
      bGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.0);
      bass.connect(bGain);
      bGain.connect(musicGain);
      bass.start(now);
      bass.stop(now + 2.05);
    }
  }

  private playExplosion(ctx: AudioContext, dest: GainNode, now: number, level: number): void {
    const bufferSize = Math.floor(ctx.sampleRate * 1.4);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.38));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, now);
    filter.frequency.exponentialRampToValueAtTime(55, now + 1.2);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.35);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start(now);
    noise.stop(now + 1.4);
  }

  private playSiren(ctx: AudioContext, dest: GainNode, now: number, baseFreq: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq * 0.72, now);
    osc.frequency.linearRampToValueAtTime(baseFreq * 1.18, now + 0.9);
    osc.frequency.linearRampToValueAtTime(baseFreq * 0.72, now + 1.8);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.85);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 1.9);
  }

  private playHeartbeat(ctx: AudioContext, dest: GainNode, now: number): void {
    const beats = [0, 0.24, 0.95, 1.19];
    for (const offset of beats) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(68, now + offset);
      osc.frequency.exponentialRampToValueAtTime(38, now + offset + 0.16);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.24, now + offset + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.19);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now + offset);
      osc.stop(now + offset + 0.2);
    }
  }

  private playNoiseSweep(
    ctx: AudioContext,
    dest: GainNode,
    now: number,
    cutoff: number,
    duration: number,
    level: number
  ): void {
    const length = Math.floor(ctx.sampleRate * duration);
    const buf = ctx.createBuffer(1, length, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < length; i++) {
      ch[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(cutoff, now);
    filter.Q.setValueAtTime(1.4, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(level, now + duration * 0.3);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  private playHarmonicSwell(ctx: AudioContext, dest: GainNode, now: number, baseFreq: number): void {
    for (const ratio of [1, 1.5, 2]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(baseFreq * ratio, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.08 / ratio, now + 0.55);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 2.1);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 2.15);
    }
  }

  private playBell(ctx: AudioContext, dest: GainNode, now: number, freq: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.9);
  }

  private playSoftCue(ctx: AudioContext, dest: GainNode, now: number, freq: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.24);
  }
}
