import { WIND } from '@/config/audioConfig';
import { MathUtils } from '@/math/MathUtils';
import type { Vec3 } from '@/math/Vec3';
import { ProceduralSound } from './ProceduralSound';
import type { SoundLayer } from './types';

/**
 * تولید کاملاً پروسیجرال صدای باد با نویز سفید و صورتی، فیلترهای مدوله‌شده با LFO و وزش‌های طبیعی
 */
export class WindSound implements SoundLayer {
  public readonly id = 'wind-sound';
  public readonly gain: GainNode;
  public enabled = true;

  private readonly audioCtx: AudioContext;
  private readonly panner: StereoPannerNode;
  private readonly bandpassFilter: BiquadFilterNode;
  private readonly lowpassFilter: BiquadFilterNode;
  private readonly whiteGain: GainNode;
  private readonly pinkGain: GainNode;
  private readonly lfoBandGain: GainNode;
  private readonly lfoLowGain: GainNode;

  private whiteSource: AudioBufferSourceNode | null = null;
  private pinkSource: AudioBufferSourceNode | null = null;
  private lfoOsc: OscillatorNode | null = null;

  private running = false;
  private currentIntensity = 3.0;
  private targetIntensity = 3.0;
  private gustBoost = 0;
  private gustTimer = 0;
  private nextGustDelay = 3.5;

  public constructor(audioCtx: AudioContext, output: AudioNode) {
    this.audioCtx = audioCtx;

    this.gain = audioCtx.createGain();
    this.gain.gain.value = 0.0001;

    this.panner = audioCtx.createStereoPanner();
    this.panner.pan.value = -0.15;

    this.bandpassFilter = audioCtx.createBiquadFilter();
    this.bandpassFilter.type = 'bandpass';
    this.bandpassFilter.frequency.value = WIND.baseFrequency;
    this.bandpassFilter.Q.value = 1.8;

    this.lowpassFilter = audioCtx.createBiquadFilter();
    this.lowpassFilter.type = 'lowpass';
    this.lowpassFilter.frequency.value = 180;
    this.lowpassFilter.Q.value = 0.8;

    this.whiteGain = audioCtx.createGain();
    this.whiteGain.gain.value = 0.14;

    this.pinkGain = audioCtx.createGain();
    this.pinkGain.gain.value = 0.24;

    this.lfoBandGain = audioCtx.createGain();
    this.lfoBandGain.gain.value = 75;

    this.lfoLowGain = audioCtx.createGain();
    this.lfoLowGain.gain.value = 35;

    // سیم‌کشی زنجیره فیلترها به خروجی
    this.bandpassFilter.connect(this.whiteGain);
    this.lowpassFilter.connect(this.pinkGain);
    this.whiteGain.connect(this.panner);
    this.pinkGain.connect(this.panner);
    this.panner.connect(this.gain);
    this.gain.connect(output);

    this.lfoBandGain.connect(this.bandpassFilter.frequency);
    this.lfoLowGain.connect(this.lowpassFilter.frequency);

    this.nextGustDelay = MathUtils.randomRange(WIND.gustInterval[0], WIND.gustInterval[1]);
  }

  /** آغاز پخش مداوم باد با فید نرم ورودی */
  public start(): void {
    if (this.running) {
      return;
    }

    const now = this.audioCtx.currentTime;
    const whiteBuf = ProceduralSound.getWhiteNoiseBuffer(this.audioCtx, 2);
    const pinkBuf = ProceduralSound.getPinkNoiseBuffer(this.audioCtx, 2);

    this.whiteSource = this.audioCtx.createBufferSource();
    this.whiteSource.buffer = whiteBuf;
    this.whiteSource.loop = true;
    this.whiteSource.connect(this.bandpassFilter);

    this.pinkSource = this.audioCtx.createBufferSource();
    this.pinkSource.buffer = pinkBuf;
    this.pinkSource.loop = true;
    this.pinkSource.connect(this.lowpassFilter);

    // نوسان‌ساز بسیار آهسته برای تنفس طبیعی فیلترهای باد
    this.lfoOsc = this.audioCtx.createOscillator();
    this.lfoOsc.type = 'sine';
    this.lfoOsc.frequency.value = 0.18;
    this.lfoOsc.connect(this.lfoBandGain);
    this.lfoOsc.connect(this.lfoLowGain);

    this.whiteSource.start(now);
    this.pinkSource.start(now);
    this.lfoOsc.start(now);

    this.running = true;
    this.applyAcousticParameters(this.currentIntensity, 0.25);
    ProceduralSound.smoothParam(this.gain.gain, this.enabled ? 1.0 : 0.0001, now, 0.35);
  }

