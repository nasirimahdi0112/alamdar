import { ProceduralSound } from './ProceduralSound';
import type { SoundLayer } from './types';

interface DroneBank {
  sineRoot: OscillatorNode;
  triRoot: OscillatorNode;
  sineFifth: OscillatorNode;
  triFifth: OscillatorNode;
  bankGain: GainNode;
}

/**
 * لایه درون (Drone) پیوسته با فاصله پنجم درست (D2 و A2)، LFO بسیار آهسته (±۲ سنت)،
 * فید ۵ ثانیه‌ای و تغییر نت هر ۱۶ میزان با Crossfade سه ثانیه‌ای
 */
export class DroneLayer implements SoundLayer {
  public readonly id = 'music-drone';
  public readonly gain: GainNode;
  public enabled = true;

  private readonly audioCtx: AudioContext;
  private readonly lowpass: BiquadFilterNode;
  private readonly lfoOsc: OscillatorNode;
  private readonly lfoDepth: GainNode;

  private bankA: DroneBank | null = null;
  private bankB: DroneBank | null = null;
  private activeBank: 'A' | 'B' = 'A';
  private running = false;
  private progressionIndex = 0;

  /** توالی پایه‌های هارمونیک هر ۱۶ میزان: [پایه، پنجم درست] */
  private static readonly DRONE_PROGRESSION: ReadonlyArray<readonly [number, number]> = [
    [73.42, 110.0],  // D2 + A2
    [58.27, 87.31],  // Bb1 + F2
    [65.41, 98.0],   // C2 + G2
    [73.42, 110.0],  // D2 + A2
  ];

  public constructor(audioCtx: AudioContext, output: AudioNode) {
    this.audioCtx = audioCtx;

    this.gain = audioCtx.createGain();
    this.gain.gain.value = 0.0001;

    // فیلتر پایین‌گذر گرم برای حذف هارمونیک‌های تیز و ایجاد صدای مخملی
    this.lowpass = audioCtx.createBiquadFilter();
    this.lowpass.type = 'lowpass';
    this.lowpass.frequency.value = 340;
    this.lowpass.Q.value = 0.7;

    this.lowpass.connect(this.gain);
    this.gain.connect(output);

    // LFO بسیار آهسته برای تغییر فرکانس در محدوده ±۲ سنت
    this.lfoOsc = audioCtx.createOscillator();
    this.lfoOsc.type = 'sine';
    this.lfoOsc.frequency.value = 0.11;

    this.lfoDepth = audioCtx.createGain();
    this.lfoDepth.gain.value = 2.0; // ±2 cents روی پارامتر detune
    this.lfoOsc.connect(this.lfoDepth);
  }

  /** آغاز لایه درون با فید ورودی ۵ ثانیه‌ای */
  public start(): void {
    if (this.running) {
      return;
    }

    const now = this.audioCtx.currentTime;
    const [rootFreq, fifthFreq] = DroneLayer.DRONE_PROGRESSION[0];

    this.bankA = this.createBank(rootFreq, fifthFreq, 1.0);
    this.bankB = this.createBank(rootFreq, fifthFreq, 0.0001);
    this.activeBank = 'A';
    this.progressionIndex = 0;

    try {
      this.lfoOsc.start(now);
    } catch {
      // LFO قبلاً استارت شده است
    }

    this.startBank(this.bankA, now);
    this.startBank(this.bankB, now);

    this.running = true;

    // فید این ۵ ثانیه‌ای بسیار نرم
    this.gain.gain.cancelScheduledValues(now);
    this.gain.gain.setValueAtTime(0.0001, now);
    this.gain.gain.linearRampToValueAtTime(this.enabled ? 0.24 : 0.0001, now + 5.0);
  }

  /** توقف لایه درون با فید خروجی نرم */
  public stop(): void {
    if (!this.running) {
      return;
    }

    const now = this.audioCtx.currentTime;
    const fadeOutSec = 1.5;
    this.gain.gain.cancelScheduledValues(now);
    this.gain.gain.setValueAtTime(Math.max(0.0001, this.gain.gain.value), now);
    this.gain.gain.linearRampToValueAtTime(0.0001, now + fadeOutSec);

    const a = this.bankA;
    const b = this.bankB;
    this.bankA = null;
    this.bankB = null;
    this.running = false;

    window.setTimeout(() => {
      if (a) this.destroyBank(a);
      if (b) this.destroyBank(b);
    }, Math.ceil(fadeOutSec * 1000) + 120);
  }

  /** تنظیم سطح صدای درون بدون کلیک */
  public setLevel(level: number): void {
    if (!this.running) {
      return;
    }
    ProceduralSound.smoothParam(
      this.gain.gain,
      this.enabled ? Math.max(0.0001, level) : 0.0001,
      this.audioCtx.currentTime,
      0.5
    );
  }

