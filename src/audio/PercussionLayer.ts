import { MathUtils } from '@/math/MathUtils';
import { ProceduralSound, type PooledVoiceSlot } from './ProceduralSound';
import type { SoundLayer } from './types';

interface RhythmPattern {
  readonly kick: readonly number[];
  readonly snare: readonly number[];
  readonly hihat: readonly number[];
}

/**
 * لایه کوبه‌ای پروسیجرال با ریتم ایرانی ۶/۸ (Kick، Snare و Hi-Hat)
 */
export class PercussionLayer implements SoundLayer {
  public readonly id = 'music-percussion';
  public readonly gain: GainNode;
  public enabled = false;

  private readonly audioCtx: AudioContext;
  private readonly voicePool: PooledVoiceSlot[];
  private running = false;
  private patternName = '6/8_persian';
  private stepIndex = 0;
  private stepAccumulator = 0;
  private bpm = 72;

  /**
   * الگوهای ۱۲ گامی برای میزان ۶/۸:
   * زمان:  | ۱ . ۲ . ۳ . | ۴ . ۵ . ۶ . |
   * Kick:  | X . . . X . | . . X . . . |
   * Snare: | . . . . . . | X . . . . . |
   * HiHat: | x . x . x . | x . x . x . |
   */
  private static readonly PATTERNS: Readonly<Record<string, RhythmPattern>> = {
    '6/8_persian': {
      kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      snare: [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      hihat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
    },
    '6/8_epic': {
      kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
      snare: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
      hihat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
    },
    '6/8_soft': {
      kick: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      snare: [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      hihat: [1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0],
    },
  };

  public constructor(audioCtx: AudioContext, output: AudioNode) {
    this.audioCtx = audioCtx;
    this.voicePool = ProceduralSound.createVoicePool(8);

    this.gain = audioCtx.createGain();
    this.gain.gain.value = 0.0001;
    this.gain.connect(output);
  }

  public start(): void {
    this.running = true;
    this.stepIndex = 0;
    this.stepAccumulator = 0;
    this.applyEnabledGain();
  }

  public stop(): void {
    this.running = false;
    ProceduralSound.smoothParam(this.gain.gain, 0.0001, this.audioCtx.currentTime, 0.08);
  }

  public setTempo(bpm: number): void {
    this.bpm = MathUtils.clamp(bpm, 40, 180);
  }

  public setPattern(pattern: string): void {
    if (PercussionLayer.PATTERNS[pattern]) {
      this.patternName = pattern;
    }
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.applyEnabledGain();
  }

  public setLevel(level: number): void {
    const target = this.enabled && this.running ? MathUtils.clamp(level, 0.0001, 1) : 0.0001;
    ProceduralSound.smoothParam(this.gain.gain, target, this.audioCtx.currentTime, 0.25);
  }

  /** به‌روزرسانی گام‌های ۱۲گانه میزان ۶/۸ در هر فریم */
  public update(dt: number): void {
    if (!this.running || !this.enabled) {
      return;
    }

    // در ریتم ۶/۸ با تمپو BPM، هر گام یک شانزدهم است: (60 / bpm) / 4
    const stepDuration = 60 / this.bpm / 4;
    this.stepAccumulator += dt;

    while (this.stepAccumulator >= stepDuration) {
      this.stepAccumulator -= stepDuration;
      this.triggerStep(this.stepIndex);
      this.stepIndex = (this.stepIndex + 1) % 12;
    }
  }

  /** پخش Kick: نوسان‌ساز سینوسی ۱۵۰→۴۰ هرتز در ۰.۱ ثانیه با کاهش بهره در ۰.۳ ثانیه */
  public playKick(velocity = 1.0): void {
    if (!ProceduralSound.tryAcquireGlobalVoice()) {
      return;
    }

    const now = this.audioCtx.currentTime;
    const slot = ProceduralSound.acquirePoolSlot(this.voicePool, now);

    const osc = this.audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.1);

    const env = this.audioCtx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(MathUtils.clamp(velocity, 0.2, 1.0) * 0.85, now + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);

    osc.connect(env);
    env.connect(this.gain);

    slot.active = true;
    slot.startTime = now;
    slot.endTime = now + 0.32;
    slot.source = osc;
    slot.gain = env;

    osc.onended = () => {
      osc.disconnect();
      env.disconnect();
      if (slot.source === osc) {
        slot.active = false;
        slot.source = null;
        slot.gain = null;
      }
      ProceduralSound.releaseGlobalVoice();
    };

    osc.start(now);
    osc.stop(now + 0.32);
  }

  /** پخش Snare: نویز فیلترشده در باند ۱۰۰۰ تا ۳۰۰۰ هرتز به مدت ۰.۱۵ ثانیه */
  public playSnare(velocity = 0.8): void {
    if (!ProceduralSound.tryAcquireGlobalVoice()) {
      return;
    }

    const now = this.audioCtx.currentTime;
    const slot = ProceduralSound.acquirePoolSlot(this.voicePool, now);
    const noiseBuf = ProceduralSound.getShortNoiseBuffer(this.audioCtx, 0.15);

    const src = this.audioCtx.createBufferSource();
    src.buffer = noiseBuf;

    const bp = this.audioCtx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1850;
    bp.Q.value = 1.1;

    const env = this.audioCtx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.5 * MathUtils.clamp(velocity, 0.2, 1.0), now + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

    src.connect(bp);
    bp.connect(env);
    env.connect(this.gain);

    slot.active = true;
    slot.startTime = now;
    slot.endTime = now + 0.17;
    slot.source = src;
    slot.gain = env;

    src.onended = () => {
      src.disconnect();
      bp.disconnect();
      env.disconnect();
      if (slot.source === src) {
        slot.active = false;
        slot.source = null;
        slot.gain = null;
      }
      ProceduralSound.releaseGlobalVoice();
    };

    src.start(now);
    src.stop(now + 0.16);
  }

  /** پخش Hi-Hat: نویز فرکانس بالا (>۸۰۰۰ هرتز) بسیار کوتاه ۰.۰۵ ثانیه‌ای */
  public playHiHat(velocity = 0.6): void {
    if (!ProceduralSound.tryAcquireGlobalVoice()) {
      return;
    }

    const now = this.audioCtx.currentTime;
    const slot = ProceduralSound.acquirePoolSlot(this.voicePool, now);
    const noiseBuf = ProceduralSound.getShortNoiseBuffer(this.audioCtx, 0.05);

    const src = this.audioCtx.createBufferSource();
    src.buffer = noiseBuf;

    const hp = this.audioCtx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 8400;

    const env = this.audioCtx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.2 * MathUtils.clamp(velocity, 0.2, 1.0), now + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

    src.connect(hp);
    hp.connect(env);
    env.connect(this.gain);

    slot.active = true;
    slot.startTime = now;
    slot.endTime = now + 0.06;
    slot.source = src;
    slot.gain = env;

    src.onended = () => {
      src.disconnect();
      hp.disconnect();
      env.disconnect();
      if (slot.source === src) {
        slot.active = false;
        slot.source = null;
        slot.gain = null;
      }
      ProceduralSound.releaseGlobalVoice();
    };

    src.start(now);
    src.stop(now + 0.06);
  }

  private triggerStep(step: number): void {
    const pattern = PercussionLayer.PATTERNS[this.patternName] ?? PercussionLayer.PATTERNS['6/8_persian'];
    if (pattern.kick[step] > 0) {
      this.playKick(step === 0 ? 1.0 : 0.78);
    }
    if (pattern.snare[step] > 0) {
      this.playSnare(0.75);
    }
    if (pattern.hihat[step] > 0) {
      this.playHiHat(step % 6 === 0 ? 0.65 : 0.42);
    }
  }

  private applyEnabledGain(): void {
    const target = this.enabled && this.running ? 0.36 : 0.0001;
    ProceduralSound.smoothParam(this.gain.gain, target, this.audioCtx.currentTime, 0.25);
  }

  public dispose(): void {
    this.stop();
    this.gain.disconnect();
  }
}
