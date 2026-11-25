import { MathUtils } from '@/math/MathUtils';
import { ProceduralSound, type PooledVoiceSlot } from './ProceduralSound';

/**
 * مولد صدای برف: سکوت لطیف زمستانی، نسیم بسیار ملایم و صدای قرچ‌قرچ قدم کاراکتر روی برف
 */
export class SnowSound {
  private readonly ctx: AudioContext;
  private readonly output: GainNode;
  private readonly breezeFilter: BiquadFilterNode;
  private readonly stepPool: PooledVoiceSlot[];

  private breezeSource: AudioBufferSourceNode | null = null;
  private intensity = 0;
  private running = false;

  public constructor(audioCtx: AudioContext, destination: AudioNode) {
    this.ctx = audioCtx;
    this.output = audioCtx.createGain();
    this.output.gain.value = 0.0001;
    this.output.connect(destination);

    // نسیم بسیار نرم و خفه برفی
    this.breezeFilter = audioCtx.createBiquadFilter();
    this.breezeFilter.type = 'lowpass';
    this.breezeFilter.frequency.value = 460;
    this.breezeFilter.Q.value = 0.7;
    this.breezeFilter.connect(this.output);

    this.stepPool = ProceduralSound.createVoicePool(4);
  }

  public start(): void {
    if (this.running) return;
    this.breezeSource = this.ctx.createBufferSource();
    this.breezeSource.buffer = ProceduralSound.getPinkNoiseBuffer(this.ctx, 3);
    this.breezeSource.loop = true;
    this.breezeSource.connect(this.breezeFilter);
    this.breezeSource.start();
    this.running = true;
  }

  public setIntensity(intensity: number): void {
    this.intensity = MathUtils.clamp(intensity, 0, 1);
    const now = this.ctx.currentTime;
    const gain = this.intensity > 0.02 ? 0.015 + this.intensity * 0.08 : 0.0001;
    ProceduralSound.smoothParam(this.output.gain, gain, now, 0.25);
    ProceduralSound.smoothParam(this.breezeFilter.frequency, 360 + this.intensity * 260, now, 0.25);
  }

  /** پخش صدای قرچ‌قرچ فشرده‌شدن برف زیر قدم کاراکتر */
  public playSnowFootstep(speed: number): void {
    if (!ProceduralSound.tryAcquireGlobalVoice()) return;
    const now = this.ctx.currentTime;
    const slot = ProceduralSound.acquirePoolSlot(this.stepPool, now);

    const src = this.ctx.createBufferSource();
    src.buffer = ProceduralSound.getShortNoiseBuffer(this.ctx, 0.14);

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600 + Math.random() * 700, now);
    bp.frequency.exponentialRampToValueAtTime(950, now + 0.12);
    bp.Q.value = 1.6;

    const gain = this.ctx.createGain();
    const vol = MathUtils.clamp(0.08 + speed * 0.022, 0.08, 0.24);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.output);

    slot.active = true;
    slot.startTime = now;
    slot.endTime = now + 0.14;
    slot.source = src;
    slot.gain = gain;

    src.onended = () => {
      slot.active = false;
      ProceduralSound.releaseGlobalVoice();
    };
    src.start(now);
    src.stop(now + 0.14);
  }

  public update(_dt: number): void {
    // صدای برف پیوسته و بسیار آرام است
  }

  public stop(): void {
    if (!this.running) return;
    try {
      this.breezeSource?.stop();
    } catch {
      // نادیده گرفتن خطا
    }
    this.breezeSource = null;
    this.running = false;
  }

  public dispose(): void {
    this.stop();
    this.output.disconnect();
  }
}
