import { AnimationBlender, type AnimationLayer, UPPER_BODY_BONES } from './AnimationBlender';
import { AnimationClip, Keyframe } from './AnimationClip';
import { AnimationPlayer } from './AnimationPlayer';

/**
 * نقطه تجمیع سیستم انیمیشن اسکلتی کاراکتر (AnimationClip، AnimationPlayer، AnimationBlender و Keyframe)
 */
export { AnimationBlender, AnimationClip, AnimationPlayer, Keyframe, UPPER_BODY_BONES };
export type { AnimationLayer };

/** کش مرکزی کلیپ‌های انیمیشن پروسیجرال برای جلوگیری از تولید تکراری در حافظه */
export class AnimationLibrary {
  private static readonly clipCache: Map<string, AnimationClip> = new Map();

  /** ثبت یا دریافت یک کلیپ کش‌شده بر اساس کلید یکتا */
  public static getOrCreate(key: string, generator: () => AnimationClip): AnimationClip {
    const existing = AnimationLibrary.clipCache.get(key);
    if (existing) {
      return existing;
    }
    const created = generator();
    AnimationLibrary.clipCache.set(key, created);
    return created;
  }

  /** پاک‌سازی کش کلیپ‌ها هنگام خروج از بازی */
  public static clear(): void {
    AnimationLibrary.clipCache.clear();
  }
}
