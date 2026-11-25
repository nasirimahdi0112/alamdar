import type { CinematicAudio } from '@/audio/CinematicAudio';
import type { CameraDirector } from './CameraDirector';
import type { CameraEffects } from './CameraEffects';
import type { CameraShot } from './CameraShot';
import type { CameraTransition } from './CameraTransition';
import type { CinematicUI } from './CinematicUI';
import type { Cutscene } from './Cutscene';
import { CutTransition } from './transitions/CutTransition';
import { DissolveTransition } from './transitions/DissolveTransition';
import { FadeTransition } from './transitions/FadeTransition';
import { IrisTransition } from './transitions/IrisTransition';
import { JumpCutTransition } from './transitions/JumpCutTransition';
import { LumaTransition } from './transitions/LumaTransition';
import { MatchCutTransition } from './transitions/MatchCutTransition';
import { MontageTransition } from './transitions/MontageTransition';
import { WhipPanTransition } from './transitions/WhipPanTransition';
import { WipeTransition } from './transitions/WipeTransition';
import type { CinematicWorldBridge, PlayerState, TransitionType } from './types';

/**
 * مدیر ترنزیشن‌های سینمایی بین نماها
 */
export class TransitionManager {
  private activeTransition: CameraTransition | null = null;

  public start(type: TransitionType): void {
    this.activeTransition?.dispose();
    this.activeTransition = this.createTransition(type);
    this.activeTransition.start();
  }

  public update(dt: number): void {
    if (!this.activeTransition) return;
    this.activeTransition.update(dt);
    if (this.activeTransition.isFinished()) {
      this.activeTransition = null;
    }
  }

  public render(renderPass?: GPURenderPassEncoder): void {
    this.activeTransition?.render(renderPass);
  }

  public renderOverlay(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    this.activeTransition?.renderOverlay(ctx, width, height);
  }

  public isActive(): boolean {
    return this.activeTransition !== null && this.activeTransition.isActive;
  }

  private createTransition(type: TransitionType): CameraTransition {
    switch (type) {
      case 'fade':
        return new FadeTransition();
      case 'cut':
        return new CutTransition();
      case 'dissolve':
        return new DissolveTransition();
      case 'wipe':
        return new WipeTransition();
      case 'match_cut':
        return new MatchCutTransition();
      case 'jump_cut':
        return new JumpCutTransition();
      case 'whip_pan':
        return new WhipPanTransition();
      case 'iris':
        return new IrisTransition();
      case 'luma':
        return new LumaTransition();
      case 'montage':
        return new MontageTransition();
    }
  }

  public dispose(): void {
    this.activeTransition?.dispose();
    this.activeTransition = null;
  }
}

/**
 * پخش‌کننده کات‌سین (CutscenePlayer): هماهنگی دقیق نماها، ترنزیشن‌ها، زیرنویس‌ها، صدا و افکت‌ها
 */
export class CutscenePlayer {
  public currentCutscene: Cutscene | null = null;
  public currentShotIndex = -1;
  public elapsedTime = 0;
  public state: PlayerState = 'idle';

  private readonly cameraDirector: CameraDirector;
  private readonly effects: CameraEffects;
  private readonly transitions: TransitionManager;
  private readonly ui: CinematicUI;
  private readonly audio: CinematicAudio | null;
  private worldBridge: CinematicWorldBridge | null = null;

  private readonly triggeredAudioIds: Set<string> = new Set();
  private readonly triggeredEffectKeys: Set<string> = new Set();
  private lastDialogueId = '';
  private lastTitleKey = '';
  private wasSkipped = false;

  public constructor(
    cameraDirector: CameraDirector,
    effects: CameraEffects,
    transitions: TransitionManager,
    ui: CinematicUI,
    audio: CinematicAudio | null = null
  ) {
    this.cameraDirector = cameraDirector;
    this.effects = effects;
    this.transitions = transitions;
    this.ui = ui;
    this.audio = audio;
  }

