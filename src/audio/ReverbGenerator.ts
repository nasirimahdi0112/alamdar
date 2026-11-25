import { REVERB } from '@/config/audioConfig';

/**
 * مولد پروسیجرال پاسخ ضربه (Impulse Response) برای شبیه‌سازی بازتاب فضای باز شهری
 */
export class ReverbGenerator {
  private readonly audioCtx: AudioContext;
  private cachedKey = '';
  private cachedBuffer: AudioBuffer | null = null;

  public constructor(audioCtx: AudioContext) {
    this.audioCtx = audioCtx;
  }

  /**
   * تولید بافر استریو Impulse Response با کاهش نمایی، فیلتر میانگین متحرک و پیش‌تأخیر
   */
  public generateImpulseResponse(
    duration: number = REVERB.decay,
    decay: number = REVERB.decay,
    preDelay: number = REVERB.preDelay
  ): AudioBuffer {
    const key = `${this.audioCtx.sampleRate}_${duration.toFixed(2)}_${decay.toFixed(2)}_${preDelay.toFixed(3)}`;
    if (this.cachedBuffer && this.cachedKey === key) {
      return this.cachedBuffer;
    }

    const sampleRate = this.audioCtx.sampleRate;
    const preDelaySamples = Math.max(0, Math.floor(preDelay * sampleRate));
    const tailSamples = Math.max(1, Math.floor(duration * sampleRate));
    const totalLength = preDelaySamples + tailSamples;
    const buffer = this.audioCtx.createBuffer(2, totalLength, sampleRate);

    const decayTimeSamples = Math.max(1, decay * sampleRate * 0.35);

    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);

      // ۱. بازتاب‌های اولیه خیابان (Early Reflections) برای حس فضای باز شهری
      const earlyTapDelays = channel === 0 ? [0.018, 0.041, 0.073, 0.112] : [0.023, 0.049, 0.082, 0.129];
      for (let t = 0; t < earlyTapDelays.length; t++) {
        const tapIndex = preDelaySamples + Math.floor(earlyTapDelays[t] * sampleRate);
        if (tapIndex < totalLength) {
          data[tapIndex] += (0.35 / (t + 1)) * (channel === 0 ? 1 : -1);
        }
      }

      // ۲. دنباله پراکنده ریورب با کاهش نمایی
      let prevSample = 0;
      let prevSample2 = 0;

      for (let i = 0; i < tailSamples; i++) {
        const idx = preDelaySamples + i;
        const envelope = Math.exp(-i / decayTimeSamples);
        const white = (Math.random() * 2 - 1) * envelope * 0.45;

        // ۳. اعمال فیلتر پایین‌گذر ساده (میانگین متحرک ۳ نقطه‌ای) برای جذب فرکانس‌های بالا در هوا
        const smoothed = (white + prevSample * 1.4 + prevSample2 * 0.6) / 3.0;
        prevSample2 = prevSample;
        prevSample = smoothed;

        data[idx] += smoothed;
      }

      // ۴. فید نرم انتهایی برای حذف هرگونه برش ناگهانی
      const fadeOutLen = Math.min(512, tailSamples);
      for (let i = 0; i < fadeOutLen; i++) {
        const idx = totalLength - fadeOutLen + i;
        data[idx] *= 1 - i / fadeOutLen;
      }
    }

    this.cachedKey = key;
    this.cachedBuffer = buffer;
    return buffer;
  }

  /** ساخت گره ConvolverNode متصل به پاسخ ضربه تولیدشده */
  public createConvolver(
    duration: number = REVERB.decay,
    decay: number = REVERB.decay,
    preDelay: number = REVERB.preDelay
  ): ConvolverNode {
    const convolver = this.audioCtx.createConvolver();
    convolver.normalize = true;
    convolver.buffer = this.generateImpulseResponse(duration, decay, preDelay);
    return convolver;
  }

  /** آزادسازی کش داخلی */
  public dispose(): void {
    this.cachedBuffer = null;
    this.cachedKey = '';
  }
}
