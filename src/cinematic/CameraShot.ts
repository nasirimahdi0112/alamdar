import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import type { CameraPath } from './CameraPath';
import type {
  AudioCue,
  CutsceneDialogueLine,
  ShotConfig,
  ShotEffect,
  ShotType,
  TitleOverlayCue,
  TransitionType,
} from './types';

/**
 * کلاس پایه نمای سینمایی دوربین: تعریف موقعیت، نقطه نگاه، مسیر حرکت، افکت‌ها، دیالوگ‌ها و ترنزیشن‌ها
 */
export class CameraShot {
  public readonly id: string;
  public readonly type: ShotType;
  public readonly position: Vec3;
  public readonly lookAt: Vec3;
  public readonly fov: number;
  public readonly duration: number;
  public readonly path: CameraPath | null;
  public readonly effects: ShotEffect[];
  public readonly dialogues: CutsceneDialogueLine[];
  public readonly audio: AudioCue[];
  public readonly transitionIn: TransitionType;
  public readonly transitionOut: TransitionType;
  public readonly shakeIntensity: number;
  public readonly slowMotionFactor: number;
  public readonly titleOverlay: TitleOverlayCue | null;

  protected elapsed = 0;
  protected readonly currentPosition: Vec3;
  protected readonly currentLookAt: Vec3;
  protected currentFov: number;

  public constructor(config: ShotConfig) {
    this.id = config.id;
    this.type = config.type;
    this.position = config.position.clone();
    this.lookAt = config.lookAt.clone();
    this.fov = config.fov ?? CINEMATIC_CONFIG.CAMERA.CINEMATIC_FOV;
    this.duration = Math.max(0.25, config.duration);
    this.path = config.path ?? null;
    this.effects = config.effects ? [...config.effects] : [];
    this.dialogues = config.dialogues ? [...config.dialogues] : [];
    this.audio = config.audio ? [...config.audio] : [];
    this.transitionIn = config.transitionIn ?? 'cut';
    this.transitionOut = config.transitionOut ?? 'cut';
    this.shakeIntensity = config.shakeIntensity ?? 0;
    this.slowMotionFactor = config.slowMotionFactor ?? 1.0;
    this.titleOverlay = config.titleOverlay ?? null;

    this.currentPosition = this.position.clone();
    this.currentLookAt = this.lookAt.clone();
    this.currentFov = this.fov;
  }

  /** آماده‌سازی نما پیش از شروع پخش */
  public init(): void {
    this.elapsed = 0;
    this.currentPosition.copy(this.position);
    this.currentLookAt.copy(this.lookAt);
    this.currentFov = this.fov;
    if (this.path && this.path.points.length > 0) {
      this.currentPosition.copy(this.path.getPosition(0));
      this.currentLookAt.copy(this.path.getLookAt(0));
      this.currentFov = this.path.getFOV(0);
    }
  }

  /** پیشبرد زمان نما و محاسبه موقعیت، نگاه و FOV لحظه‌ای دوربین */
  public update(dt: number): void {
    this.elapsed = Math.min(this.duration, this.elapsed + Math.max(0, dt));
    const progress = this.getProgress();

    if (this.path && this.path.points.length > 0) {
      this.currentPosition.copy(this.path.getPosition(progress));
      this.currentLookAt.copy(this.path.getLookAt(progress));
      this.currentFov = this.path.getFOV(progress);
    } else {
      this.onUpdateMotion(progress, dt);
    }
  }

  /** متد قابل بازنویسی توسط زیرکلاس‌های ۱۵ نوع نمای سینمایی */
  protected onUpdateMotion(_progress: number, _dt: number): void {
    // نمای ثابت به صورت پیش‌فرض تغییر مکان ندارد
  }

  public getProgress(): number {
    return MathUtils.clamp(this.elapsed / Math.max(this.duration, 1e-4), 0, 1);
  }

  public getElapsed(): number {
    return this.elapsed;
  }

  public getCameraPosition(): Vec3 {
    return this.currentPosition.clone();
  }

  public getCameraLookAt(): Vec3 {
    return this.currentLookAt.clone();
  }

  public getCameraFOV(): number {
    return this.currentFov;
  }

  public getDuration(): number {
    return this.duration;
  }

  public getEffects(): ShotEffect[] {
    return this.effects;
  }

  public getDialogues(): CutsceneDialogueLine[] {
    return this.dialogues;
  }

  public isFinished(): boolean {
    return this.elapsed >= this.duration;
  }

  public dispose(): void {
    this.path?.dispose();
  }
}
