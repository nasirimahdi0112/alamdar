import { MathUtils } from '@/math/MathUtils';
import { ProceduralSound, type PooledVoiceSlot } from './ProceduralSound';

/**
 * مولد صدای باران پروسیجرال با لایه نویز سفید/صورتی فیلترشده و برخورد تصادفی قطرات روی آسفالت و سنگفرش
 */
export class RainSound {
  private readonly ctx: AudioContext;
  private readonly output: GainNode;
  private readonly sheetGain: GainNode;
  private readonly detailGain: GainNode;
  private readonly sheetFilter: BiquadFilterNode;
  private readonly detailFilter: BiquadFilterNode;
  private readonly dropPool: PooledVoiceSlot[];

  private sheetSource: AudioBufferSourceNode | null = null;
  private detailSource: AudioBufferSourceNode | null = null;
  private intensity = 0;
  private dropTimer = 0;
  private running = false;

  public constructor(audioCtx: AudioContext, destination: AudioNode) {
    this.ctx = audioCtx;
    this.output = audioCtx.createGain();
    this.output.gain.value = 0.0001;
    this.output.connect(destination);

    // لایه پیوسته باران (نویز صورتی با فیلتر میان‌گذر برای صدای یکنواخت بارش)
    this.sheetFilter = audioCtx.createBiquadFilter();
    this.sheetFilter.type = 'bandpass';
    this.sheetFilter.frequency.value = 1200;
    this.sheetFilter.Q.value = 0.55;

    this.sheetGain = audioCtx.createGain();
    this.sheetGain.gain.value = 0.72;
    this.sheetFilter.connect(this.sheetGain);
    this.sheetGain.connect(this.output);

    // لایه جزئیات ریزقطره‌ها (فرکانس بالا)
    this.detailFilter = audioCtx.createBiquadFilter();
    this.detailFilter.type = 'highpass';
    this.detailFilter.frequency.value = 3400;

    this.detailGain = audioCtx.createGain();
    this.detailGain.gain.value = 0.28;
    this.detailFilter.connect(this.detailGain);
    this.detailGain.connect(this.output);

    this.dropPool = ProceduralSound.createVoicePool(8);
  }

  /** شروع پخش حلقه‌های پایه صدای باران */
  public start(): void {
    if (this.running) return;
    const pink = ProceduralSound.getPinkNoiseBuffer(this.ctx, 3);
    const white = ProceduralSound.getWhiteNoiseBuffer(this.ctx, 2);

    this.sheetSource = this.ctx.createBufferSource();
    this.sheetSource.buffer = pink;
    this.sheetSource.loop = true;
    this.sheetSource.connect(this.sheetFilter);
    this.sheetSource.start();

    this.detailSource = this.ctx.createBufferSource();
    this.detailSource.buffer = white;
    this.detailSource.loop = true;
    this.detailSource.connect(this.detailFilter);
    this.detailSource.start();

    this.running = true;
  }

  /** تنظیم شدت باران (۰ تا ۱) با تغییر نرم بلندی و فرکانس فیلتر */
  public setIntensity(intensity: number): void {
    this.intensity = MathUtils.clamp(intensity, 0, 1);
    const now = this.ctx.currentTime;
    const targetGain = this.intensity > 0.01 ? 0.03 + this.intensity * 0.42 : 0.0001;
    ProceduralSound.smoothParam(this.output.gain, targetGain, now, 0.18);
    ProceduralSound.smoothParam(this.sheetFilter.frequency, 900 + this.intensity * 1350, now, 0.2);
    ProceduralSound.smoothParam(this.detailFilter.frequency, 4200 - this.intensity * 1500, now, 0.2);
  }

  /** به‌روزرسانی فریم‌به‌فریم برای تولید صدای ریزقطره‌های برخوردکننده به سطوح نزدیک */
  public update(dt: number): void {
    if (!this.running || this.intensity < 0.05) return;
    this.dropTimer -= dt;
    if (this.dropTimer <= 0) {
      this.triggerDropletPing();
      const baseInterval = MathUtils.lerp(0.24, 0.045, this.intensity);
      this.dropTimer = baseInterval * (0.6 + Math.random() * 0.8);
    }
  }

  private triggerDropletPing(): void {
    if (!ProceduralSound.tryAcquireGlobalVoice()) return;
    const now = this.ctx.currentTime;
    const slot = ProceduralSound.acquirePoolSlot(this.dropPool, now);

    const src = this.ctx.createBufferSource();
    src.buffer = ProceduralSound.getShortNoiseBuffer(this.ctx, 0.03);

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1800 + Math.random() * 3200;
    bp.Q.value = 3.2;

    const gain = this.ctx.createGain();
    const peak = (0.04 + Math.random() * 0.08) * this.intensity;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0005, peak), now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.output);

    slot.active = true;
    slot.startTime = now;
    slot.endTime = now + 0.032;
    slot.source = src;
    slot.gain = gain;

    src.onended = () => {
      slot.active = false;
      ProceduralSound.releaseGlobalVoice();
    };
    src.start(now);
    src.stop(now + 0.032);
  }

  public stop(): void {
    if (!this.running) return;
    try {
      this.sheetSource?.stop();
      this.detailSource?.stop();
    } catch {
      // نادیده گرفتن خطای توقف مجدد
    }
    this.sheetSource = null;
    this.detailSource = null;
    this.running = false;
  }

  public dispose(): void {
    this.stop();
    this.output.disconnect();
  }
}
