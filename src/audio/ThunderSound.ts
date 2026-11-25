import { MathUtils } from '@/math/MathUtils';
import { ProceduralSound } from './ProceduralSound';

/**
 * مولد صدای رعد پروسیجرال با لایه‌های بم (۵۰ تا ۲۰۰ هرتز)، ترک اولیه برق نزدیک، اکو و تأخیر بر اساس فاصله
 */
export class ThunderSound {
  private readonly ctx: AudioContext;
  private readonly output: GainNode;
  private readonly delayNode: DelayNode;
  private readonly feedbackGain: GainNode;
  private readonly echoFilter: BiquadFilterNode;
  private readonly pendingTimers: number[] = [];

  public constructor(audioCtx: AudioContext, destination: AudioNode) {
    this.ctx = audioCtx;
    this.output = audioCtx.createGain();
    this.output.gain.value = 0.85;
    this.output.connect(destination);

    // زنجیره اکو و طنین طبیعی رعد در فضای شهری
    this.delayNode = audioCtx.createDelay(1.5);
    this.delayNode.delayTime.value = 0.34;
    this.feedbackGain = audioCtx.createGain();
    this.feedbackGain.gain.value = 0.42;
    this.echoFilter = audioCtx.createBiquadFilter();
    this.echoFilter.type = 'lowpass';
    this.echoFilter.frequency.value = 260;

    this.output.connect(this.delayNode);
    this.delayNode.connect(this.echoFilter);
    this.echoFilter.connect(this.feedbackGain);
    this.feedbackGain.connect(this.delayNode);
    this.echoFilter.connect(destination);
  }

  /**
   * تولید بافر صدای رعد با ترکیب چند لایه فرکانس پایین و پاکت نمایی غرش طولانی
   */
  public generateThunderBuffer(duration: number, closeStrike: boolean): AudioBuffer {
    const sr = this.ctx.sampleRate;
    const len = Math.max(1, Math.floor(sr * duration));
    const buffer = this.ctx.createBuffer(2, len, sr);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lp1 = 0;
      let lp2 = 0;
      const crackDur = closeStrike ? 0.14 : 0.05;

      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const norm = t / duration;
        const white = Math.random() * 2 - 1;

        // فیلتر پایین‌گذر دوطبقه برای غرش ۵۰ تا ۲۰۰ هرتز
        lp1 = lp1 * 0.94 + white * 0.06;
        lp2 = lp2 * 0.985 + lp1 * 0.015;

        // پاکت نمایی با موج‌های فرعی غرش (roll)
        const attack = Math.min(1, t / 0.08);
        const decay = Math.exp(-norm * 3.1);
        const rumbleMod = 0.65 + 0.35 * Math.sin(t * 7.5 + ch * 1.1) * Math.cos(t * 3.1);
        const subWave = Math.sin(t * 2 * Math.PI * (52 + 16 * Math.sin(t * 2.2))) * 0.28;

        // صدای «ترق» اولیه برای رعد نزدیک
        let crack = 0;
        if (closeStrike && t < crackDur) {
          crack = white * Math.exp(-t * 28) * 0.85;
        }

        const sample = (lp2 * 4.8 * rumbleMod + subWave * decay + crack) * attack * decay;
        data[i] = MathUtils.clamp(sample, -1, 1);
      }
    }
    return buffer;
  }

  /**
   * پخش صدای رعد با تأخیر فیزیکی بر اساس فاصله (متر)
   */
  public play(distanceMeters: number, explicitDelaySec?: number): void {
    const clampedDist = MathUtils.clamp(distanceMeters, 120, 1400);
    const delaySec = explicitDelaySec ?? MathUtils.clamp(clampedDist / 343, 0.5, 3.0);
    const isClose = clampedDist < 420;
    const duration = isClose ? 4.4 : 3.2 + Math.random() * 1.6;
    const volume = MathUtils.clamp(1.15 - clampedDist / 1500, 0.24, 0.98);

    const timerId = window.setTimeout(() => {
      const idx = this.pendingTimers.indexOf(timerId);
      if (idx >= 0) this.pendingTimers.splice(idx, 1);
      this.triggerThunderVoice(duration, volume, isClose);
    }, Math.round(delaySec * 1000));

    this.pendingTimers.push(timerId);
  }

  public playClose(): void {
    this.play(220, 0.5);
  }

  public playDistant(): void {
    this.play(1050, 2.4);
  }

  private triggerThunderVoice(duration: number, volume: number, closeStrike: boolean): void {
    if (!ProceduralSound.tryAcquireGlobalVoice()) return;
    const now = this.ctx.currentTime;
    const buf = this.generateThunderBuffer(duration, closeStrike);

    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(closeStrike ? 480 : 210, now);
    lp.frequency.exponentialRampToValueAtTime(95, now + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);

    src.connect(lp);
    lp.connect(gain);
    gain.connect(this.output);

    src.onended = () => {
      ProceduralSound.releaseGlobalVoice();
    };
    src.start(now);
  }

  public dispose(): void {
    for (const id of this.pendingTimers) {
      window.clearTimeout(id);
    }
    this.pendingTimers.length = 0;
    this.output.disconnect();
    this.delayNode.disconnect();
    this.echoFilter.disconnect();
    this.feedbackGain.disconnect();
  }
}
