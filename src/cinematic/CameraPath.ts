import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import type { CurveType, EasingType } from './types';

/**
 * نقطه کنترلی در مسیر حرکت دوربین سینمایی
 */
export class PathPoint {
  public readonly position: Vec3;
  public readonly lookAt: Vec3;
  public readonly fov: number;
  public readonly time: number;
  public readonly easing: EasingType;

  public constructor(
    position: Vec3,
    lookAt: Vec3,
    fov = 45,
    time = 0,
    easing: EasingType = 'easeInOut'
  ) {
    this.position = position.clone();
    this.lookAt = lookAt.clone();
    this.fov = fov;
    this.time = MathUtils.clamp(time, 0, 1);
    this.easing = easing;
  }
}

/** اعمال تابع نرم‌سازی (Easing) روی پارامتر t در بازه [0, 1] */
export function applyEasing(t: number, easing: EasingType): number {
  const x = MathUtils.clamp(t, 0, 1);
  switch (easing) {
    case 'linear':
      return x;
    case 'easeIn':
      return x * x;
    case 'easeOut':
      return 1 - (1 - x) * (1 - x);
    case 'easeInOut':
      return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
    case 'easeInCubic':
      return x * x * x;
    case 'easeOutCubic':
      return 1 - Math.pow(1 - x, 3);
    case 'easeInOutCubic':
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }
}

/**
 * مسیر سه‌بعدی حرکت دوربین با پشتیبانی از منحنی خطی، بزیه و کاتمول-روم و کش نمونه‌برداری
 */
export class CameraPath {
  public readonly points: PathPoint[] = [];
  public readonly curveType: CurveType;
  public duration = 5.0;
  public isLooping = false;

  // کش نمونه‌های محاسبه‌شده برای کاهش تخصیص حافظه و افزایش نرخ فریم
  private cachedSamples: PathPoint[] | null = null;
  private cachedSampleCount = 0;

  public constructor(curveType: CurveType = 'catmull-rom', duration = 5.0) {
    this.curveType = curveType;
    this.duration = Math.max(0.1, duration);
  }

  /** افزودن نقطه کنترلی جدید به مسیر و مرتب‌سازی بر اساس زمان */
  public addPoint(
    position: Vec3,
    lookAt: Vec3,
    fov = 45,
    time = 0,
    easing: EasingType = 'easeInOut'
  ): this {
    this.points.push(new PathPoint(position, lookAt, fov, time, easing));
    this.points.sort((a, b) => a.time - b.time);
    this.invalidateCache();
    return this;
  }

  /** حذف نقطه کنترلی با اندیس مشخص */
  public removePoint(index: number): void {
    if (index >= 0 && index < this.points.length) {
      this.points.splice(index, 1);
      this.invalidateCache();
    }
  }

  /** محاسبه موقعیت دوربین در زمان نرمال‌شده t (0 تا 1) */
  public getPosition(t: number): Vec3 {
    if (this.points.length === 0) return Vec3.zero();
    if (this.points.length === 1) return this.points[0].position.clone();
    const u = this.normalizeT(t);
    return this.evaluateVec3(u, (p) => p.position);
  }

  /** محاسبه نقطه هدف نگاه دوربین در زمان نرمال‌شده t (0 تا 1) */
  public getLookAt(t: number): Vec3 {
    if (this.points.length === 0) return Vec3.zero();
    if (this.points.length === 1) return this.points[0].lookAt.clone();
    const u = this.normalizeT(t);
    return this.evaluateVec3(u, (p) => p.lookAt);
  }

  /** محاسبه میدان دید (FOV) در زمان نرمال‌شده t */
  public getFOV(t: number): number {
    if (this.points.length === 0) return 45;
    if (this.points.length === 1) return this.points[0].fov;
    const u = this.normalizeT(t);
    const { idxA, idxB, localT } = this.findSegment(u);
    const eased = applyEasing(localT, this.points[idxA].easing);
    return MathUtils.lerp(this.points[idxA].fov, this.points[idxB].fov, eased);
  }

