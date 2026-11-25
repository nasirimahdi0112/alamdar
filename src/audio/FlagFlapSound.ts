import { FLAG } from '@/config/audioConfig';
import { MathUtils } from '@/math/MathUtils';
import { ProceduralSound, type PooledVoiceSlot } from './ProceduralSound';
import type { SoundLayer } from './types';

/**
 * شبیه‌ساز پروسیجرال صدای شلاق و تکان خوردن پارچه پرچم در باد با Object Pooling و Voice Stealing
 */
export class FlagFlapSound implements SoundLayer {
  public readonly id = 'flag-flap-sound';
  public readonly gain: GainNode;
  public enabled = true;

  private readonly audioCtx: AudioContext;
  private readonly voicePool: PooledVoiceSlot[];
  private readonly resonanceNotch: BiquadFilterNode;
  private readonly rustleFilter: BiquadFilterNode;
  private readonly rustleGain: GainNode;

  private rustleSource: AudioBufferSourceNode | null = null;
  private running = false;
  private lastFlapTime = 0;
  private flapAccumulator = 0;

  public constructor(audioCtx: AudioContext, output: AudioNode) {
    this.audioCtx = audioCtx;
    this.voicePool = ProceduralSound.createVoicePool(FLAG.maxConcurrentFlaps);

    this.gain = audioCtx.createGain();
    this.gain.gain.value = 0.0001;

    // فیلتر ناچ برای شبیه‌سازی رزونانس اختصاصی الیاف پارچه پرچم
    this.resonanceNotch = audioCtx.createBiquadFilter();
    this.resonanceNotch.type = 'notch';
    this.resonanceNotch.frequency.value = 1350;
    this.resonanceNotch.Q.value = 1.6 + FLAG.resonance * 2.0;

    // لایه خش‌خش مستمر پارچه که فقط در بادهای شدید فعال می‌شود
    this.rustleFilter = audioCtx.createBiquadFilter();
    this.rustleFilter.type = 'bandpass';
    this.rustleFilter.frequency.value = 720;
    this.rustleFilter.Q.value = 1.4;

    this.rustleGain = audioCtx.createGain();
    this.rustleGain.gain.value = 0.0001;

    this.rustleFilter.connect(this.rustleGain);
    this.rustleGain.connect(this.resonanceNotch);
    this.resonanceNotch.connect(this.gain);
    this.gain.connect(output);
  }

  /** فعال‌سازی لایه صدای پرچم */
  public start(): void {
    if (this.running) {
      return;
    }

    const now = this.audioCtx.currentTime;
    const noiseBuf = ProceduralSound.getWhiteNoiseBuffer(this.audioCtx, 2);

    this.rustleSource = this.audioCtx.createBufferSource();
    this.rustleSource.buffer = noiseBuf;
    this.rustleSource.loop = true;
    this.rustleSource.connect(this.rustleFilter);
    this.rustleSource.start(now);

    this.running = true;
    this.lastFlapTime = now;
    ProceduralSound.smoothParam(this.gain.gain, this.enabled ? 1.0 : 0.0001, now, 0.15);
  }

  /** توقف نرم صدای پرچم */
  public stop(): void {
    if (!this.running) {
      return;
    }

    const now = this.audioCtx.currentTime;
    ProceduralSound.smoothParam(this.gain.gain, 0.0001, now, 0.08);
    ProceduralSound.smoothParam(this.rustleGain.gain, 0.0001, now, 0.05);

    const rustle = this.rustleSource;
    this.rustleSource = null;
    this.running = false;

    window.setTimeout(() => {
      try {
        rustle?.stop();
      } catch {
        // در صورت توقف قبلی نیازی به اقدام نیست
      }
      rustle?.disconnect();
    }, 240);
  }

