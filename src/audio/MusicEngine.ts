import { MUSIC } from '@/config/audioConfig';
import { MathUtils } from '@/math/MathUtils';
import { DroneLayer } from './DroneLayer';
import { MelodyGenerator } from './MelodyGenerator';
import { MusicScale } from './MusicScale';
import { PercussionLayer } from './PercussionLayer';
import { ProceduralSound } from './ProceduralSound';
import type { MoodType, Note, SoundLayer } from './types';

/**
 * موتور تولید موسیقی پروسیجرال حماسی-ایرانی شامل درون، ملودی، کوبه‌ای ۶/۸ و شبیه‌ساز ساز ایرانی (تار/کمانچه)
 */
export class MusicEngine implements SoundLayer {
  public readonly id = 'music-engine';
  public readonly gain: GainNode;
  public enabled = true;

  private readonly audioCtx: AudioContext;
  private readonly scale: MusicScale;
  private readonly melodyGenerator: MelodyGenerator;
  private readonly droneLayer: DroneLayer;
  private readonly percussionLayer: PercussionLayer;
  private readonly melodyBus: GainNode;
  private readonly persianBus: GainNode;
  private readonly formantFilters: BiquadFilterNode[] = [];
  private readonly persianWave: PeriodicWave;

  private running = false;
  private intensity = 1; // پیش‌فرض آغازین: درون + ملودی آرام
  private mood: MoodType = 'calm';
  private bpm: number = MUSIC.bpm;

  private phraseQueue: Note[] = [];
  private noteTimer = 0;
  private nextNoteDelay = 1.6;
  private barTimer = 0;
  private barCount = 0;
  private patternIndex = 0;

  public constructor(audioCtx: AudioContext, output: AudioNode) {
    this.audioCtx = audioCtx;
    this.scale = new MusicScale('D_MINOR');
    this.melodyGenerator = new MelodyGenerator(this.scale, MUSIC.rootFrequency);

    this.gain = audioCtx.createGain();
    this.gain.gain.value = 0.0001;
    this.gain.connect(output);

    this.droneLayer = new DroneLayer(audioCtx, this.gain);
    this.percussionLayer = new PercussionLayer(audioCtx, this.gain);

    this.melodyBus = audioCtx.createGain();
    this.melodyBus.gain.value = 0.34;
    this.melodyBus.connect(this.gain);

    // زنجیره فیلترهای فرمانت (۸۰۰، ۱۲۰۰ و ۲۴۰۰ هرتز) برای شبیه‌سازی رنگ صدای تار و کمانچه
    this.persianBus = audioCtx.createGain();
    this.persianBus.gain.value = 0.28;

    const formantFreqs = [800, 1200, 2400];
    const formantGains = [0.55, 0.45, 0.3];
    for (let i = 0; i < formantFreqs.length; i++) {
      const bp = audioCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = formantFreqs[i];
      bp.Q.value = 4.2;

      const fGain = audioCtx.createGain();
      fGain.gain.value = formantGains[i];

      this.persianBus.connect(bp);
      bp.connect(fGain);
      fGain.connect(this.gain);
      this.formantFilters.push(bp);
    }

    // موج سفارشی غنی از هارمونیک‌های ساز زهی ایرانی
    const real = new Float32Array([0, 0.9, 0.55, 0.38, 0.24, 0.16, 0.1, 0.06, 0.03]);
    const imag = new Float32Array(real.length);
    this.persianWave = audioCtx.createPeriodicWave(real, imag);

    this.refillPhraseQueue();
  }

  /** آغاز پخش موسیقی پروسیجرال */
  public start(): void {
    if (this.running) {
      return;
    }

    const now = this.audioCtx.currentTime;
    this.running = true;
    this.barTimer = 0;
    this.barCount = 0;
    this.noteTimer = 0;
    this.nextNoteDelay = 1.4;

    this.droneLayer.start();
    this.percussionLayer.setTempo(this.bpm);
    this.percussionLayer.start();
    this.applyIntensityLayers();

    ProceduralSound.smoothParam(this.gain.gain, this.enabled ? 1.0 : 0.0001, now, 0.4);
  }

  /** توقف نرم تمام لایه‌های موسیقی */
  public stop(): void {
    if (!this.running) {
      return;
    }

    this.running = false;
    ProceduralSound.smoothParam(this.gain.gain, 0.0001, this.audioCtx.currentTime, 0.25);
    this.droneLayer.stop();
    this.percussionLayer.stop();
  }

  /**
   * تنظیم سطح شدت موسیقی:
   * ۰: فقط درون | ۱: درون + ملودی آرام | ۲: + کوبه‌ای ملایم | ۳: همه لایه‌ها حماسی
   */
  public setIntensity(level: number): void {
    this.intensity = Math.round(MathUtils.clamp(level, 0, 3));
    if (this.running) {
      this.applyIntensityLayers();
    }
  }

