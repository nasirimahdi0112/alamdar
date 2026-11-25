import { MathUtils } from '@/math/MathUtils';
import type { MusicScale } from './MusicScale';
import type { MoodType, Note } from './types';

/**
 * مولد هوشمند عبارت‌ها و موتیف‌های ملودی با رعایت فواصل موسیقایی و حال‌وهوای ایرانی-حماسی
 */
export class MelodyGenerator {
  private readonly scale: MusicScale;
  private readonly rootFreq: number;

  /** الگوهای ملودی از پیش تعریف‌شده بر اساس درجات گام */
  private static readonly PRESET_PATTERNS: ReadonlyArray<readonly number[]> = [
    [0, 2, 4, 3, 2, 1, 0],       // الگوی ۱: D - F - A - G - F - E - D (صعودی-نزولی)
    [4, 6, 7, 5, 4, 3, 2],       // الگوی ۲: A - C - D - Bb - A - G - F (تأکید روی پنجم)
    [0, 1, 2, 3, 4, 3, 2, 1, 0], // الگوی ۳: D - E - F - G - A - G - F - E - D (موجی)
  ];

  public constructor(scale: MusicScale, rootFreq = 146.83) {
    this.scale = scale;
    this.rootFreq = rootFreq;
  }

  /** دریافت فرکانس پایه مرجع مولد */
  public getRootFrequency(): number {
    return this.rootFreq;
  }

  /**
   * تولید یک عبارت ملودی با حرکت غالباً پیوسته، حداکثر پرش پنجم، قله و فرود طبیعی
   */
  public generatePhrase(length: number, mood: MoodType = 'calm', octave = 4): Note[] {
    const safeLen = Math.max(4, length);
    const notes: Note[] = [];
    const climaxIndex = Math.floor(safeLen * 0.62);

    let currentDegree = mood === 'mournful' ? 4 : 0;

    for (let i = 0; i < safeLen; i++) {
      // احتمال سکوت ۲۰٪ (به‌جز نت آغازین و پایانی عبارت)
      if (i > 0 && i < safeLen - 1 && Math.random() < 0.2) {
        notes.push({
          frequency: 0,
          duration: MathUtils.randomRange(0.5, 1.1),
          velocity: 0,
        });
        continue;
      }

      if (i > 0) {
        // احتمال تکرار نت قبلی ۳۰٪
        if (Math.random() >= 0.3) {
          currentDegree = this.pickNextDegree(currentDegree, i, climaxIndex, safeLen, mood);
        }
      }

      // فرود روی درجه پایه یا پنجم در انتهای عبارت
      if (i === safeLen - 1) {
        currentDegree = mood === 'tense' ? 1 : 0;
      }

      const freq = this.scale.getNote(currentDegree, octave);
      const isLongNote = i === safeLen - 1 || i === climaxIndex;
      const duration = isLongNote
        ? MathUtils.randomRange(1.3, 2.0)
        : MathUtils.randomRange(0.55, 1.35);

      const velocity = MathUtils.clamp(
        (isLongNote ? 0.85 : 0.62) + MathUtils.randomRange(-0.12, 0.14),
        0.35,
        1.0
      );

      notes.push({ frequency: freq, duration, velocity });
    }

    return notes;
  }

