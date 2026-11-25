/**
 * نام گام‌ها و مقام‌های پشتیبانی‌شده در موتور موسیقی علم‌دار
 */
export type ScaleName = 'D_MINOR' | 'D_MAJOR' | 'D_PHRYGIAN' | 'D_HIJAZ';

/** نگاشت نام نت‌ها به فاصله نیم‌پرده‌ای از نت C */
const NOTE_TO_SEMITONE: Readonly<Record<string, number>> = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
};

/**
 * مدیریت گام‌های موسیقی (D مینور، D ماژور، D فریژین و مقام ایرانی D حجاز)
 */
export class MusicScale {
  public static readonly D_MINOR: readonly string[] = ['D', 'E', 'F', 'G', 'A', 'Bb', 'C'];
  public static readonly D_MAJOR: readonly string[] = ['D', 'E', 'F#', 'G', 'A', 'B', 'C#'];
  public static readonly D_PHRYGIAN: readonly string[] = ['D', 'Eb', 'F', 'G', 'A', 'Bb', 'C'];
  public static readonly D_HIJAZ: readonly string[] = ['D', 'Eb', 'F#', 'G', 'A', 'Bb', 'C'];

  private static readonly SCALE_INTERVALS: Readonly<Record<ScaleName, readonly number[]>> = {
    D_MINOR: [0, 2, 3, 5, 7, 8, 10],
    D_MAJOR: [0, 2, 4, 5, 7, 9, 11],
    D_PHRYGIAN: [0, 1, 3, 5, 7, 8, 10],
    D_HIJAZ: [0, 1, 4, 5, 7, 8, 10],
  };

  private static readonly SCALE_NOTES: Readonly<Record<ScaleName, readonly string[]>> = {
    D_MINOR: MusicScale.D_MINOR,
    D_MAJOR: MusicScale.D_MAJOR,
    D_PHRYGIAN: MusicScale.D_PHRYGIAN,
    D_HIJAZ: MusicScale.D_HIJAZ,
  };

  private scaleName: ScaleName;

  public constructor(scaleName: ScaleName = 'D_MINOR') {
    this.scaleName = scaleName;
  }

  /** تغییر گام فعال */
  public setScale(scaleName: ScaleName): void {
    this.scaleName = scaleName;
  }

  /** دریافت نام گام فعال */
  public getScaleName(): ScaleName {
    return this.scaleName;
  }

  /** دریافت نام نت‌های گام فعلی */
  public getNoteNames(): readonly string[] {
    return MusicScale.SCALE_NOTES[this.scaleName];
  }

  /**
   * محاسبه فرکانس یک درجه از گام (شروع از ۰) در اکتاو مشخص
   */
  public getNote(degree: number, octave = 4): number {
    const intervals = MusicScale.SCALE_INTERVALS[this.scaleName];
    const len = intervals.length;
    const octaveOffset = Math.floor(degree / len);
    const wrappedDegree = ((degree % len) + len) % len;

    // نت پایه D در اکتاو مرجع (D4 = 293.6648 Hz)
    const d0Midi = 14; // MIDI نت D0
    const targetMidi = d0Midi + (octave + octaveOffset) * 12 + intervals[wrappedDegree];
    return 440 * Math.pow(2, (targetMidi - 69) / 12);
  }

  /**
   * تبدیل نام استاندارد نت (مانند "D3"، "Bb4" یا "F#3") به فرکانس هرتز
   */
  public getFrequency(noteName: string): number {
    const match = /^([A-G](?:#|b)?)(-?\d+)?$/.exec(noteName.trim());
    if (!match) {
      return 146.83; // D3 پیش‌فرض
    }

    const pitchClass = match[1];
    const octave = match[2] !== undefined ? Number(match[2]) : 4;
    const semitone = NOTE_TO_SEMITONE[pitchClass];
    if (semitone === undefined) {
      return 146.83;
    }

    const midi = (octave + 1) * 12 + semitone;
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  /**
   * انتقال فرکانس پایه به اندازه تعداد نیم‌پرده مشخص (مثبت یا منفی)
   */
  public transpose(baseFreq: number, semitones: number): number {
    return baseFreq * Math.pow(2, semitones / 12);
  }
}
