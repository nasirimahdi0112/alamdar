import { ThunderSound } from '@/audio/ThunderSound';

/**
 * کلاس رعد (Thunder): تولید صدای رعد پروسیجرال با تأخیر فیزیکی بر اساس فاصله صاعقه
 */
export class Thunder {
  private readonly thunderSound: ThunderSound | null;
  private readonly fallbackCallback: ((distance: number) => void) | null;

  public constructor(
    audioCtx?: AudioContext | null,
    output?: AudioNode | null,
    fallbackCallback?: ((distance: number) => void) | null
  ) {
    this.thunderSound = audioCtx && output ? new ThunderSound(audioCtx, output) : null;
    this.fallbackCallback = fallbackCallback ?? null;
  }

  /** پخش صدای رعد بر اساس فاصله (متر) */
  public play(distance: number): void {
    if (this.thunderSound) {
      this.thunderSound.play(distance);
    } else if (this.fallbackCallback) {
      this.fallbackCallback(distance);
    }
  }

  /** تولید مستقیم AudioBuffer صدای رعد در صورت وجود AudioContext */
  public generateThunderSound(duration: number): AudioBuffer | null {
    if (!this.thunderSound) return null;
    return this.thunderSound.generateThunderBuffer(duration, duration > 3.8);
  }

  /** پخش صدای رعد دوردست (بم‌تر و آرام‌تر) */
  public playDistant(): void {
    if (this.thunderSound) {
      this.thunderSound.playDistant();
    } else if (this.fallbackCallback) {
      this.fallbackCallback(1100);
    }
  }

  /** پخش صدای رعد نزدیک (ترسناک‌تر و بلندتر با ترق اولیه) */
  public playClose(): void {
    if (this.thunderSound) {
      this.thunderSound.playClose();
    } else if (this.fallbackCallback) {
      this.fallbackCallback(220);
    }
  }

  public dispose(): void {
    this.thunderSound?.dispose();
  }
}
