import { CHANNELS, REVERB } from '@/config/audioConfig';
import { MathUtils } from '@/math/MathUtils';
import { ProceduralSound } from './ProceduralSound';
import type { ChannelName } from './types';

interface MixerChannel {
  readonly gain: GainNode;
  readonly analyser: AnalyserNode;
  readonly analyserBuffer: Uint8Array<ArrayBuffer>;
  volume: number;
  muted: boolean;
}

/**
 * میکسر چندکاناله با GainNode و AnalyserNode اختصاصی برای هر کانال و مسیر ریورب مشترک
 */
export class AudioMixer {
  private readonly audioCtx: AudioContext;
  private readonly channels: Map<ChannelName, MixerChannel> = new Map();
  private readonly limiter: DynamicsCompressorNode;
  private readonly reverbWetGain: GainNode;
  private readonly reverbInput: GainNode;
  private reverbNode: ConvolverNode | null = null;

  private static readonly ALL_CHANNELS: readonly ChannelName[] = [
    'master',
    'music',
    'ambient',
    'wind',
    'flag',
    'crowd',
    'sfx',
  ];

  public constructor(audioCtx: AudioContext, reverbConvolver?: ConvolverNode) {
    this.audioCtx = audioCtx;

    // لیمیتر نرم در خروجی نهایی برای جلوگیری کامل از خش‌خش و دیستورشن
    this.limiter = audioCtx.createDynamicsCompressor();
    this.limiter.threshold.value = -4;
    this.limiter.knee.value = 12;
    this.limiter.ratio.value = 8;
    this.limiter.attack.value = 0.005;
    this.limiter.release.value = 0.12;
    this.limiter.connect(audioCtx.destination);

    // ساخت گره‌های تمام کانال‌ها همراه با AnalyserNode برای ویژوالایزر
    for (const name of AudioMixer.ALL_CHANNELS) {
      const gain = audioCtx.createGain();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.82;

      const initialVol = CHANNELS[name];
      gain.gain.value = initialVol;
      gain.connect(analyser);

      this.channels.set(name, {
        gain,
        analyser,
        analyserBuffer: new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount)),
        volume: initialVol,
        muted: false,
      });
    }

    // گره ریورب مشترک برای کانال‌های موسیقی و محیط
    this.reverbInput = audioCtx.createGain();
    this.reverbInput.gain.value = 1.0;

    this.reverbWetGain = audioCtx.createGain();
    this.reverbWetGain.gain.value = REVERB.mix;

    const masterGain = this.getChannelGain('master');
    const masterAnalyser = this.getChannel('master').analyser;
    masterAnalyser.connect(this.limiter);

    if (reverbConvolver) {
      this.reverbNode = reverbConvolver;
      this.reverbInput.connect(reverbConvolver);
      reverbConvolver.connect(this.reverbWetGain);
      this.reverbWetGain.connect(masterGain);
    }

    // سیم‌کشی درخت صوتی مطابق معماری استاندارد
    const musicOut = this.getChannel('music').analyser;
    const ambientOut = this.getChannel('ambient').analyser;
    const sfxOut = this.getChannel('sfx').analyser;

    // مسیر مستقیم و مسیر ریورب برای موسیقی و صداهای محیطی
    musicOut.connect(masterGain);
    musicOut.connect(this.reverbInput);

    ambientOut.connect(masterGain);
    ambientOut.connect(this.reverbInput);

    // کانال‌های زیرمجموعه محیط
    this.getChannel('wind').analyser.connect(this.getChannelGain('ambient'));
    this.getChannel('crowd').analyser.connect(this.getChannelGain('ambient'));

    // کانال‌های افکت (SFX) مستقیماً به مستر
    sfxOut.connect(masterGain);
    this.getChannel('flag').analyser.connect(this.getChannelGain('sfx'));
  }

  /** دریافت گره ورودی GainNode برای اتصال منابع صوتی به یک کانال */
  public getChannelGain(channel: ChannelName): GainNode {
    return this.getChannel(channel).gain;
  }

  /** تنظیم نرم سطح صدای یک کانال بدون صدای کلیک */
  public setVolume(channel: ChannelName, volume: number, smoothTime = 0.04): void {
    const entry = this.getChannel(channel);
    const clamped = MathUtils.clamp(volume, 0, 1);
    entry.volume = clamped;
    if (!entry.muted) {
      ProceduralSound.smoothParam(entry.gain.gain, clamped, this.audioCtx.currentTime, smoothTime);
    }
  }

  /** دریافت سطح صدای فعلی یک کانال */
  public getVolume(channel: ChannelName): number {
    return this.getChannel(channel).volume;
  }

  /** بررسی بی‌صدا بودن کانال */
  public isMuted(channel: ChannelName): boolean {
    return this.getChannel(channel).muted;
  }

  /** بی‌صدا کردن نرم کانال */
  public mute(channel: ChannelName): void {
    const entry = this.getChannel(channel);
    entry.muted = true;
    ProceduralSound.smoothParam(entry.gain.gain, 0.0001, this.audioCtx.currentTime, 0.03);
  }

  /** وصل مجدد نرم کانال */
  public unmute(channel: ChannelName): void {
    const entry = this.getChannel(channel);
    entry.muted = false;
    ProceduralSound.smoothParam(entry.gain.gain, entry.volume, this.audioCtx.currentTime, 0.04);
  }

  /** دریافت داده‌های فرکانسی کانال برای ویژوالایزر */
  public getAnalyserData(channel: ChannelName): Uint8Array {
    const entry = this.getChannel(channel);
    entry.analyser.getByteFrequencyData(entry.analyserBuffer);
    return entry.analyserBuffer;
  }

  /** دریافت داده‌های شکل موج زمانی کانال */
  public getTimeDomainData(channel: ChannelName): Uint8Array {
    const entry = this.getChannel(channel);
    entry.analyser.getByteTimeDomainData(entry.analyserBuffer);
    return entry.analyserBuffer;
  }

  /** جابجایی نرم (Crossfade) بین دو کانال در مدت مشخص */
  public crossFade(from: ChannelName, to: ChannelName, duration: number): void {
    const now = this.audioCtx.currentTime;
    const safeDuration = Math.max(0.05, duration);
    const fromCh = this.getChannel(from);
    const toCh = this.getChannel(to);

    fromCh.gain.gain.cancelScheduledValues(now);
    fromCh.gain.gain.setValueAtTime(Math.max(0.0001, fromCh.gain.gain.value), now);
    fromCh.gain.gain.linearRampToValueAtTime(0.0001, now + safeDuration);

    if (!toCh.muted) {
      toCh.gain.gain.cancelScheduledValues(now);
      toCh.gain.gain.setValueAtTime(Math.max(0.0001, toCh.gain.gain.value), now);
      toCh.gain.gain.linearRampToValueAtTime(Math.max(0.0001, toCh.volume), now + safeDuration);
    }
  }

  /** قطع اتصال کامل تمام گره‌ها در زمان خروج */
  public dispose(): void {
    for (const ch of this.channels.values()) {
      ch.gain.disconnect();
      ch.analyser.disconnect();
    }
    this.reverbInput.disconnect();
    this.reverbNode?.disconnect();
    this.reverbWetGain.disconnect();
    this.limiter.disconnect();
    this.channels.clear();
  }

  private getChannel(channel: ChannelName): MixerChannel {
    const entry = this.channels.get(channel);
    if (!entry) {
      throw new Error(`کانال صوتی نامعتبر است: ${channel}`);
    }
    return entry;
  }
}
