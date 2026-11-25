import { FIXED_TIMESTEP, FPS_SAMPLE_SIZE, MAX_DELTA } from '@/config/constants';

/**
 * مدیریت زمان، نرخ فریم و گام زمانی ثابت موتور بازی
 */
export class Time {
  public static readonly FIXED_TIMESTEP = FIXED_TIMESTEP;
  public static readonly MAX_DELTA = MAX_DELTA;

  public deltaTime = 0;
  public elapsedTime = 0;
  public frameCount = 0;
  public fps = 60;

  private lastTimestamp: number | null = null;
  private readonly frameDurations: Float64Array = new Float64Array(FPS_SAMPLE_SIZE);
  private sampleIndex = 0;
  private sampleCount = 0;
  private sampleSum = 0;

  /**
   * به‌روزرسانی زمان در ابتدای هر فریم انیمیشن
   */
  public update(timestamp: number): void {
    if (this.lastTimestamp === null) {
      this.lastTimestamp = timestamp;
      this.deltaTime = 0;
      return;
    }

    const rawDelta = (timestamp - this.lastTimestamp) * 0.001;
    this.lastTimestamp = timestamp;

    const clampedDelta = Math.max(0, Math.min(rawDelta, Time.MAX_DELTA));
    this.deltaTime = clampedDelta;
    this.elapsedTime += clampedDelta;
    this.frameCount += 1;

    if (rawDelta > 0 && rawDelta < 1.0) {
      if (this.sampleCount === FPS_SAMPLE_SIZE) {
        this.sampleSum -= this.frameDurations[this.sampleIndex];
      } else {
        this.sampleCount += 1;
      }

      this.frameDurations[this.sampleIndex] = rawDelta;
      this.sampleSum += rawDelta;
      this.sampleIndex = (this.sampleIndex + 1) % FPS_SAMPLE_SIZE;

      if (this.sampleSum > 0) {
        this.fps = Math.round(this.sampleCount / this.sampleSum);
      }
    }
  }

  /**
   * بازنشانی برچسب زمان پس از توقف یا بازگشت از پس‌زمینه تب
   */
  public resetLastTimestamp(): void {
    this.lastTimestamp = null;
    this.deltaTime = 0;
  }
}
