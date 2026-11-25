import { MathUtils } from '@/math/MathUtils';
import { ProceduralSound } from './ProceduralSound';
import type { SoundLayer } from './types';

export type NightAmbientMood = 'calm' | 'tense' | 'epic' | 'mournful';

interface CricketVoice {
  carrier: OscillatorNode;
  amOsc: OscillatorNode;
  amGain: GainNode;
  voiceGain: GainNode;
  panner: StereoPannerNode;
  baseFreq: number;
  active: boolean;
  timer: number;
  nextToggle: number;
}

/**
 * شبیه‌ساز فضای صوتی شب ایرانی: سکوت پر از صدا، جیرجیرک‌های تصادفی، همهمه دوردست شهر و نسیم ملایم
 */
export class AmbientNight implements SoundLayer {
  public readonly id = 'ambient-night';
  public readonly gain: GainNode;
  public enabled = true;

  private readonly audioCtx: AudioContext;
  private readonly silenceFilter: BiquadFilterNode;
  private readonly silenceGain: GainNode;
  private readonly distantFilter: BiquadFilterNode;
  private readonly distantGain: GainNode;
  private readonly breezeFilter: BiquadFilterNode;
  private readonly breezeGain: GainNode;
  private readonly cricketsBus: GainNode;

  private silenceSource: AudioBufferSourceNode | null = null;
  private breezeSource: AudioBufferSourceNode | null = null;
  private distantOsc: OscillatorNode | null = null;
  private readonly crickets: CricketVoice[] = [];

  private running = false;
  private mood: NightAmbientMood = 'calm';

  public constructor(audioCtx: AudioContext, output: AudioNode) {
    this.audioCtx = audioCtx;

    this.gain = audioCtx.createGain();
    this.gain.gain.value = 0.0001;

    // ۱. لایه سکوت شب (نویز بسیار ملایم ۱۰۰-۳۰۰ هرتز)
    this.silenceFilter = audioCtx.createBiquadFilter();
    this.silenceFilter.type = 'bandpass';
    this.silenceFilter.frequency.value = 190;
    this.silenceFilter.Q.value = 0.9;

    this.silenceGain = audioCtx.createGain();
    this.silenceGain.gain.value = 0.022;

    this.silenceFilter.connect(this.silenceGain);
    this.silenceGain.connect(this.gain);

    // ۲. لایه صدای مبهم دوردست شهری (۵۰-۸۰ هرتز)
    this.distantFilter = audioCtx.createBiquadFilter();
    this.distantFilter.type = 'lowpass';
    this.distantFilter.frequency.value = 95;

    this.distantGain = audioCtx.createGain();
    this.distantGain.gain.value = 0.018;

    this.distantFilter.connect(this.distantGain);
    this.distantGain.connect(this.gain);

    // ۳. لایه نسیم شبانه بسیار ملایم
    this.breezeFilter = audioCtx.createBiquadFilter();
    this.breezeFilter.type = 'lowpass';
    this.breezeFilter.frequency.value = 280;

    this.breezeGain = audioCtx.createGain();
    this.breezeGain.gain.value = 0.025;

    this.breezeFilter.connect(this.breezeGain);
    this.breezeGain.connect(this.gain);

    // ۴. باس مشترک جیرجیرک‌ها (حداکثر ۳ جیرجیرک همزمان)
    this.cricketsBus = audioCtx.createGain();
    this.cricketsBus.gain.value = 0.032;
    this.cricketsBus.connect(this.gain);

    this.gain.connect(output);
  }

  /** آغاز پخش لایه‌های شبانه با فید نرم */
  public start(): void {
    if (this.running) {
      return;
    }

    const now = this.audioCtx.currentTime;
    const pinkBuf = ProceduralSound.getPinkNoiseBuffer(this.audioCtx, 2);

    this.silenceSource = this.audioCtx.createBufferSource();
    this.silenceSource.buffer = pinkBuf;
    this.silenceSource.loop = true;
    this.silenceSource.connect(this.silenceFilter);
    this.silenceSource.start(now);

    this.breezeSource = this.audioCtx.createBufferSource();
    this.breezeSource.buffer = pinkBuf;
    this.breezeSource.loop = true;
    this.breezeSource.connect(this.breezeFilter);
    this.breezeSource.start(now);

    this.distantOsc = this.audioCtx.createOscillator();
    this.distantOsc.type = 'triangle';
    this.distantOsc.frequency.value = 62;
    this.distantOsc.connect(this.distantFilter);
    this.distantOsc.start(now);

    // ساخت ۳ جیرجیرک با فرکانس‌های کمی متفاوت (۴۰۰۰ تا ۶۰۰۰ هرتز) و مدولاسیون دامنه ۱۵ تا ۲۵ هرتز
    const cricketConfigs: ReadonlyArray<readonly [number, number, number]> = [
      [4320, 18, -0.45],
      [4980, 21.5, 0.38],
      [5540, 16.5, -0.12],
    ];

    for (const [freq, chirpRate, panVal] of cricketConfigs) {
      const carrier = this.audioCtx.createOscillator();
      carrier.type = 'sine';
      carrier.frequency.value = freq;

      const amOsc = this.audioCtx.createOscillator();
      amOsc.type = 'sine';
      amOsc.frequency.value = chirpRate;

      // مدولاسیون دامنه برای ایجاد صدای واقعی جیرجیر
      const amGain = this.audioCtx.createGain();
      amGain.gain.value = 0.5;

      const modulatedGain = this.audioCtx.createGain();
      modulatedGain.gain.value = 0.5;
      amOsc.connect(amGain);
      amGain.connect(modulatedGain.gain);

      const voiceGain = this.audioCtx.createGain();
      voiceGain.gain.value = 0.0001;

      const panner = this.audioCtx.createStereoPanner();
      panner.pan.value = panVal;

      carrier.connect(modulatedGain);
      modulatedGain.connect(voiceGain);
      voiceGain.connect(panner);
      panner.connect(this.cricketsBus);

      carrier.start(now);
      amOsc.start(now);

      this.crickets.push({
        carrier,
        amOsc,
        amGain,
        voiceGain,
        panner,
        baseFreq: freq,
        active: false,
        timer: 0,
        nextToggle: MathUtils.randomRange(1.0, 4.5),
      });
    }

    this.running = true;
    this.applyMoodSettings();
    ProceduralSound.smoothParam(this.gain.gain, this.enabled ? 1.0 : 0.0001, now, 0.5);
  }

