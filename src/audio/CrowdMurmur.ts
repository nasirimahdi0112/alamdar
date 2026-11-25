import { MathUtils } from '@/math/MathUtils';
import { ProceduralSound, type PooledVoiceSlot } from './ProceduralSound';
import type { SoundLayer } from './types';

interface MurmurLayer {
  source: AudioBufferSourceNode;
  filter: BiquadFilterNode;
  lfo: OscillatorNode;
  lfoGain: GainNode;
  layerGain: GainNode;
}

/**
 * شبیه‌ساز پروسیجرال صدای جمعیت: ۵ لایه زمزمه انسانی، الگوی شعار «دو-دو-یک» و دست‌زدن
 */
export class CrowdMurmur implements SoundLayer {
  public readonly id = 'crowd-murmur';
  public readonly gain: GainNode;
  public enabled = true;

  private readonly audioCtx: AudioContext;
  private readonly murmurBus: GainNode;
  private readonly chantBus: GainNode;
  private readonly clapBus: GainNode;
  private readonly layers: MurmurLayer[] = [];
  private readonly clapPool: PooledVoiceSlot[];

  private running = false;
  private crowdSize = 0;
  private chanting = false;
  private clapping = false;
  private chantTimer = 0;
  private chantStep = 0;
  private clapTimer = 0;

  /** الگوی زمانی شعار «دو-دو-یک» به ثانیه */
  private static readonly CHANT_INTERVALS: readonly number[] = [0.34, 0.34, 0.62, 0.34, 0.34, 0.9];

  public constructor(audioCtx: AudioContext, output: AudioNode) {
    this.audioCtx = audioCtx;
    this.clapPool = ProceduralSound.createVoicePool(6);

    this.gain = audioCtx.createGain();
    this.gain.gain.value = 0.0001;

    this.murmurBus = audioCtx.createGain();
    this.murmurBus.gain.value = 0.0001;
    this.murmurBus.connect(this.gain);

    this.chantBus = audioCtx.createGain();
    this.chantBus.gain.value = 0.25;
    this.chantBus.connect(this.gain);

    this.clapBus = audioCtx.createGain();
    this.clapBus.gain.value = 0.22;
    this.clapBus.connect(this.gain);

    this.gain.connect(output);
  }

  /** آغاز تولید لایه‌های زمزمه جمعیت (در اندازه ۰ عملاً بی‌صدا می‌ماند) */
  public start(): void {
    if (this.running) {
      return;
    }

    const now = this.audioCtx.currentTime;
    const pinkBuf = ProceduralSound.getPinkNoiseBuffer(this.audioCtx, 2);

    // ۵ لایه نویز فیلترشده در باند فرکانسی صدای انسان (۲۰۰ تا ۸۰۰ هرتز) با مدولاسیون متفاوت
    const formantFreqs = [230, 350, 480, 620, 760];
    const modRates = [0.21, 0.33, 0.47, 0.29, 0.56];

    for (let i = 0; i < formantFreqs.length; i++) {
      const source = this.audioCtx.createBufferSource();
      source.buffer = pinkBuf;
      source.loop = true;

      const filter = this.audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = formantFreqs[i];
      filter.Q.value = 3.2;

      const layerGain = this.audioCtx.createGain();
      layerGain.gain.value = 0.16;

      const lfo = this.audioCtx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = modRates[i];

      const lfoGain = this.audioCtx.createGain();
      lfoGain.gain.value = 0.07;

      lfo.connect(lfoGain);
      lfoGain.connect(layerGain.gain);

      source.connect(filter);
      filter.connect(layerGain);
      layerGain.connect(this.murmurBus);

      source.start(now, i * 0.35);
      lfo.start(now);

      this.layers.push({ source, filter, lfo, lfoGain, layerGain });
    }

    this.running = true;
    this.applyCrowdLevel();
    ProceduralSound.smoothParam(this.gain.gain, this.enabled ? 1.0 : 0.0001, now, 0.25);
  }

  /** توقف نرم صدای جمعیت */
  public stop(): void {
    if (!this.running) {
      return;
    }

    const now = this.audioCtx.currentTime;
    ProceduralSound.smoothParam(this.gain.gain, 0.0001, now, 0.12);

    const activeLayers = this.layers.splice(0, this.layers.length);
    this.running = false;
    this.chanting = false;
    this.clapping = false;

    window.setTimeout(() => {
      for (const layer of activeLayers) {
        try {
          layer.source.stop();
          layer.lfo.stop();
        } catch {
          // نادیده گرفتن خطا
        }
        layer.source.disconnect();
        layer.filter.disconnect();
        layer.lfo.disconnect();
        layer.lfoGain.disconnect();
        layer.layerGain.disconnect();
      }
    }, 300);
  }

  /** تنظیم کامل وضعیت صوتی جمعیت بر اساس تعداد، تراکم، شعار، جشن و درصد حرکت */
  public setCrowdMetrics(
    size: number,
    density: number,
    isChanting: boolean,
    isCelebrating: boolean,
    movingRatio: number
  ): void {
    this.crowdSize = Math.max(0, size);
    this.chanting = isChanting;
    this.clapping = isCelebrating || (isChanting && size >= 60);
    this.applyCrowdLevel(density, movingRatio);
  }

  /** تنظیم اندازه جمعیت: ۰ سکوت، ۱-۵۰ ملایم، ۵۰-۵۰۰ قوی، ۵۰۰+ با شعار */
  public setCrowdSize(size: number): void {
    this.crowdSize = Math.max(0, size);
    if (this.crowdSize === 0) {
      this.chanting = false;
      this.clapping = false;
    }
    this.applyCrowdLevel(0.05, 0.35);
  }