  /** تغییر حال‌وهوای موسیقی (امیدوار، حماسی، غمگین، مضطرب، آرام) */
  public setMood(mood: MoodType): void {
    this.mood = mood;

    switch (mood) {
      case 'hopeful':
        this.scale.setScale('D_MAJOR');
        this.percussionLayer.setPattern('6/8_soft');
        break;
      case 'epic':
        this.scale.setScale('D_HIJAZ');
        this.percussionLayer.setPattern('6/8_epic');
        break;
      case 'mournful':
        this.scale.setScale('D_MINOR');
        this.percussionLayer.setEnabled(false);
        break;
      case 'tense':
        this.scale.setScale('D_PHRYGIAN');
        this.percussionLayer.setEnabled(false);
        break;
      case 'calm':
      default:
        this.scale.setScale('D_MINOR');
        this.percussionLayer.setPattern('6/8_persian');
        break;
    }

    this.refillPhraseQueue();
    if (this.running) {
      this.applyIntensityLayers();
    }
  }

  /** تنظیم تمپو موسیقی (BPM) */
  public setTempo(bpm: number): void {
    this.bpm = MathUtils.clamp(bpm, 48, 140);
    this.percussionLayer.setTempo(this.bpm);
  }

  /** به‌روزرسانی زمان‌بندی میزان‌ها، ملودی و لایه کوبه‌ای */
  public update(dt: number): void {
    if (!this.running || !this.enabled) {
      return;
    }

    // مدت یک میزان ۶/۸ برابر با ۳ ضرب در تمپو فعلی
    const barDuration = (60 / this.bpm) * 3;
    this.barTimer += dt;
    if (this.barTimer >= barDuration) {
      this.barTimer -= barDuration;
      this.barCount += 1;

      // انتخاب الگوی جدید ملودی هر ۸ میزان
      if (this.barCount % 8 === 0) {
        this.patternIndex = Math.floor(Math.random() * 3);
        this.refillPhraseQueue();
      }

      // تغییر نت پایه درون هر ۱۶ میزان با Crossfade سه ثانیه‌ای
      if (this.barCount % 16 === 0) {
        this.droneLayer.advanceRootNote();
      }
    }

    this.droneLayer.update(dt);
    this.percussionLayer.update(dt);

    // پخش نت بعدی ملودی در صورت فعال بودن لایه ملودی (شدت >= ۱)
    if (this.intensity >= 1) {
      this.noteTimer += dt;
      if (this.noteTimer >= this.nextNoteDelay) {
        this.noteTimer = 0;
        this.playNextMelodyNote();
      }
    }
  }

  private applyIntensityLayers(): void {
    const now = this.audioCtx.currentTime;
    const allowPercussion =
      this.intensity >= 2 && this.mood !== 'mournful' && this.mood !== 'tense';

    this.droneLayer.setLevel(this.intensity === 0 ? 0.28 : 0.22);
    ProceduralSound.smoothParam(
      this.melodyBus.gain,
      this.intensity >= 1 ? (this.intensity >= 3 ? 0.42 : 0.3) : 0.0001,
      now,
      0.5
    );
    ProceduralSound.smoothParam(
      this.persianBus.gain,
      this.intensity >= 1 ? (this.intensity >= 3 ? 0.42 : 0.24) : 0.0001,
      now,
      0.5
    );

    this.percussionLayer.setEnabled(allowPercussion);
    if (allowPercussion) {
      this.percussionLayer.setPattern(this.intensity >= 3 ? '6/8_epic' : '6/8_persian');
      this.percussionLayer.setLevel(this.intensity >= 3 ? 0.46 : 0.28);
    }
  }

  private refillPhraseQueue(): void {
    if (Math.random() < 0.55) {
      this.phraseQueue = this.melodyGenerator.generatePresetPhrase(this.patternIndex, 4);
    } else if (Math.random() < 0.5) {
      const motif = this.melodyGenerator.generateMotif(4);
      this.phraseQueue = [...motif, ...this.melodyGenerator.varyMotif(motif)];
    } else {
      this.phraseQueue = this.melodyGenerator.generatePhrase(8, this.mood, 4);
    }
  }

  private playNextMelodyNote(): void {
    if (this.phraseQueue.length === 0) {
      this.refillPhraseQueue();
    }

    const note = this.phraseQueue.shift();
    if (!note) {
      return;
    }

    const tempoScale = MUSIC.bpm / this.bpm;
    const duration = MathUtils.clamp(note.duration * tempoScale, 0.5, 2.2);
    this.nextNoteDelay = duration * (this.mood === 'epic' ? 0.88 : 1.05);

    if (note.frequency <= 0 || note.velocity <= 0) {
      return;
    }

    // تناوب هوشمند بین سینت ملودی گرم و ساز ایرانی تار/کمانچه
    const usePersianInstrument = this.intensity >= 3 || Math.random() < 0.55;
    if (usePersianInstrument) {
      this.playPersianInstrumentNote(note.frequency, duration, note.velocity);
    } else {
      this.playSynthMelodyNote(note.frequency, duration, note.velocity);
    }
  }