  public setWorldBridge(bridge: CinematicWorldBridge | null): void {
    this.worldBridge = bridge;
  }

  /** شروع پخش یک کات‌سین با لترباکس، موسیقی و تنظیم رنگ‌بندی */
  public async play(cutscene: Cutscene): Promise<void> {
    if (this.currentCutscene && this.state === 'playing') {
      this.stop();
    }

    this.currentCutscene = cutscene;
    this.currentShotIndex = -1;
    this.elapsedTime = 0;
    this.state = 'playing';
    this.wasSkipped = false;
    this.triggeredAudioIds.clear();
    this.triggeredEffectKeys.clear();
    this.lastDialogueId = '';
    this.lastTitleKey = '';

    await cutscene.init();
    this.ui.show(cutscene.isSkippable);
    this.effects.resetToDefault();
    this.effects.applyColorPreset(cutscene.colorPreset);
    this.audio?.startCutscene(cutscene.musicTrack);
    this.worldBridge?.onCutsceneStart?.(cutscene.id);

    if (cutscene.shots.length > 0) {
      this.activateShot(0, cutscene.shots[0], true);
    }

    await cutscene.play();
    this.finishPlayback(cutscene);
  }

  /** پیشبرد زمان کات‌سین، تعویض نماها، نمایش دیالوگ‌ها و اعمال افکت‌ها */
  public update(dt: number): void {
    const cutscene = this.currentCutscene;
    if (!cutscene || this.state !== 'playing') return;

    cutscene.update(dt);
    this.elapsedTime = cutscene.getElapsed();
    this.ui.setProgress(cutscene.getProgress());

    const nextShotIdx = cutscene.getCurrentShotIndex();
    if (nextShotIdx !== this.currentShotIndex && nextShotIdx < cutscene.shots.length) {
      const prevShot = this.currentShotIndex >= 0 ? cutscene.shots[this.currentShotIndex] : null;
      this.activateShot(nextShotIdx, cutscene.shots[nextShotIdx], prevShot === null);
    }

    // اجرای نشانه‌های صوتی سطح کات‌سین و نمای فعلی
    this.processAudioCues(cutscene);
    this.processEffectCues(cutscene);

    // به‌روزرسانی زیرنویس فارسی
    const line = cutscene.getCurrentDialogue();
    if (line) {
      if (line.id !== this.lastDialogueId) {
        this.lastDialogueId = line.id;
        this.ui.showSubtitle(line.text, line.speaker, line.speakerColor);
        this.audio?.playDialogue(line);
        this.worldBridge?.onSubtitle?.(line.speaker, line.text);
      }
    } else if (this.lastDialogueId !== '') {
      this.lastDialogueId = '';
      this.ui.hideSubtitle();
    }

    // به‌روزرسانی کارت عنوان فصل / عنوان بازی / جمله پایانی
    const title = cutscene.getCurrentTitle();
    const titleKey = title ? `${title.text}|${title.subtitle ?? ''}` : '';
    if (title && titleKey !== this.lastTitleKey) {
      this.lastTitleKey = titleKey;
      this.ui.showChapterTitle(title.text, title.subtitle ?? '', title.style ?? 'chapter');
    } else if (!title && this.lastTitleKey !== '') {
      this.lastTitleKey = '';
      this.ui.hideChapterTitle();
    }
  }

  public stop(): void {
    if (!this.currentCutscene) return;
    const cs = this.currentCutscene;
    this.state = 'finished';
    cs.stop();
  }

  public pause(): void {
    if (!this.currentCutscene || this.state !== 'playing') return;
    this.state = 'paused';
    this.currentCutscene.pause();
    this.ui.setPaused(true);
  }

  public resume(): void {
    if (!this.currentCutscene || this.state !== 'paused') return;
    this.state = 'playing';
    this.currentCutscene.resume();
    this.ui.setPaused(false);
  }

  public skip(): void {
    if (!this.currentCutscene || !this.currentCutscene.isSkippable) return;
    this.wasSkipped = true;
    this.state = 'finished';
    this.currentCutscene.skip();
  }

