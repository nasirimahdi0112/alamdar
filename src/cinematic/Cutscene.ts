import { MathUtils } from '@/math/MathUtils';
import type { CameraShot } from './CameraShot';
import type {
  AudioCue,
  ColorPreset,
  CutsceneCategory,
  CutsceneConfig,
  CutsceneDialogueLine,
  CutsceneTriggerConfig,
  CutsceneTriggerType,
  EffectCue,
  TitleOverlayCue,
  TriggerCondition,
  CinematicMusicTrack,
} from './types';

/**
 * ماشه خودکار اجرای کات‌سین (مکان، مأموریت، دیالوگ یا رویداد)
 */
export class CutsceneTrigger {
  public readonly type: CutsceneTriggerType;
  public readonly condition: TriggerCondition;
  public readonly once: boolean;
  public triggered = false;

  public constructor(config: CutsceneTriggerConfig) {
    this.type = config.type;
    this.condition = config.condition;
    this.once = config.once;
  }

  public canFire(): boolean {
    return !this.once || !this.triggered;
  }

  public markTriggered(): void {
    this.triggered = true;
  }
}

/**
 * کلاس کات‌سین سینمایی: نگهداری نماها، دیالوگ‌های زمان‌بندی‌شده، نشانه‌های صوتی، افکت‌ها و چرخه پخش
 */
export class Cutscene {
  public readonly id: string;
  public readonly name: string;
  public readonly description: string;
  public readonly category: CutsceneCategory;
  public readonly shots: CameraShot[];
  public readonly dialogues: CutsceneDialogueLine[];
  public readonly audio: AudioCue[];
  public readonly effects: EffectCue[];
  public readonly titles: TitleOverlayCue[];
  public readonly musicTrack: CinematicMusicTrack;
  public readonly colorPreset: ColorPreset;
  public readonly duration: number;
  public readonly episode: number;
  public readonly act: number;
  public readonly isSkippable: boolean;
  public readonly isInterruptible: boolean;
  public readonly prerequisites: string[];
  public readonly triggers: CutsceneTrigger[];

  private elapsed = 0;
  private activeShotIndex = 0;
  private playing = false;
  private paused = false;
  private finished = false;
  private resolvePlay: (() => void) | null = null;

  public constructor(config: CutsceneConfig) {
    this.id = config.id;
    this.name = config.name;
    this.description = config.description;
    this.category = config.category;
    this.shots = config.shots;
    this.dialogues = config.dialogues ? [...config.dialogues] : [];
    this.audio = config.audio ? [...config.audio] : [];
    this.effects = config.effects ? [...config.effects] : [];
    this.titles = config.titles ? [...config.titles] : [];
    this.musicTrack = config.musicTrack ?? 'main';
    this.colorPreset = config.colorPreset ?? 'cold_night';
    this.episode = config.episode;
    this.act = config.act;
    this.isSkippable = config.isSkippable ?? true;
    this.isInterruptible = config.isInterruptible ?? true;
    this.prerequisites = config.prerequisites ? [...config.prerequisites] : [];
    this.triggers = (config.triggers ?? []).map((t) => new CutsceneTrigger(t));

    // محاسبه مدت کل کات‌سین از مجموع مدت تمام نماها
    this.duration = Math.max(
      0.5,
      this.shots.reduce((sum, shot) => sum + shot.getDuration(), 0)
    );
  }

  /** آماده‌سازی نماها برای پخش تازه */
  public async init(): Promise<void> {
    this.elapsed = 0;
    this.activeShotIndex = 0;
    this.finished = false;
    this.paused = false;
    for (const shot of this.shots) {
      shot.init();
    }
  }

  /** شروع پخش کات‌سین و بازگرداندن Promise تا زمان پایان یا رد شدن */
  public play(): Promise<void> {
    this.elapsed = 0;
    this.activeShotIndex = 0;
    this.finished = false;
    this.paused = false;
    this.playing = true;
    if (this.shots.length > 0) {
      this.shots[0].init();
    }
    return new Promise<void>((resolve) => {
      this.resolvePlay = resolve;
    });
  }

  public pause(): void {
    if (this.playing) this.paused = true;
  }

  public resume(): void {
    if (this.playing) this.paused = false;
  }

  public stop(): void {
    this.playing = false;
    this.paused = false;
    this.finished = true;
    this.elapsed = this.duration;
    this.flushResolve();
  }

  public skip(): void {
    if (!this.isSkippable) return;
    this.stop();
  }

  /** به‌روزرسانی زمان کات‌سین و تعیین نمای فعال */
  public update(dt: number): void {
    if (!this.playing || this.paused || this.finished) return;
    this.elapsed += Math.max(0, dt);

    // محاسبه اندیس نمای فعال بر اساس زمان سپری‌شده
    let acc = 0;
    let foundIdx = this.shots.length - 1;
    for (let i = 0; i < this.shots.length; i++) {
      acc += this.shots[i].getDuration();
      if (this.elapsed < acc) {
        foundIdx = i;
        break;
      }
    }
    this.activeShotIndex = Math.max(0, foundIdx);

    if (this.elapsed >= this.duration) {
      this.elapsed = this.duration;
      this.playing = false;
      this.finished = true;
      this.flushResolve();
    }
  }

  public getCurrentShot(): CameraShot {
    return this.shots[Math.min(this.activeShotIndex, this.shots.length - 1)];
  }

  public getCurrentShotIndex(): number {
    return this.activeShotIndex;
  }

  /** یافتن خط زیرنویس فعال در لحظه فعلی (در سطح کات‌سین یا نمای فعال) */
  public getCurrentDialogue(): CutsceneDialogueLine | null {
    for (const line of this.dialogues) {
      if (this.elapsed >= line.startTime && this.elapsed <= line.startTime + line.duration) {
        return line;
      }
    }
    const shot = this.shots[this.activeShotIndex];
    if (shot) {
      const shotElapsed = shot.getElapsed();
      for (const line of shot.getDialogues()) {
        if (shotElapsed >= line.startTime && shotElapsed <= line.startTime + line.duration) {
          return line;
        }
      }
    }
    return null;
  }

  /** یافتن عنوان سینمایی فعال در لحظه فعلی */
  public getCurrentTitle(): TitleOverlayCue | null {
    for (const title of this.titles) {
      if (this.elapsed >= title.startTime && this.elapsed <= title.startTime + title.duration) {
        return title;
      }
    }
    const shot = this.shots[this.activeShotIndex];
    if (shot?.titleOverlay) {
      const t = shot.getElapsed();
      if (t >= shot.titleOverlay.startTime && t <= shot.titleOverlay.startTime + shot.titleOverlay.duration) {
        return shot.titleOverlay;
      }
    }
    return null;
  }

  public getElapsed(): number {
    return this.elapsed;
  }

  public getProgress(): number {
    return MathUtils.clamp(this.elapsed / Math.max(this.duration, 1e-4), 0, 1);
  }

  public isPaused(): boolean {
    return this.paused;
  }

  public isFinished(): boolean {
    return this.finished;
  }

  private flushResolve(): void {
    const fn = this.resolvePlay;
    this.resolvePlay = null;
    fn?.();
  }

  public dispose(): void {
    this.stop();
    for (const shot of this.shots) {
      shot.dispose();
    }
  }
}