  /** اجرای نت با نوسان‌ساز سینوسی + اره‌ای فیلترشده و ویبراتوی ملایم */
  private playSynthMelodyNote(freq: number, duration: number, velocity: number): void {
    if (!ProceduralSound.tryAcquireGlobalVoice()) {
      return;
    }

    const now = this.audioCtx.currentTime;
    const attack = 0.08;
    const release = 0.38;
    const stopAt = now + duration + release;

    const sineOsc = this.audioCtx.createOscillator();
    sineOsc.type = 'sine';
    sineOsc.frequency.setValueAtTime(freq, now);

    const sawOsc = this.audioCtx.createOscillator();
    sawOsc.type = 'sawtooth';
    sawOsc.frequency.setValueAtTime(freq, now);

    const sawFilter = this.audioCtx.createBiquadFilter();
    sawFilter.type = 'lowpass';
    sawFilter.frequency.setValueAtTime(Math.min(2200, freq * 3.5), now);
    sawFilter.Q.value = 1.2;

    // ویبراتو با فرکانس ۵.۵ هرتز
    const vibOsc = this.audioCtx.createOscillator();
    vibOsc.type = 'sine';
    vibOsc.frequency.value = 5.5;
    const vibGain = this.audioCtx.createGain();
    vibGain.gain.setValueAtTime(0, now);
    vibGain.gain.linearRampToValueAtTime(freq * 0.008, now + 0.25);

    vibOsc.connect(vibGain);
    vibGain.connect(sineOsc.frequency);
    vibGain.connect(sawOsc.frequency);

    const sawMix = this.audioCtx.createGain();
    sawMix.gain.value = 0.22;

    const env = this.audioCtx.createGain();
    const peak = 0.22 * velocity;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + attack);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * 0.65), now + duration);
    env.gain.exponentialRampToValueAtTime(0.0001, stopAt);

    sineOsc.connect(env);
    sawOsc.connect(sawFilter);
    sawFilter.connect(sawMix);
    sawMix.connect(env);
    env.connect(this.melodyBus);

    sineOsc.onended = () => {
      sineOsc.disconnect();
      sawOsc.disconnect();
      sawFilter.disconnect();
      sawMix.disconnect();
      vibOsc.disconnect();
      vibGain.disconnect();
      env.disconnect();
      ProceduralSound.releaseGlobalVoice();
    };

    sineOsc.start(now);
    sawOsc.start(now);
    vibOsc.start(now);
    sineOsc.stop(stopAt + 0.02);
    sawOsc.stop(stopAt + 0.02);
    vibOsc.stop(stopAt + 0.02);
  }

  /** اجرای نت با شکل موج سفارشی ساز ایرانی (تار/کمانچه) و فیلترهای فرمانت + ویبراتو ۵ تا ۷ هرتز */
  private playPersianInstrumentNote(freq: number, duration: number, velocity: number): void {
    if (!ProceduralSound.tryAcquireGlobalVoice()) {
      return;
    }

    const now = this.audioCtx.currentTime;
    const attack = 0.06;
    const release = 0.42;
    const stopAt = now + duration + release;

    const osc = this.audioCtx.createOscillator();
    osc.setPeriodicWave(this.persianWave);
    // گلیساندوی بسیار ظریف ابتدای نت (تحریر ملایم ایرانی)
    osc.frequency.setValueAtTime(freq * 0.985, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.07);

    // ویبراتوی ۵ تا ۷ هرتز
    const vibOsc = this.audioCtx.createOscillator();
    vibOsc.type = 'sine';
    vibOsc.frequency.value = MathUtils.randomRange(5.2, 6.8);
    const vibGain = this.audioCtx.createGain();
    vibGain.gain.setValueAtTime(0.0001, now);
    vibGain.gain.linearRampToValueAtTime(freq * 0.011, now + 0.22);

    vibOsc.connect(vibGain);
    vibGain.connect(osc.frequency);

    const env = this.audioCtx.createGain();
    const peak = 0.46 * velocity;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + attack);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * 0.52), now + duration);
    env.gain.exponentialRampToValueAtTime(0.0001, stopAt);

    osc.connect(env);
    env.connect(this.persianBus);

    osc.onended = () => {
      osc.disconnect();
      vibOsc.disconnect();
      vibGain.disconnect();
      env.disconnect();
      ProceduralSound.releaseGlobalVoice();
    };

    osc.start(now);
    vibOsc.start(now);
    osc.stop(stopAt + 0.02);
    vibOsc.stop(stopAt + 0.02);
  }

  public dispose(): void {
    this.stop();
    this.droneLayer.dispose();
    this.percussionLayer.dispose();
    for (const f of this.formantFilters) {
      f.disconnect();
    }
    this.melodyBus.disconnect();
    this.persianBus.disconnect();
    this.gain.disconnect();
  }
}