  public getElapsedTime(): number {
    return this.elapsedTime;
  }

  public getCurrentShotIndex(): number {
    return this.currentShotIndex;
  }

  public isPlaying(): boolean {
    return this.state === 'playing' || this.state === 'paused';
  }

  public isPaused(): boolean {
    return this.state === 'paused';
  }

  private activateShot(index: number, shot: CameraShot, isFirst: boolean): void {
    this.currentShotIndex = index;
    const snap = isFirst || shot.transitionIn !== 'dissolve';
    this.cameraDirector.setShot(shot, snap);

    // ترنزیشن ورود نما
    if (shot.transitionIn !== 'cut') {
      this.transitions.start(shot.transitionIn);
    }

    // بازنشانی افکت‌های نما-محور (DOF و SlowMotion) و اعمال افکت‌های نمای جدید
    this.effects.disableEffect('dof');
    if (shot.slowMotionFactor < 0.99) {
      this.effects.slowMotion.start(shot.slowMotionFactor, shot.duration);
    } else {
      this.effects.slowMotion.stop();
    }

    for (const fx of shot.getEffects()) {
      if (fx.enabled) {
        this.effects.enableEffect(fx.name);
        if (fx.preset) this.effects.applyColorPreset(fx.preset);
        if (fx.params) this.effects.setEffectParams(fx.name, fx.params);
      } else {
        this.effects.disableEffect(fx.name);
      }
    }
  }

  private processAudioCues(cutscene: Cutscene): void {
    for (const cue of cutscene.audio) {
      if (this.elapsedTime >= cue.time && !this.triggeredAudioIds.has(cue.id)) {
        this.triggeredAudioIds.add(cue.id);
        this.fireAudioCue(cue.kind, cue.trackOrSfx);
      }
    }
    const shot = cutscene.shots[this.currentShotIndex];
    if (!shot) return;
    const shotElapsed = shot.getElapsed();
    for (const cue of shot.audio) {
      const key = `${shot.id}:${cue.id}`;
      if (shotElapsed >= cue.time && !this.triggeredAudioIds.has(key)) {
        this.triggeredAudioIds.add(key);
        this.fireAudioCue(cue.kind, cue.trackOrSfx);
      }
    }
  }

  private fireAudioCue(kind: 'music' | 'sfx' | 'dialogue', trackOrSfx: string): void {
    if (!this.audio) return;
    if (kind === 'music') {
      this.audio.playMusic(trackOrSfx);
    } else if (kind === 'sfx') {
      this.audio.playSFX(trackOrSfx);
    }
  }

  private processEffectCues(cutscene: Cutscene): void {
    for (let i = 0; i < cutscene.effects.length; i++) {
      const cue = cutscene.effects[i];
      const key = `fx_${i}`;
      if (this.elapsedTime >= cue.time && !this.triggeredEffectKeys.has(key)) {
        this.triggeredEffectKeys.add(key);
        if (cue.effect.enabled) {
          this.effects.enableEffect(cue.effect.name);
          if (cue.effect.preset) this.effects.applyColorPreset(cue.effect.preset);
          if (cue.effect.params) this.effects.setEffectParams(cue.effect.name, cue.effect.params);
        } else {
          this.effects.disableEffect(cue.effect.name);
        }
      }
    }
  }

  private finishPlayback(cutscene: Cutscene): void {
    if (this.currentCutscene !== cutscene) return;
    this.currentCutscene = null;
    this.currentShotIndex = -1;
    this.state = 'idle';
    this.effects.resetToDefault();
    this.ui.hide();
    this.audio?.endCutscene();
    this.worldBridge?.onCutsceneEnd?.(cutscene.id, this.wasSkipped);
  }

  public dispose(): void {
    this.stop();
    this.currentCutscene = null;
    this.triggeredAudioIds.clear();
    this.triggeredEffectKeys.clear();
  }
}
