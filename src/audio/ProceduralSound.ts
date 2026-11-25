import { MAX_CONCURRENT_VOICES } from '@/config/audioConfig';

/** شیء قابل بازیافت در Object Pool برای زمان‌بندی ضربه‌های صوتی بدون فشار روی GC */
export interface PooledVoiceSlot {
  active: boolean;
  startTime: number;
  endTime: number;
  source: AudioScheduledSourceNode | null;
  gain: GainNode | null;
}

/**
 * ابزار پایه تولید صداهای پروسیجرال، کش کردن AudioBufferها و مدیریت استخر صداها (Object Pooling)
 */
export class ProceduralSound {
  private static readonly bufferCache: Map<string, AudioBuffer> = new Map();
  private static activeVoiceCount = 0;

  /** دریافت یا تولید بافر نویز سفید با کش داخلی */
  public static getWhiteNoiseBuffer(audioCtx: AudioContext, durationSec = 2): AudioBuffer {
    const key = `white_${audioCtx.sampleRate}_${durationSec}`;
    const cached = ProceduralSound.bufferCache.get(key);
    if (cached) {
      return cached;
    }

    const length = Math.max(1, Math.floor(audioCtx.sampleRate * durationSec));
    const buffer = audioCtx.createBuffer(2, length, audioCtx.sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      // هموارسازی بسیار کوتاه ابتدا و انتها برای حذف هرگونه کلیک در حلقه لوپ
      ProceduralSound.applyLoopCrossfade(data, Math.min(256, Math.floor(length * 0.05)));
    }

    ProceduralSound.bufferCache.set(key, buffer);
    return buffer;
  }

  /**
   * دریافت یا تولید بافر نویز صورتی (اعمال فیلتر پایین‌گذر Paul Kellet روی نویز سفید)
   */
  public static getPinkNoiseBuffer(audioCtx: AudioContext, durationSec = 2): AudioBuffer {
    const key = `pink_${audioCtx.sampleRate}_${durationSec}`;
    const cached = ProceduralSound.bufferCache.get(key);
    if (cached) {
      return cached;
    }

    const length = Math.max(1, Math.floor(audioCtx.sampleRate * durationSec));
    const buffer = audioCtx.createBuffer(2, length, audioCtx.sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;

      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        const sample = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
        data[i] = Math.max(-1, Math.min(1, sample));
      }
      ProceduralSound.applyLoopCrossfade(data, Math.min(256, Math.floor(length * 0.05)));
    }