  /**
   * تغییر نت پایه درون به گام بعدی (هر ۱۶ میزان) با Crossfade ۳ ثانیه‌ای
   */
  public advanceRootNote(): void {
    if (!this.running || !this.bankA || !this.bankB) {
      return;
    }

    this.progressionIndex = (this.progressionIndex + 1) % DroneLayer.DRONE_PROGRESSION.length;
    const [nextRoot, nextFifth] = DroneLayer.DRONE_PROGRESSION[this.progressionIndex];
    this.crossfadeToNotes(nextRoot, nextFifth, 3.0);
  }

  /** تغییر دستی نت‌های درون با Crossfade مشخص */
  public crossfadeToNotes(rootFreq: number, fifthFreq: number, durationSec = 3.0): void {
    if (!this.running || !this.bankA || !this.bankB) {
      return;
    }

    const now = this.audioCtx.currentTime;
    const incoming = this.activeBank === 'A' ? this.bankB : this.bankA;
    const outgoing = this.activeBank === 'A' ? this.bankA : this.bankB;

    incoming.sineRoot.frequency.setValueAtTime(rootFreq, now);
    incoming.triRoot.frequency.setValueAtTime(rootFreq, now);
    incoming.sineFifth.frequency.setValueAtTime(fifthFreq, now);
    incoming.triFifth.frequency.setValueAtTime(fifthFreq, now);

    outgoing.bankGain.gain.cancelScheduledValues(now);
    outgoing.bankGain.gain.setValueAtTime(Math.max(0.0001, outgoing.bankGain.gain.value), now);
    outgoing.bankGain.gain.linearRampToValueAtTime(0.0001, now + durationSec);

    incoming.bankGain.gain.cancelScheduledValues(now);
    incoming.bankGain.gain.setValueAtTime(Math.max(0.0001, incoming.bankGain.gain.value), now);
    incoming.bankGain.gain.linearRampToValueAtTime(1.0, now + durationSec);

    this.activeBank = this.activeBank === 'A' ? 'B' : 'A';
  }

  public update(_dt: number): void {
    // تغییر نت‌ها بر اساس شمارش ۱۶ میزان از سوی MusicEngine هدایت می‌شود
  }

  private createBank(rootFreq: number, fifthFreq: number, initialGain: number): DroneBank {
    const bankGain = this.audioCtx.createGain();
    bankGain.gain.value = initialGain;
    bankGain.connect(this.lowpass);

    const sineRoot = this.audioCtx.createOscillator();
    sineRoot.type = 'sine';
    sineRoot.frequency.value = rootFreq;

    const triRoot = this.audioCtx.createOscillator();
    triRoot.type = 'triangle';
    triRoot.frequency.value = rootFreq;

    const sineFifth = this.audioCtx.createOscillator();
    sineFifth.type = 'sine';
    sineFifth.frequency.value = fifthFreq;

    const triFifth = this.audioCtx.createOscillator();
    triFifth.type = 'triangle';
    triFifth.frequency.value = fifthFreq;

    // توازن دامنه بین موج سینوسی و مثلثی برای بافت گرم
    const rootMix = this.audioCtx.createGain();
    rootMix.gain.value = 0.55;
    const triMix = this.audioCtx.createGain();
    triMix.gain.value = 0.22;
    const fifthMix = this.audioCtx.createGain();
    fifthMix.gain.value = 0.36;

    sineRoot.connect(rootMix);
    triRoot.connect(triMix);
    sineFifth.connect(fifthMix);
    triFifth.connect(triMix);

    rootMix.connect(bankGain);
    triMix.connect(bankGain);
    fifthMix.connect(bankGain);

    // اتصال LFO به detune نوسان‌سازها برای نوسان ±۲ سنت
    this.lfoDepth.connect(sineRoot.detune);
    this.lfoDepth.connect(triRoot.detune);
    this.lfoDepth.connect(sineFifth.detune);
    this.lfoDepth.connect(triFifth.detune);

    return { sineRoot, triRoot, sineFifth, triFifth, bankGain };
  }

  private startBank(bank: DroneBank, startTime: number): void {
    bank.sineRoot.start(startTime);
    bank.triRoot.start(startTime);
    bank.sineFifth.start(startTime);
    bank.triFifth.start(startTime);
  }

  private destroyBank(bank: DroneBank): void {
    try {
      bank.sineRoot.stop();
      bank.triRoot.stop();
      bank.sineFifth.stop();
      bank.triFifth.stop();
    } catch {
      // در صورت توقف پیشین نیازی به اقدام نیست
    }
    bank.sineRoot.disconnect();
    bank.triRoot.disconnect();
    bank.sineFifth.disconnect();
    bank.triFifth.disconnect();
    bank.bankGain.disconnect();
  }

  public dispose(): void {
    this.stop();
    try {
      this.lfoOsc.stop();
    } catch {
      // ممکن است هنوز شروع نشده باشد
    }
    this.lfoOsc.disconnect();
    this.lfoDepth.disconnect();
    this.lowpass.disconnect();
    this.gain.disconnect();
  }
}