  /**
   * به‌روزرسانی صدای پرچم بر اساس سرعت واقعی ذرات پارچه و شدت باد
   */
  public update(flagVelocity: number, windStrength = 3.0, dt = 1 / 60): void {
    if (!this.running || !this.enabled) {
      return;
    }

    const now = this.audioCtx.currentTime;

    // به‌روزرسانی لایه مستمر خش‌خش در بادهای شدید (شدت بالاتر از ۳.۵)
    const strongWindFactor = MathUtils.smoothstep(3.2, 8.5, windStrength);
    const velocityFactor = MathUtils.clamp(flagVelocity / 6.0, 0, 1.2);
    const rustleTarget = strongWindFactor * (0.012 + velocityFactor * 0.045);
    const rustleFreq = MathUtils.lerp(450, 1180, strongWindFactor);

    ProceduralSound.smoothParam(this.rustleGain.gain, Math.max(0.0001, rustleTarget), now, 0.12);
    ProceduralSound.smoothParam(this.rustleFilter.frequency, rustleFreq, now, 0.15);

    // بررسی آستانه سرعت حرکت پارچه برای تولید ضربه شلاقی
    if (flagVelocity < FLAG.flapThreshold) {
      return;
    }

    const timeSinceLast = now - this.lastFlapTime;
    if (timeSinceLast < FLAG.minFlapInterval) {
      return;
    }

    // محاسبه نرخ ضربه در ثانیه متناسب با سرعت پرچم و شدت باد
    const normalizedSpeed = MathUtils.clamp(
      (flagVelocity - FLAG.flapThreshold) / 5.5,
      0.08,
      1.0
    );
    const windRateFactor = MathUtils.clamp(windStrength / 8.0, 0.15, 1.0);
    const targetFlapsPerSec = MathUtils.clamp(
      (0.9 + normalizedSpeed * windRateFactor * FLAG.maxFlapRate),
      0.5,
      FLAG.maxFlapRate
    );

    // الگوریتم ترکیبی احتمال فریم و انباشتگر زمانی برای ریتم طبیعی و غیرتکراری
    this.flapAccumulator += dt * targetFlapsPerSec;
    const triggerChance = MathUtils.clamp(normalizedSpeed * 0.45, 0.05, 0.85);

    if (this.flapAccumulator >= 1.0 && Math.random() <= triggerChance + 0.35) {
      this.flapAccumulator = Math.max(0, this.flapAccumulator - 1.0);
      const randomScale = MathUtils.randomRange(0.3, 1.0);
      const intensity = MathUtils.clamp(normalizedSpeed * randomScale * (0.65 + windRateFactor * 0.55), 0.15, 1.0);
      this.playFlap(intensity);
      this.lastFlapTime = now;
    }
  }

  /**
   * پخش یک ضربه تکی شلاق پارچه با استفاده از Object Pool و Voice Stealing (حداکثر ۸ ضربه همزمان)
   */
  public playFlap(intensity: number): void {
    if (!this.running || !this.enabled) {
      return;
    }
    if (!ProceduralSound.tryAcquireGlobalVoice()) {
      return;
    }

    const now = this.audioCtx.currentTime;
    const slot = ProceduralSound.acquirePoolSlot(this.voicePool, now);
    const impulseBuffer = ProceduralSound.getFlagImpulseBuffer(this.audioCtx, 0.05);

    const source = this.audioCtx.createBufferSource();
    source.buffer = impulseBuffer;
    source.playbackRate.value = MathUtils.randomRange(0.82, 1.24);

    // فیلتر میان‌گذر ۸۰۰ تا ۲۰۰۰ هرتز برای حس واقعی شلاق پارچه
    const bandpass = this.audioCtx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = MathUtils.lerp(800, 2000, Math.random() * 0.65 + intensity * 0.35);
    bandpass.Q.value = MathUtils.randomRange(1.2, 2.4);

    const envGain = this.audioCtx.createGain();
    const peakGain = MathUtils.clamp(intensity, 0.15, 1.0) * 0.42;
    const duration = 0.055 / source.playbackRate.value;

    envGain.gain.setValueAtTime(0.0001, now);
    envGain.gain.linearRampToValueAtTime(peakGain, now + 0.004);
    envGain.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.02);

    source.connect(bandpass);
    bandpass.connect(envGain);
    envGain.connect(this.resonanceNotch);

    slot.active = true;
    slot.startTime = now;
    slot.endTime = now + duration + 0.03;
    slot.source = source;
    slot.gain = envGain;

    source.onended = () => {
      source.disconnect();
      bandpass.disconnect();
      envGain.disconnect();
      if (slot.source === source) {
        slot.active = false;
        slot.source = null;
        slot.gain = null;
      }
      ProceduralSound.releaseGlobalVoice();
    };

    source.start(now);
    source.stop(now + duration + 0.03);
  }

  public dispose(): void {
    this.stop();
    this.rustleFilter.disconnect();
    this.rustleGain.disconnect();
    this.resonanceNotch.disconnect();
    this.gain.disconnect();
  }
}