  /** تولید یک عبارت از میان سه الگوی از پیش تعریف‌شده (با تغییر تصادفی مدت و احتمال سکوت/تکرار) */
  public generatePresetPhrase(patternIndex: number, octave = 4): Note[] {
    const safeIdx = ((patternIndex % MelodyGenerator.PRESET_PATTERNS.length) + MelodyGenerator.PRESET_PATTERNS.length) % MelodyGenerator.PRESET_PATTERNS.length;
    const degrees = MelodyGenerator.PRESET_PATTERNS[safeIdx];
    const result: Note[] = [];

    for (let i = 0; i < degrees.length; i++) {
      if (i > 0 && i < degrees.length - 1 && Math.random() < 0.15) {
        result.push({ frequency: 0, duration: 0.65, velocity: 0 });
      }
      const deg = degrees[i];
      const duration = i === degrees.length - 1 ? 1.85 : MathUtils.randomRange(0.65, 1.35);
      const velocity = i === 0 || i === degrees.length - 1 ? 0.82 : MathUtils.randomRange(0.55, 0.8);
      result.push({
        frequency: this.scale.getNote(deg, octave),
        duration,
        velocity,
      });

      // احتمال ۳۰٪ تکرار تأکیدی نت
      if (i < degrees.length - 1 && Math.random() < 0.25) {
        result.push({
          frequency: this.scale.getNote(deg, octave),
          duration: 0.55,
          velocity: velocity * 0.82,
        });
      }
    }

    return result;
  }

  /** تولید یک موتیف ۴ نتی ساده و به یادماندنی برای تکرار و بسط ملودیک */
  public generateMotif(octave = 4): Note[] {
    const motifSeeds: ReadonlyArray<readonly number[]> = [
      [0, 2, 3, 2],
      [4, 3, 2, 0],
      [0, 1, 4, 3],
      [2, 4, 5, 4],
    ];
    const seed = motifSeeds[Math.floor(Math.random() * motifSeeds.length)];
    const durations = [0.75, 0.55, 0.85, 1.4];

    return seed.map((deg, idx) => ({
      frequency: this.scale.getNote(deg, octave),
      duration: durations[idx],
      velocity: idx === 2 ? 0.85 : 0.68,
    }));
  }

  /** ایجاد تغییر جزئی روی یک موتیف (جابجایی یک نت یا تغییر مدت زمان) */
  public varyMotif(motif: readonly Note[]): Note[] {
    if (motif.length === 0) {
      return [];
    }

    const varied: Note[] = motif.map((n) => ({ ...n }));
    const targetIdx = Math.floor(Math.random() * varied.length);
    const chosen = varied[targetIdx];

    if (chosen.frequency > 0) {
      // جابجایی گام‌به‌گام به اندازه نیم‌پرده یا تمام‌پرده
      const shiftSemitones = Math.random() < 0.5 ? 2 : -2;
      chosen.frequency = this.scale.transpose(chosen.frequency, shiftSemitones);
    }

    // تغییر ظریف کشش نت
    chosen.duration = MathUtils.clamp(chosen.duration * MathUtils.randomRange(0.75, 1.35), 0.5, 2.0);
    return varied;
  }

  /** انتخاب درجه بعدی با رعایت حداکثر پرش پنجم و گرایش به حرکت پیوسته */
  private pickNextDegree(
    current: number,
    index: number,
    climaxIndex: number,
    totalLen: number,
    mood: MoodType
  ): number {
    // در حالت مضطرب (tense) تأکید روی فواصل دوم
    if (mood === 'tense') {
      const step = Math.random() < 0.5 ? 1 : -1;
      return MathUtils.clamp(current + step, 0, 5);
    }

    // گرایش صعودی تا نقطه اوج و سپس فرود تدریجی
    const beforeClimax = index <= climaxIndex;
    let directionBias = beforeClimax ? 1 : -1;
    if (mood === 'hopeful') {
      directionBias = index < totalLen - 2 ? 1 : -1;
    } else if (mood === 'mournful') {
      directionBias = index < 2 ? 1 : -1;
    }

    // ۷۵٪ حرکت خطوه‌ای (±۱)، ۱۵٪ پرش سوم (±۲)، ۱۰٪ پرش چهارم یا پنجم (±۳ یا ±۴)
    const r = Math.random();
    let stepSize = 1;
    if (r > 0.9) {
      stepSize = Math.random() < 0.5 ? 3 : 4; // حداکثر پرش پنجم
    } else if (r > 0.75) {
      stepSize = 2;
    }

    const signedStep = Math.random() < 0.72 ? directionBias * stepSize : -directionBias * stepSize;
    return MathUtils.clamp(current + signedStep, 0, 8);
  }
}