  /** توقف نرم باد بدون صدای کلیک */
  public stop(): void {
    if (!this.running) {
      return;
    }

    const now = this.audioCtx.currentTime;
    ProceduralSound.smoothParam(this.gain.gain, 0.0001, now, 0.08);

    const stopTime = now + 0.25;
    const white = this.whiteSource;
    const pink = this.pinkSource;
    const lfo = this.lfoOsc;

    this.whiteSource = null;
    this.pinkSource = null;
    this.lfoOsc = null;
    this.running = false;

    window.setTimeout(() => {
      try {
        white?.stop();
        pink?.stop();
        lfo?.stop();
      } catch {
        // در صورت بسته شدن کانتکست نیازی به اقدام نیست
      }
      white?.disconnect();
      pink?.disconnect();
      lfo?.disconnect();
    }, Math.ceil((stopTime - now) * 1000) + 40);
  }

  /** تنظیم شدت هدف باد (۰ تا ۱۰) با گذار نرم */
  public setIntensity(strength: number): void {
    this.targetIntensity = MathUtils.clamp(strength, 0, 10);
  }

  /** تنظیم جهت فضایی استریو باد بر اساس بردار جهت */
  public setDirection(vector: Vec3): void {
    // اگر باد از سمت چپ بوزد (بردار به سمت راست)، حس منبع باد کمی متمایل به گوش چپ است
    const pan = MathUtils.clamp(-vector.x * 0.35 + vector.z * 0.1, -0.55, 0.55);
    ProceduralSound.smoothParam(this.panner.pan, pan, this.audioCtx.currentTime, 0.25);
  }

  /** ایجاد یک وزش ناگهانی (Gust): افزایش سریع شدت و کاهش تدریجی */
  public gust(): void {
    if (!this.running) {
      return;
    }
    const maxBoost = 1.2 + this.targetIntensity * 0.28;
    this.gustBoost = Math.min(3.5, this.gustBoost + MathUtils.randomRange(0.7, maxBoost));
  }

  /** به‌روزرسانی فریم‌به‌فریم برای نوسان نرم و زمان‌بندی وزش‌های ۲ تا ۶ ثانیه‌ای */
  public update(dt: number): void {
    if (!this.running) {
      return;
    }

    // زمان‌بندی خودکار وزش‌های طبیعی
    this.gustTimer += dt;
    if (this.gustTimer >= this.nextGustDelay) {
      this.gustTimer = 0;
      this.nextGustDelay = MathUtils.randomRange(WIND.gustInterval[0], WIND.gustInterval[1]);
      if (this.targetIntensity > 0.3) {
        this.gust();
      }
    }

    // کاهش نمایی اثر وزش پس از اوج
    this.gustBoost *= Math.exp(-dt * 1.15);
    if (this.gustBoost < 0.01) {
      this.gustBoost = 0;
    }

    // هموارسازی شدت باد برای جلوگیری از تغییر پرشی
    const desired = MathUtils.clamp(this.targetIntensity + this.gustBoost, 0, 10);
    this.currentIntensity = MathUtils.lerp(
      this.currentIntensity,
      desired,
      MathUtils.clamp(dt * 2.2, 0, 1)
    );

    this.applyAcousticParameters(this.currentIntensity, 0.12);
  }

  /** اعمال فرکانس مرکزی، پهنای باند و بهره مطابق مشخصات آکوستیک باد */
  private applyAcousticParameters(strength: number, timeConstant: number): void {
    const now = this.audioCtx.currentTime;
    const centerFreq = MathUtils.clamp(
      WIND.baseFrequency + strength * 60,
      WIND.baseFrequency,
      WIND.maxFrequency
    );
    const bandwidth = 100 + strength * 40;
    const qValue = MathUtils.clamp(centerFreq / Math.max(bandwidth, 40), 0.7, 4.5);
    const masterWindGain = 0.05 + strength * 0.04;

    ProceduralSound.smoothParam(this.bandpassFilter.frequency, centerFreq, now, timeConstant);
    ProceduralSound.smoothParam(this.bandpassFilter.Q, qValue, now, timeConstant);
    ProceduralSound.smoothParam(this.lowpassFilter.frequency, 110 + strength * 32, now, timeConstant);

    ProceduralSound.smoothParam(this.whiteGain.gain, masterWindGain * 0.78, now, timeConstant);
    ProceduralSound.smoothParam(this.pinkGain.gain, masterWindGain * 1.15, now, timeConstant);
    ProceduralSound.smoothParam(
      this.lfoBandGain.gain,
      (35 + strength * 22) * WIND.turbulence,
      now,
      timeConstant
    );
  }

  /** آزادسازی کامل گره‌ها */
  public dispose(): void {
    this.stop();
    this.bandpassFilter.disconnect();
    this.lowpassFilter.disconnect();
    this.whiteGain.disconnect();
    this.pinkGain.disconnect();
    this.lfoBandGain.disconnect();
    this.lfoLowGain.disconnect();
    this.panner.disconnect();
    this.gain.disconnect();
  }
}
