import { MathUtils } from '@/math/MathUtils';
import { ProceduralSound } from './ProceduralSound';

/**
 * مولد صدای باد شدید و سوت طوفان (زوزه باد بین ساختمان‌ها و وزش‌های ناگهانی)
 */
export class WindStormSound {
  private readonly ctx: AudioContext;
  private readonly output: GainNode;
  private readonly roarFilter: BiquadFilterNode;
  private readonly howlFilter: BiquadFilterNode;
  private readonly howlGain: GainNode;

  private roarSource: AudioBufferSourceNode | null = null;
  private howlSource: AudioBufferSourceNode | null = null;
  private intensity = 0;
  private gustBoost = 0;
  private elapsed = 0;
  private running = false;

  public constructor(audioCtx: AudioContext, destination: AudioNode) {
    this.ctx = audioCtx;
    this.output = audioCtx.createGain();
    this.output.gain.value = 0.0001;
    this.output.connect(destination);

    // غرش بم باد طوفانی
    this.roarFilter = audioCtx.createBiquadFilter();
    this.roarFilter.type = 'bandpass';
    this.roarFilter.frequency.value = 320;
    this.roarFilter.Q.value = 1.4;
    this.roarFilter.connect(this.output);

    // زوزه و سوت فرکانس متوسط-بالا در طوفان و کولاک
    this.howlFilter = audioCtx.createBiquadFilter();
    this.howlFilter.type = 'bandpass';
    this.howlFilter.frequency.value = 740;
    this.howlFilter.Q.value = 7.5;

    this.howlGain = audioCtx.createGain();
    this.howlGain.gain.value = 0.22;
    this.howlFilter.connect(this.howlGain);
    this.howlGain.connect(this.output);
  }

  public start(): void {
    if (this.running) return;
    const pink = ProceduralSound.getPinkNoiseBuffer(this.ctx, 3);
    const white = ProceduralSound.getWhiteNoiseBuffer(this.ctx, 2);

    this.roarSource = this.ctx.createBufferSource();
    this.roarSource.buffer = pink;
    this.roarSource.loop = true;
    this.roarSource.connect(this.roarFilter);
    this.roarSource.start();

    this.howlSource = this.ctx.createBufferSource();
    this.howlSource.buffer = white;
    this.howlSource.loop = true;
    this.howlSource.connect(this.howlFilter);
    this.howlSource.start();

    this.running = true;
  }

  /** تنظیم شدت طوفان (۰ تا ۱) */
  public setIntensity(intensity: number): void {
    this.intensity = MathUtils.clamp(intensity, 0, 1);
  }

  /** اعمال جهش لحظه‌ای هنگام وزش ناگهانی باد */
  public triggerGust(strength = 1.0): void {
    this.gustBoost = Math.max(this.gustBoost, MathUtils.clamp(strength, 0.2, 1.4));
  }

  public update(dt: number): void {
    if (!this.running) return;
    this.elapsed += dt;
    this.gustBoost = Math.max(0, this.gustBoost - dt * 0.45);

    const combined = MathUtils.clamp(this.intensity + this.gustBoost * 0.55, 0, 1.3);
    const now = this.ctx.currentTime;

    const targetGain = combined > 0.04 ? MathUtils.clamp(combined * 0.36, 0.001, 0.45) : 0.0001;
    const sway = Math.sin(this.elapsed * 0.9) * 0.5 + 0.5;
    const roarFreq = 220 + combined * 380 + sway * 140;
    const howlFreq = 580 + combined * 560 + Math.sin(this.elapsed * 1.7) * 190;

    ProceduralSound.smoothParam(this.output.gain, targetGain, now, 0.14);
    ProceduralSound.smoothParam(this.roarFilter.frequency, roarFreq, now, 0.16);
    ProceduralSound.smoothParam(this.howlFilter.frequency, howlFreq, now, 0.12);
    ProceduralSound.smoothParam(this.howlGain.gain, Math.max(0.02, (combined - 0.25) * 0.34), now, 0.15);
  }

  public stop(): void {
    if (!this.running) return;
    try {
      this.roarSource?.stop();
      this.howlSource?.stop();
    } catch {
      // نادیده گرفتن خطا
    }
    this.roarSource = null;
    this.howlSource = null;
    this.running = false;
  }

  public dispose(): void {
    this.stop();
    this.output.disconnect();
  }
}