    ProceduralSound.bufferCache.set(key, buffer);
    return buffer;
  }

  /** تولید بافر ضربه نمایی کاهشی ۵۰ میلی‌ثانیه‌ای برای شلاق پارچه پرچم */
  public static getFlagImpulseBuffer(audioCtx: AudioContext, durationSec = 0.05): AudioBuffer {
    const key = `flag_impulse_${audioCtx.sampleRate}_${durationSec}`;
    const cached = ProceduralSound.bufferCache.get(key);
    if (cached) {
      return cached;
    }

    const length = Math.max(1, Math.floor(audioCtx.sampleRate * durationSec));
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);

    const attackSamples = Math.max(8, Math.floor(length * 0.08));
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const attack = i < attackSamples ? i / attackSamples : 1.0;
      const decay = Math.exp(-t * 6.5);
      const snap = Math.sin(t * Math.PI * 5.0) * 0.35 + (Math.random() * 2 - 1) * 0.65;
      data[i] = snap * attack * decay;
    }

    ProceduralSound.bufferCache.set(key, buffer);
    return buffer;
  }

  /** تولید بافر نویز کوتاه برای کوبه‌ای و دست‌زدن */
  public static getShortNoiseBuffer(audioCtx: AudioContext, durationSec: number): AudioBuffer {
    const key = `short_noise_${audioCtx.sampleRate}_${durationSec.toFixed(3)}`;
    const cached = ProceduralSound.bufferCache.get(key);
    if (cached) {
      return cached;
    }

    const length = Math.max(1, Math.floor(audioCtx.sampleRate * durationSec));
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);

    const attackSamples = Math.max(4, Math.floor(audioCtx.sampleRate * 0.002));
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const attack = i < attackSamples ? i / attackSamples : 1.0;
      const tail = Math.pow(1 - t, 1.8);
      data[i] = (Math.random() * 2 - 1) * attack * tail;
    }

    ProceduralSound.bufferCache.set(key, buffer);
    return buffer;
  }

  /** تغییر نرم مقدار AudioParam بدون تولید صدای کلیک یا پاپ */
  public static smoothParam(
    param: AudioParam,
    target: number,
    now: number,
    timeConstant = 0.04
  ): void {
    param.cancelScheduledValues(now);
    param.setTargetAtTime(target, now, Math.max(0.005, timeConstant));
  }

  /** بررسی و رزرو یک اسلات از سقف سراسری ۳۲ صدای همزمان */
  public static tryAcquireGlobalVoice(): boolean {
    if (ProceduralSound.activeVoiceCount >= MAX_CONCURRENT_VOICES) {
      return false;
    }
    ProceduralSound.activeVoiceCount += 1;
    return true;
  }

  /** آزادسازی یک اسلات از سقف سراسری صداها */
  public static releaseGlobalVoice(): void {
    ProceduralSound.activeVoiceCount = Math.max(0, ProceduralSound.activeVoiceCount - 1);
  }

  /** دریافت تعداد صداهای همزمان فعال */
  public static getActiveVoiceCount(): number {
    return ProceduralSound.activeVoiceCount;
  }

  /** ساخت استخر اشیاء (Object Pool) برای ضربه‌های صوتی با قابلیت Voice Stealing */
  public static createVoicePool(size: number): PooledVoiceSlot[] {
    const pool: PooledVoiceSlot[] = [];
    for (let i = 0; i < size; i++) {
      pool.push({
        active: false,
        startTime: 0,
        endTime: 0,
        source: null,
        gain: null,
      });
    }
    return pool;
  }

  /**
   * تخصیص یک اسلات از استخر یا دزدیدن قدیمی‌ترین اسلات (Voice Stealing) هنگام پر شدن
   */
  public static acquirePoolSlot(pool: PooledVoiceSlot[], now: number): PooledVoiceSlot {
    let oldestSlot = pool[0];

    for (let i = 0; i < pool.length; i++) {
      const slot = pool[i];
      if (!slot.active || now >= slot.endTime) {
        slot.active = false;
        return slot;
      }
      if (slot.startTime < oldestSlot.startTime) {
        oldestSlot = slot;
      }
    }

    // ربودن قدیمی‌ترین صدا با فید بسیار کوتاه برای جلوگیری از صدای کلیک
    if (oldestSlot.gain) {
      oldestSlot.gain.gain.cancelScheduledValues(now);
      oldestSlot.gain.gain.setTargetAtTime(0.0001, now, 0.006);
    }
    if (oldestSlot.source) {
      try {
        oldestSlot.source.stop(now + 0.018);
      } catch {
        // در صورت توقف قبلی نیازی به اقدام نیست
      }
    }
    oldestSlot.active = false;
    return oldestSlot;
  }

  /** پاک‌سازی کش بافرها در زمان shutdown */
  public static clearCache(): void {
    ProceduralSound.bufferCache.clear();
    ProceduralSound.activeVoiceCount = 0;
  }

  private static applyLoopCrossfade(data: Float32Array, fadeSamples: number): void {
    const len = data.length;
    if (fadeSamples <= 1 || fadeSamples * 2 >= len) {
      return;
    }
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      const tailIdx = len - fadeSamples + i;
      data[i] = data[i] * t + data[tailIdx] * (1 - t);
      data[tailIdx] *= 1 - t;
    }
  }
}
