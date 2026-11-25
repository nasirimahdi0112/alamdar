import { AnimationBlender, UPPER_BODY_BONES } from './AnimationBlender';
import type { AnimationClip } from './AnimationClip';
import type { Skeleton } from './Skeleton';
import type { BoneTransform } from './types';

/**
 * پخش‌کننده انیمیشن اسکلتی با انتقال نرم (Cross-Fade)، لایه بالاتنه (حمل پرچم) و انتشار رویدادهای قدم
 */
export class AnimationPlayer {
  private readonly skeleton: Skeleton;
  private currentClip: AnimationClip | null = null;
  private previousClip: AnimationClip | null = null;
  private upperOverlayClip: AnimationClip | null = null;

  private currentTime = 0;
  private previousTime = 0;
  private upperTime = 0;
  private upperWeight = 0;
  private targetUpperWeight = 0;

  private blendDuration = 0;
  private blendElapsed = 0;
  private speed = 1.0;
  private playing = false;
  private paused = false;
  private finished = false;
  private onEventCallback: ((eventName: string) => void) | null = null;

  public constructor(skeleton: Skeleton) {
    this.skeleton = skeleton;
  }

  /** ثبت شنونده رویدادهای انیمیشن (مثل footstep_left و footstep_right) */
  public setEventListener(cb: (eventName: string) => void): void {
    this.onEventCallback = cb;
  }

  /** پخش فوری یک کلیپ انیمیشن */
  public play(clip: AnimationClip): void {
    this.currentClip = clip;
    this.previousClip = null;
    this.currentTime = 0;
    this.blendDuration = 0;
    this.blendElapsed = 0;
    this.playing = true;
    this.paused = false;
    this.finished = false;
  }

  /** انتقال نرم (Cross-Fade) از انیمیشن فعلی به کلیپ جدید در مدت مشخص */
  public blendTo(clip: AnimationClip, duration = 0.2): void {
    if (this.currentClip === clip && this.playing && !this.finished) {
      return;
    }
    if (!this.currentClip || duration <= 0.005) {
      this.play(clip);
      return;
    }
    this.previousClip = this.currentClip;
    this.previousTime = this.currentTime;
    this.currentClip = clip;
    this.currentTime = 0;
    this.blendDuration = duration;
    this.blendElapsed = 0;
    this.playing = true;
    this.paused = false;
    this.finished = false;
  }

  /** فعال یا غیرفعال کردن لایه بالاتنه (برای حمل پرچم همزمان با راه رفتن یا دویدن) */
  public setUpperBodyOverlay(clip: AnimationClip | null, active: boolean): void {
    if (clip) {
      this.upperOverlayClip = clip;
    }
    this.targetUpperWeight = active && this.upperOverlayClip ? 1.0 : 0.0;
  }

  public stop(): void {
    this.playing = false;
    this.paused = false;
    this.currentTime = 0;
    this.finished = false;
  }

  public pause(): void {
    this.paused = true;
  }

  public resume(): void {
    this.paused = false;
  }

  public setSpeed(speed: number): void {
    this.speed = Math.max(0.1, speed);
  }

  public getCurrentTime(): number {
    return this.currentTime;
  }

  public getCurrentClipName(): string {
    return this.currentClip?.name ?? 'none';
  }

  public isFinished(): boolean {
    return this.finished;
  }

  /**
   * پیشبرد زمان، نمونه‌برداری keyframes، ترکیب نرم، انتشار رویدادها و اعمال روی اسکلت
   */
  public update(dt: number): void {
    if (!this.playing || this.paused || !this.currentClip) {
      return;
    }

    const prevTimeBeforeStep = this.currentTime;
    const step = dt * this.speed;
    this.currentTime += step;

    const dur = this.currentClip.duration;
    if (this.currentClip.loop) {
      const wrapped = this.currentTime % dur;
      this.emitEvents(this.currentClip, prevTimeBeforeStep % dur, wrapped, wrapped < prevTimeBeforeStep % dur);
      this.currentTime = wrapped;
    } else {
      this.emitEvents(this.currentClip, prevTimeBeforeStep, Math.min(this.currentTime, dur), false);
      if (this.currentTime >= dur) {
        this.currentTime = dur;
        this.finished = true;
      }
    }

    let finalPose = this.currentClip.sample(this.currentTime);

    // ترکیب Cross-Fade با کلیپ قبلی
    if (this.previousClip && this.blendDuration > 0) {
      this.blendElapsed += dt;
      this.previousTime += dt;
      const alpha = Math.min(1, this.blendElapsed / this.blendDuration);
      if (alpha >= 1) {
        this.previousClip = null;
        this.blendDuration = 0;
      } else {
        const prevPose = this.previousClip.sample(this.previousTime);
        finalPose = this.mixPoses(prevPose, finalPose, alpha);
      }
    }

    // ترکیب لایه بالاتنه (مثل انیمیشن حمل پرچم همزمان با راه رفتن/دویدن)
    this.upperWeight += (this.targetUpperWeight - this.upperWeight) * Math.min(1, dt * 7.5);
    if (this.upperOverlayClip && this.upperWeight > 0.01) {
      this.upperTime = (this.upperTime + dt) % this.upperOverlayClip.duration;
      const upperPose = this.upperOverlayClip.sample(this.upperTime);
      for (const [boneName, upperTr] of upperPose.entries()) {
        if (!UPPER_BODY_BONES.has(boneName)) continue;
        const baseTr = finalPose.get(boneName);
        if (!baseTr) {
          finalPose.set(boneName, upperTr);
        } else {
          finalPose.set(boneName, AnimationBlender.interpolateTransform(baseTr, upperTr, this.upperWeight));
        }
      }
    }

    this.applyPoseToSkeleton(finalPose);
  }

  private mixPoses(
    fromPose: Map<string, BoneTransform>,
    toPose: Map<string, BoneTransform>,
    alpha: number
  ): Map<string, BoneTransform> {
    const out = new Map<string, BoneTransform>();
    for (const [name, toTr] of toPose.entries()) {
      const fromTr = fromPose.get(name);
      out.set(name, fromTr ? AnimationBlender.interpolateTransform(fromTr, toTr, alpha) : toTr);
    }
    for (const [name, fromTr] of fromPose.entries()) {
      if (!out.has(name)) {
        out.set(name, fromTr);
      }
    }
    return out;
  }

  private applyPoseToSkeleton(pose: Map<string, BoneTransform>): void {
    this.skeleton.resetPose();
    for (const [boneName, tr] of pose.entries()) {
      const bone = this.skeleton.getBone(boneName);
      if (!bone) continue;
      bone.localRotation.multiply(tr.rotation).normalize();
      if (tr.position) {
        bone.localPosition.add(tr.position);
      }
      if (tr.scale) {
        bone.localScale.copy(tr.scale);
      }
    }
  }

  private emitEvents(clip: AnimationClip, prevT: number, currT: number, wrapped: boolean): void {
    if (!this.onEventCallback || clip.events.length === 0) return;
    for (let i = 0; i < clip.events.length; i++) {
      const ev = clip.events[i];
      const fired = wrapped
        ? ev.time >= prevT || ev.time < currT
        : ev.time >= prevT && ev.time < currT;
      if (fired) {
        this.onEventCallback(ev.name);
      }
    }
  }
}