  public startChant(): void {
    this.chanting = true;
    this.chantTimer = 0;
    this.chantStep = 0;
  }

  public stopChant(): void {
    this.chanting = false;
  }

  public startClapping(): void {
    this.clapping = true;
    this.clapTimer = 0;
  }

  public stopClapping(): void {
    this.clapping = false;
  }

  /** به‌روزرسانی ریتم شعار «دو-دو-یک»، ضربه‌های دست‌زدن/جشن و صدای قدم‌های جمعی */
  public update(dt: number): void {
    if (!this.running || !this.enabled || this.crowdSize <= 0) {
      return;
    }

    if (this.chanting) {
      this.chantTimer += dt;
      const interval = CrowdMurmur.CHANT_INTERVALS[this.chantStep];
      if (this.chantTimer >= interval) {
        this.chantTimer = 0;
        const accent = this.chantStep === 2 || this.chantStep === 5 ? 1.0 : 0.72;
        this.triggerChantPulse(accent);
        this.chantStep = (this.chantStep + 1) % CrowdMurmur.CHANT_INTERVALS.length;
      }
    }

    if (this.clapping) {
      this.clapTimer += dt;
      const density = MathUtils.clamp(this.crowdSize / 250, 0.25, 2.5);
      const nextClap = 0.08 / density;
      if (this.clapTimer >= nextClap) {
        this.clapTimer = 0;
        if (Math.random() < 0.75) {
          this.triggerClap();
        }
      }
    }
  }

  private applyCrowdLevel(density = 0.05, movingRatio = 0.3): void {
    if (!this.running) {
      return;
    }
    const now = this.audioCtx.currentTime;
    let targetGain = 0.0001;

    if (this.crowdSize > 0 && this.crowdSize <= 50) {
      targetGain = MathUtils.lerp(0.05, 0.17, this.crowdSize / 50);
    } else if (this.crowdSize > 50 && this.crowdSize <= 500) {
      targetGain = MathUtils.lerp(0.17, 0.44, (this.crowdSize - 50) / 450);
    } else if (this.crowdSize > 500) {
      targetGain = Math.min(0.62, 0.46 + Math.min(0.16, density * 0.4 + movingRatio * 0.08));
    }

    ProceduralSound.smoothParam(this.murmurBus.gain, targetGain, now, 0.35);
    ProceduralSound.smoothParam(this.chantBus.gain, this.chanting ? Math.min(0.42, 0.18 + this.crowdSize * 0.00025) : 0.0001, now, 0.25);
    ProceduralSound.smoothParam(this.clapBus.gain, this.clapping ? Math.min(0.32, 0.14 + this.crowdSize * 0.00015) : 0.0001, now, 0.25);
  }

  /** تولید یک هجای هماهنگ شعار در بازه ۳۰۰ تا ۶۰۰ هرتز */
  private triggerChantPulse(accent: number): void {
    if (!ProceduralSound.tryAcquireGlobalVoice()) {
      return;
    }
    const now = this.audioCtx.currentTime;
    const dur = 0.24;
    const baseFreq = MathUtils.randomRange(310, 420);

    const osc1 = this.audioCtx.createOscillator();
    const osc2 = this.audioCtx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.value = baseFreq;
    osc2.frequency.value = baseFreq * 1.498;

    const formant = this.audioCtx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.value = MathUtils.randomRange(420, 590);
    formant.Q.value = 2.8;

    const env = this.audioCtx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.14 * accent, now + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc1.connect(formant);
    osc2.connect(formant);
    formant.connect(env);
    env.connect(this.chantBus);

    osc1.onended = () => {
      osc1.disconnect();
      osc2.disconnect();
      formant.disconnect();
      env.disconnect();
      ProceduralSound.releaseGlobalVoice();
    };

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.02);
    osc2.stop(now + dur + 0.02);
  }

  /** تولید صدای یک دست‌زدن کوتاه در باند ۱۰۰۰ تا ۳۰۰۰ هرتز */
  private triggerClap(): void {
    if (!ProceduralSound.tryAcquireGlobalVoice()) {
      return;
    }
    const now = this.audioCtx.currentTime;
    const slot = ProceduralSound.acquirePoolSlot(this.clapPool, now);
    const buf = ProceduralSound.getShortNoiseBuffer(this.audioCtx, 0.06);

    const src = this.audioCtx.createBufferSource();
    src.buffer = buf;

    const bp = this.audioCtx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = MathUtils.randomRange(1000, 3000);
    bp.Q.value = 1.6;

    const env = this.audioCtx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(MathUtils.randomRange(0.12, 0.28), now + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

    src.connect(bp);
    bp.connect(env);
    env.connect(this.clapBus);

    slot.active = true;
    slot.startTime = now;
    slot.endTime = now + 0.07;
    slot.source = src;
    slot.gain = env;

    src.onended = () => {
      src.disconnect();
      bp.disconnect();
      env.disconnect();
      if (slot.source === src) {
        slot.active = false;
        slot.source = null;
        slot.gain = null;
      }
      ProceduralSound.releaseGlobalVoice();
    };

    src.start(now);
    src.stop(now + 0.07);
  }

  public dispose(): void {
    this.stop();
    this.murmurBus.disconnect();
    this.chantBus.disconnect();
    this.clapBus.disconnect();
    this.gain.disconnect();
  }
}
