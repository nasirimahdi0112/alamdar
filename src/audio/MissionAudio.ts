import type { AudioManager } from '@/audio/AudioManager';

/**
 * مولد صداهای پروسیجرال سیستم مأموریت‌ها و دستاوردها بدون فایل صوتی خارجی:
 * شروع مأموریت، تیک هدف، ملودی پیروزی حماسی، شکست، باز شدن دستاورد، هشدار زمانی و اعلان مأموریت جدید
 */
export class MissionAudio {
  private readonly audioManager: AudioManager;
  private lastWarningTime = 0;

  public constructor(audioManager: AudioManager) {
    this.audioManager = audioManager;
  }

  private getNodes(): { ctx: AudioContext; out: AudioNode } | null {
    const bridge = this.audioManager.getDialogueAudioNodes();
    if (!bridge || bridge.ctx.state !== 'running') {
      return null;
    }
    return { ctx: bridge.ctx, out: bridge.sfxGain };
  }

  /** اجرای یک نت پروسیجرال با پاکت ADSR نرم */
  private playTone(
    ctx: AudioContext,
    out: AudioNode,
    freq: number,
    startTime: number,
    duration: number,
    volume: number,
    type: OscillatorType = 'triangle',
    endFreq?: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }

    const attack = Math.min(0.03, duration * 0.25);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(out);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  /** ۱. شروع مأموریت: ملودی کوتاه حماسی ۲ ثانیه‌ای در گام ایرانی */
  public playMissionStart(): void {
    const nodes = this.getNodes();
    if (!nodes) return;
    const now = nodes.ctx.currentTime;
    const melody = [293.66, 349.23, 440.0, 587.33]; // D4 - F4 - A4 - D5
    melody.forEach((f, idx) => {
      const t = now + idx * 0.24;
      const dur = idx === melody.length - 1 ? 1.05 : 0.34;
      this.playTone(nodes.ctx, nodes.out, f, t, dur, 0.12, 'triangle');
      this.playTone(nodes.ctx, nodes.out, f * 0.5, t, dur, 0.055, 'sine');
    });
  }

  /** ۲. تکمیل هدف: تیک موفقیت شفاف ۰.۵ ثانیه‌ای */
  public playObjectiveComplete(): void {
    const nodes = this.getNodes();
    if (!nodes) return;
    const now = nodes.ctx.currentTime;
    this.playTone(nodes.ctx, nodes.out, 587.33, now, 0.18, 0.11, 'sine');
    this.playTone(nodes.ctx, nodes.out, 880.0, now + 0.11, 0.36, 0.13, 'triangle');
  }

  /** ۳. تکمیل مأموریت: ملودی موفقیت ۳ ثانیه‌ای با اوج حماسی و هارمونی */
  public playMissionComplete(): void {
    const nodes = this.getNodes();
    if (!nodes) return;
    const now = nodes.ctx.currentTime;
    const notes = [293.66, 369.99, 440.0, 587.33, 739.99, 880.0];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.22;
      const isFinal = idx === notes.length - 1;
      const dur = isFinal ? 1.65 : 0.35;
      this.playTone(nodes.ctx, nodes.out, f, t, dur, isFinal ? 0.15 : 0.1, 'triangle');
      if (isFinal) {
        this.playTone(nodes.ctx, nodes.out, 440.0, t, 1.5, 0.08, 'sine');
        this.playTone(nodes.ctx, nodes.out, 587.33, t, 1.5, 0.08, 'sine');
        this.playTone(nodes.ctx, nodes.out, 146.83, t, 1.6, 0.09, 'sine');
      }
    });
  }

  /** ۴. شکست مأموریت: ملودی غم‌انگیز ۲ ثانیه‌ای نزولی */
  public playMissionFailed(): void {
    const nodes = this.getNodes();
    if (!nodes) return;
    const now = nodes.ctx.currentTime;
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.34;
      const dur = idx === notes.length - 1 ? 0.9 : 0.42;
      this.playTone(nodes.ctx, nodes.out, f, t, dur, 0.1, 'sawtooth', f * 0.97);
    });
  }

  /** ۵. باز شدن دستاورد: زنگوله کریستالی ویژه ۱ ثانیه‌ای */
  public playAchievementUnlocked(): void {
    const nodes = this.getNodes();
    if (!nodes) return;
    const now = nodes.ctx.currentTime;
    const sparkle = [659.25, 880.0, 1174.66, 1318.51];
    sparkle.forEach((f, idx) => {
      this.playTone(nodes.ctx, nodes.out, f, now + idx * 0.11, 0.52, 0.09, 'sine');
    });
  }

  /** ۶. هشدار محدودیت زمانی: تیک‌تاک ملایم و پرتنش (با فاصله حداقل ۱ ثانیه) */
  public playTimeWarning(): void {
    const nodes = this.getNodes();
    if (!nodes) return;
    const now = nodes.ctx.currentTime;
    if (now - this.lastWarningTime < 0.95) return;
    this.lastWarningTime = now;
    this.playTone(nodes.ctx, nodes.out, 960, now, 0.06, 0.09, 'square', 640);
    this.playTone(nodes.ctx, nodes.out, 720, now + 0.18, 0.05, 0.06, 'square', 520);
  }

  /** ۷. مأموریت جدید: صدای اعلان نرم ۱ ثانیه‌ای */
  public playNewMission(): void {
    const nodes = this.getNodes();
    if (!nodes) return;
    const now = nodes.ctx.currentTime;
    this.playTone(nodes.ctx, nodes.out, 440.0, now, 0.28, 0.09, 'sine');
    this.playTone(nodes.ctx, nodes.out, 659.25, now + 0.16, 0.65, 0.1, 'triangle');
  }
}