  public getDuration(): number {
    return this.duration;
  }

  public setDuration(duration: number): void {
    this.duration = Math.max(0.1, duration);
  }

  /** نمونه‌برداری کش‌شده از مسیر برای پیش‌نمایش یا حرکت یکنواخت */
  public sample(count: number): PathPoint[] {
    const safeCount = Math.max(2, Math.floor(count));
    if (this.cachedSamples && this.cachedSampleCount === safeCount) {
      return this.cachedSamples;
    }
    const out: PathPoint[] = [];
    for (let i = 0; i < safeCount; i++) {
      const t = i / (safeCount - 1);
      out.push(new PathPoint(this.getPosition(t), this.getLookAt(t), this.getFOV(t), t, 'linear'));
    }
    this.cachedSamples = out;
    this.cachedSampleCount = safeCount;
    return out;
  }

  private invalidateCache(): void {
    this.cachedSamples = null;
    this.cachedSampleCount = 0;
  }

  private normalizeT(t: number): number {
    if (this.isLooping) {
      const mod = t % 1;
      return mod < 0 ? mod + 1 : mod;
    }
    return MathUtils.clamp(t, 0, 1);
  }

  private findSegment(u: number): { idxA: number; idxB: number; localT: number } {
    const n = this.points.length;
    if (u <= this.points[0].time) return { idxA: 0, idxB: 1, localT: 0 };
    if (u >= this.points[n - 1].time) return { idxA: n - 2, idxB: n - 1, localT: 1 };

    for (let i = 0; i < n - 1; i++) {
      const t0 = this.points[i].time;
      const t1 = this.points[i + 1].time;
      if (u >= t0 && u <= t1) {
        const span = Math.max(1e-5, t1 - t0);
        return { idxA: i, idxB: i + 1, localT: (u - t0) / span };
      }
    }
    return { idxA: n - 2, idxB: n - 1, localT: 1 };
  }

  /** ارزیابی نقطه سه‌بعدی بر اساس نوع منحنی (خطی، بزیه یا کاتمول-روم) */
  private evaluateVec3(u: number, getter: (p: PathPoint) => Vec3): Vec3 {
    if (this.curveType === 'bezier') {
      return this.evaluateBezier(u, getter);
    }

    const { idxA, idxB, localT } = this.findSegment(u);
    const eased = applyEasing(localT, this.points[idxA].easing);

    if (this.curveType === 'linear' || this.points.length < 3) {
      return getter(this.points[idxA]).clone().lerp(getter(this.points[idxB]), eased);
    }

    // منحنی Catmull-Rom با عبور دقیق از تمام نقاط کلیدی
    const n = this.points.length;
    const p0 = getter(this.points[Math.max(0, idxA - 1)]);
    const p1 = getter(this.points[idxA]);
    const p2 = getter(this.points[idxB]);
    const p3 = getter(this.points[Math.min(n - 1, idxB + 1)]);

    const t = eased;
    const t2 = t * t;
    const t3 = t2 * t;

    const x =
      0.5 *
      (2 * p1.x +
        (-p0.x + p2.x) * t +
        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
    const y =
      0.5 *
      (2 * p1.y +
        (-p0.y + p2.y) * t +
        (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
        (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
    const z =
      0.5 *
      (2 * p1.z +
        (-p0.z + p2.z) * t +
        (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 +
        (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3);

    return new Vec3(x, y, z);
  }

  /** الگوریتم De Casteljau برای منحنی بزیه مرتبه دلخواه */
  private evaluateBezier(u: number, getter: (p: PathPoint) => Vec3): Vec3 {
    const eased = applyEasing(u, this.points[0].easing);
    let pts = this.points.map((p) => getter(p).clone());
    while (pts.length > 1) {
      const next: Vec3[] = [];
      for (let i = 0; i < pts.length - 1; i++) {
        next.push(pts[i].clone().lerp(pts[i + 1], eased));
      }
      pts = next;
    }
    return pts[0];
  }

  public dispose(): void {
    this.points.length = 0;
    this.invalidateCache();
  }
}
