import { Quaternion } from '@/math/Quaternion';
import { Vec3 } from '@/math/Vec3';
import type { AnimationEvent, BoneTransform } from './types';

/**
 * فریم کلیدی منفرد برای یک استخوان در لحظه مشخص از انیمیشن
 */
export class Keyframe {
  public readonly time: number;
  public readonly position?: Vec3;
  public readonly rotation: Quaternion;
  public readonly scale?: Vec3;

  public constructor(time: number, rotation: Quaternion, position?: Vec3, scale?: Vec3) {
    this.time = time;
    this.rotation = rotation;
    this.position = position;
    this.scale = scale;
  }
}

/**
 * کلیپ انیمیشن اسکلتی شامل فریم‌های کلیدی هر استخوان و رویدادهای زمان‌بندی‌شده (مثل صدای قدم)
 */
export class AnimationClip {
  public readonly name: string;
  public readonly duration: number;
  public readonly loop: boolean;
  public readonly keyframes: Map<string, Keyframe[]> = new Map();
  public readonly events: AnimationEvent[] = [];

  public constructor(name: string, duration: number, loop = true) {
    this.name = name;
    this.duration = Math.max(duration, 0.01);
    this.loop = loop;
  }

  /** افزودن یک Keyframe جدید برای استخوان مشخص به ترتیب زمانی */
  public addKeyframe(boneName: string, time: number, transform: BoneTransform): void {
    let list = this.keyframes.get(boneName);
    if (!list) {
      list = [];
      this.keyframes.set(boneName, list);
    }
    const kf = new Keyframe(
      time,
      new Quaternion(transform.rotation.x, transform.rotation.y, transform.rotation.z, transform.rotation.w),
      transform.position ? transform.position.clone() : undefined,
      transform.scale ? transform.scale.clone() : undefined
    );
    list.push(kf);
    if (list.length > 1 && list[list.length - 2].time > time) {
      list.sort((a, b) => a.time - b.time);
    }
  }

  /** افزودن رویداد انیمیشن (مثل footstep_left یا footstep_right) */
  public addEvent(time: number, name: string): void {
    this.events.push({ time, name });
  }

  /** دریافت مدت کل کلیپ به ثانیه */
  public getDuration(): number {
    return this.duration;
  }

  /**
   * نمونه‌برداری از تمام استخوان‌های کلیپ در زمان دلخواه با lerp برای موقعیت/مقیاس و slerp برای چرخش
   */
  public sample(time: number, outMap?: Map<string, BoneTransform>): Map<string, BoneTransform> {
    const result = outMap ?? new Map<string, BoneTransform>();
    const wrapped = this.loop
      ? ((time % this.duration) + this.duration) % this.duration
      : Math.max(0, Math.min(time, this.duration));

    for (const [boneName, frames] of this.keyframes.entries()) {
      if (frames.length === 0) continue;
      if (frames.length === 1 || wrapped <= frames[0].time) {
        const f = frames[0];
        result.set(boneName, {
          rotation: new Quaternion(f.rotation.x, f.rotation.y, f.rotation.z, f.rotation.w),
          position: f.position ? f.position.clone() : undefined,
          scale: f.scale ? f.scale.clone() : undefined,
        });
        continue;
      }

      const last = frames[frames.length - 1];
      if (wrapped >= last.time) {
        result.set(boneName, {
          rotation: new Quaternion(last.rotation.x, last.rotation.y, last.rotation.z, last.rotation.w),
          position: last.position ? last.position.clone() : undefined,
          scale: last.scale ? last.scale.clone() : undefined,
        });
        continue;
      }

      // جستجوی دودویی سریع برای یافتن دو فریم کلیدی مجاور
      let lo = 0;
      let hi = frames.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (frames[mid].time <= wrapped) lo = mid;
        else hi = mid;
      }

      const a = frames[lo];
      const b = frames[hi];
      const span = Math.max(b.time - a.time, 1e-5);
      const t = (wrapped - a.time) / span;

      const rot = new Quaternion(a.rotation.x, a.rotation.y, a.rotation.z, a.rotation.w).slerp(b.rotation, t);
      const pos = a.position && b.position ? a.position.clone().lerp(b.position, t) : a.position?.clone();
      const scl = a.scale && b.scale ? a.scale.clone().lerp(b.scale, t) : a.scale?.clone();

      result.set(boneName, { rotation: rot, position: pos, scale: scl });
    }

    return result;
  }
}