  /** توقف نرم لایه‌های محیط شب */
  public stop(): void {
    if (!this.running) {
      return;
    }

    const now = this.audioCtx.currentTime;
    ProceduralSound.smoothParam(this.gain.gain, 0.0001, now, 0.12);

    const silence = this.silenceSource;
    const breeze = this.breezeSource;
    const distant = this.distantOsc;
    const activeCrickets = this.crickets.splice(0, this.crickets.length);

    this.silenceSource = null;
    this.breezeSource = null;
    this.distantOsc = null;
    this.running = false;

    window.setTimeout(() => {
      try {
        silence?.stop();
        breeze?.stop();
        distant?.stop();
        for (const c of activeCrickets) {
          c.carrier.stop();
          c.amOsc.stop();
        }
      } catch {
        // نادیده گرفتن خطا در صورت توقف پیشین
      }
      silence?.disconnect();
      breeze?.disconnect();
      distant?.disconnect();
      for (const c of activeCrickets) {
        c.carrier.disconnect();
        c.amOsc.disconnect();
        c.amGain.disconnect();
        c.voiceGain.disconnect();
        c.panner.disconnect();
      }
    }, 320);
  }

  /** تنظیم حال‌وهوای صوتی شب */
  public setMood(mood: NightAmbientMood): void {
    this.mood = mood;
    if (this.running) {
      this.applyMoodSettings();
    }
  }

  /** به‌روزرسانی چرخه روشن/خاموش تصادفی جیرجیرک‌ها هر ۳ تا ۸ ثانیه */
  public update(dt: number): void {
    if (!this.running || !this.enabled) {
      return;
    }

    const allowCrickets = this.mood === 'calm' || this.mood === 'mournful';
    const now = this.audioCtx.currentTime;

    for (let i = 0; i < this.crickets.length; i++) {
      const c = this.crickets[i];
      if (!allowCrickets) {
        if (c.active) {
          c.active = false;
          ProceduralSound.smoothParam(c.voiceGain.gain, 0.0001, now, 0.2);
        }
        continue;
      }

      c.timer += dt;
      if (c.timer >= c.nextToggle) {
        c.timer = 0;
        c.active = !c.active;
        c.nextToggle = c.active
          ? MathUtils.randomRange(2.2, 5.5)
          : MathUtils.randomRange(3.0, 8.0);

        const targetLevel = c.active ? (this.mood === 'mournful' ? 0.35 : 0.65) : 0.0001;
        const pitchShift = this.mood === 'mournful' ? 0.92 : 1.0;
        ProceduralSound.smoothParam(c.carrier.frequency, c.baseFreq * pitchShift, now, 0.15);
        ProceduralSound.smoothParam(c.voiceGain.gain, targetLevel, now, 0.18);
      }
    }
  }

  private applyMoodSettings(): void {
    const now = this.audioCtx.currentTime;
    switch (this.mood) {
      case 'calm':
        ProceduralSound.smoothParam(this.cricketsBus.gain, 0.032, now, 0.4);
        ProceduralSound.smoothParam(this.distantGain.gain, 0.016, now, 0.4);
        ProceduralSound.smoothParam(this.breezeGain.gain, 0.025, now, 0.4);
        ProceduralSound.smoothParam(this.silenceFilter.frequency, 200, now, 0.4);
        break;
      case 'tense':
        ProceduralSound.smoothParam(this.cricketsBus.gain, 0.0001, now, 0.4);
        ProceduralSound.smoothParam(this.distantGain.gain, 0.055, now, 0.4);
        ProceduralSound.smoothParam(this.breezeGain.gain, 0.03, now, 0.4);
        ProceduralSound.smoothParam(this.silenceFilter.frequency, 140, now, 0.4);
        break;
      case 'epic':
        ProceduralSound.smoothParam(this.cricketsBus.gain, 0.0001, now, 0.4);
        ProceduralSound.smoothParam(this.distantGain.gain, 0.032, now, 0.4);
        ProceduralSound.smoothParam(this.breezeGain.gain, 0.06, now, 0.4);
        ProceduralSound.smoothParam(this.silenceFilter.frequency, 240, now, 0.4);
        break;
      case 'mournful':
        ProceduralSound.smoothParam(this.cricketsBus.gain, 0.016, now, 0.4);
        ProceduralSound.smoothParam(this.distantGain.gain, 0.028, now, 0.4);
        ProceduralSound.smoothParam(this.breezeGain.gain, 0.02, now, 0.4);
        ProceduralSound.smoothParam(this.silenceFilter.frequency, 130, now, 0.4);
        break;
    }
  }

  public dispose(): void {
    this.stop();
    this.silenceFilter.disconnect();
    this.silenceGain.disconnect();
    this.distantFilter.disconnect();
    this.distantGain.disconnect();
    this.breezeFilter.disconnect();
    this.breezeGain.disconnect();
    this.cricketsBus.disconnect();
    this.gain.disconnect();
  }
}
