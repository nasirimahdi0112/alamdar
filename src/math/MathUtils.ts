/**
 * توابع کمکی ریاضی برای فیزیک، دوربین و شبیه‌سازی
 */
export class MathUtils {
  public static readonly DEG_TO_RAD = Math.PI / 180;
  public static readonly RAD_TO_DEG = 180 / Math.PI;

  /**
   * محدود کردن مقدار در بازه [min, max]
   */
  public static clamp(value: number, min: number, max: number): number {
    if (value < min) {
      return min;
    }
    if (value > max) {
      return max;
    }
    return value;
  }

  /**
   * درون‌یابی خطی بین a و b با ضریب t
   */
  public static lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
  }

  /**
   * درون‌یابی نرم هرمیت در بازه [edge0, edge1]
   */
  public static smoothstep(edge0: number, edge1: number, x: number): number {
    if (edge1 === edge0) {
      return x < edge0 ? 0 : 1;
    }
    const t = MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  /**
   * تبدیل درجه به رادیان
   */
  public static degToRad(deg: number): number {
    return deg * MathUtils.DEG_TO_RAD;
  }

  /**
   * تبدیل رادیان به درجه
   */
  public static radToDeg(rad: number): number {
    return rad * MathUtils.RAD_TO_DEG;
  }

  /**
   * تولید عدد تصادفی در بازه [min, max)
   */
  public static randomRange(min: number, max: number): number {
    return min + Math.random() * (max - min);
  }
}
