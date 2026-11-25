import type { AudioManager } from '@/audio/AudioManager';
import { CinematicAudio } from '@/audio/CinematicAudio';
import type { Vec3 } from '@/math/Vec3';
import type { Camera } from '@/renderer/Camera';
import { CameraDirector } from './CameraDirector';
import { CameraEffects } from './CameraEffects';
import { CameraRig } from './CameraRig';
import { CinematicUI } from './CinematicUI';
import type { Cutscene } from './Cutscene';
import { CutsceneEditor } from './CutsceneEditor';
import { CutscenePlayer, TransitionManager } from './CutscenePlayer';
import { Letterbox } from './Letterbox';
import { createCharacterCutscenes } from './content/CharacterCutscenes';
import { createEndingCutscenes } from './content/EndingCutscenes';
import { createEpisode01Cutscenes } from './content/Episode01Cutscenes';
import { createEpisode02Cutscenes } from './content/Episode02Cutscenes';
import { createEpisode03Cutscenes } from './content/Episode03Cutscenes';
import { createEpisode04Cutscenes } from './content/Episode04Cutscenes';
import { createEpisode05Cutscenes } from './content/Episode05Cutscenes';
import { createEpisode06Cutscenes } from './content/Episode06Cutscenes';
import { createEpisode07Cutscenes } from './content/Episode07Cutscenes';
import { createEpisode08Cutscenes } from './content/Episode08Cutscenes';
import { createEpisode09Cutscenes } from './content/Episode09Cutscenes';
import { createEpisode10Cutscenes } from './content/Episode10Cutscenes';
import { createEventCutscenes } from './content/EventCutscenes';
import { createIntroOutroCutscenes } from './content/IntroOutro';
import type { CinematicPostState, CinematicWorldBridge, CutsceneCategory } from './types';

/**
 * مدیر جامع سیستم کات‌سین و دوربین سینمایی (CinematicManager):
 * مدیریت کل کات‌سین‌ها (اپیزودهای ۱ تا ۱۰، شخصیت‌ها، رویدادها، پایان‌بندی‌ها)، صف پخش،
 * لایه پس‌پردازش سینمایی، لترباکس، صداهای پروسیجرال و تعلیق/ادامه گیم‌پلی
 */
export class CinematicManager {
  public readonly cameraDirector: CameraDirector;
  public readonly cutscenePlayer: CutscenePlayer;
  public readonly effectsManager: CameraEffects;
  public readonly transitionManager: TransitionManager;
  public readonly letterbox: Letterbox;
  public readonly ui: CinematicUI;
  public readonly editor: CutsceneEditor;
  public readonly audio: CinematicAudio | null;

  public isPlaying = false;
  public currentCutscene: Cutscene | null = null;
  public readonly queue: Cutscene[] = [];

  private readonly cutscenes: Map<string, Cutscene> = new Map();
  private readonly completedIds: Set<string> = new Set();
  private overlayCanvas: HTMLCanvasElement | null = null;
  private overlayCtx: CanvasRenderingContext2D | null = null;
  private gameCanvas: HTMLCanvasElement | null = null;
  private worldBridge: CinematicWorldBridge | null = null;
  private initialized = false;
  private processingQueue = false;

  public constructor(audioManager?: AudioManager) {
    const rig = new CameraRig(window.innerWidth / Math.max(1, window.innerHeight));
    this.cameraDirector = new CameraDirector(rig);
    this.effectsManager = new CameraEffects();
    this.transitionManager = new TransitionManager();
    this.letterbox = new Letterbox();
    this.ui = new CinematicUI(this.letterbox);
    this.audio = audioManager ? new CinematicAudio(audioManager) : null;
    this.cutscenePlayer = new CutscenePlayer(
      this.cameraDirector,
      this.effectsManager,
      this.transitionManager,
      this.ui,
      this.audio
    );
    this.editor = new CutsceneEditor(this);
  }

  public setWorldBridge(bridge: CinematicWorldBridge): void {
    this.worldBridge = bridge;
    this.cutscenePlayer.setWorldBridge({
      ...bridge,
      onCutsceneStart: (id) => {
        this.isPlaying = true;
        bridge.onCutsceneStart?.(id);
      },
      onCutsceneEnd: (id, skipped) => {
        this.isPlaying = false;
        this.currentCutscene = null;
        this.completedIds.add(id);
        this.restoreCanvasFilter();
        bridge.onCutsceneEnd?.(id, skipped);
        void this.processNextInQueue();
      },
    });
  }

  /** مقداردهی اولیه دوربین، افکت‌ها، لایه پس‌پردازش، رابط کاربری و ثبت تمام کات‌سین‌های بازی */
  public async init(uiParent: HTMLElement = document.body): Promise<void> {
    if (this.initialized) return;

    await this.effectsManager.init();
    await this.ui.init(uiParent);
    this.ui.setOnSkipRequested(() => this.skipCutscene());
    this.editor.init(uiParent);
    this.createOverlayCanvas();
    this.registerAllCutscenes();

    this.initialized = true;
  }

  /** ثبت یک کات‌سین در رجیستری مرکزی */
  public registerCutscene(cutscene: Cutscene): void {
    this.cutscenes.set(cutscene.id, cutscene);
  }

  /** ثبت تمام ۴۶ کات‌سین بازی در رجیستری */
  private registerAllCutscenes(): void {
    const all: Cutscene[] = [
      ...createIntroOutroCutscenes(),
      ...createEpisode01Cutscenes(),
      ...createEpisode02Cutscenes(),
      ...createEpisode03Cutscenes(),
      ...createEpisode04Cutscenes(),
      ...createEpisode05Cutscenes(),
      ...createEpisode06Cutscenes(),
      ...createEpisode07Cutscenes(),
      ...createEpisode08Cutscenes(),
      ...createEpisode09Cutscenes(),
      ...createEpisode10Cutscenes(),
      ...createCharacterCutscenes(),
      ...createEventCutscenes(),
      ...createEndingCutscenes(),
    ];
    for (const cs of all) {
      this.cutscenes.set(cs.id, cs);
    }
  }

  /** همگام‌سازی ابعاد بوم پس‌پردازش سینمایی و دوربین هنگام تغییر اندازه صفحه */
  public resize(width: number, height: number): void {
    this.cameraDirector.camera.setAspect(width, height);
    if (this.overlayCanvas) {
      this.overlayCanvas.width = Math.max(1, Math.floor(width));
      this.overlayCanvas.height = Math.max(1, Math.floor(height));
    }
  }

  /** به‌روزرسانی کات‌سین فعال، دوربین، افکت‌ها، ترنزیشن‌ها و رابط سینمایی */
  public update(dt: number, rendererCamera?: Camera): void {
    const safeDt = Math.max(dt, 1 / 240);

    if (this.cutscenePlayer.isPlaying() && !this.cutscenePlayer.isPaused()) {
      this.cutscenePlayer.update(safeDt);
      this.cameraDirector.update(safeDt);
      if (rendererCamera) {
        this.cameraDirector.applyToRendererCamera(rendererCamera);
      }
      this.effectsManager.update(safeDt, this.cameraDirector.camera);
      this.transitionManager.update(safeDt);
      this.applyCanvasColorFilter();
    } else if (!this.cutscenePlayer.isPlaying()) {
      this.effectsManager.slowMotion.update(safeDt);
      this.transitionManager.update(safeDt);
    }

    this.ui.update(safeDt);
  }

  /** رندر افکت‌های پس‌پردازش سینمایی، ترنزیشن‌ها و لترباکس (سازگار با WebGPU و WebGL2) */
  public render(renderPass?: GPURenderPassEncoder): void {
    if (renderPass) {
      this.effectsManager.render(renderPass);
      this.transitionManager.render(renderPass);
      this.letterbox.render(renderPass);
    }

    const canvas = this.overlayCanvas;
    const ctx = this.overlayCtx;
    if (!canvas || !ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const active = this.isCutscenePlaying() || this.transitionManager.isActive() || this.letterbox.isActive();
    canvas.classList.toggle('hidden', !active);
    if (!active) return;

    if (this.isCutscenePlaying()) {
      this.effectsManager.renderOverlay(ctx, w, h);
    }
    this.transitionManager.renderOverlay(ctx, w, h);
    this.letterbox.renderOverlay(ctx, w, h);
  }

  /** پخش کات‌سین با شناسه مشخص (در صورت پخش همزمان، به صف افزوده می‌شود) */
  public async playCutscene(cutsceneId: string): Promise<void> {
    const cutscene = this.cutscenes.get(cutsceneId);
    if (!cutscene) return;

    if (this.isCutscenePlaying()) {
      this.queueCutscene(cutsceneId);
      return;
    }

    this.currentCutscene = cutscene;
    this.isPlaying = true;
    await this.cutscenePlayer.play(cutscene);
  }

  /** توقف فوری کات‌سین فعال و بازگشت به گیم‌پلی */
  public stopCutscene(): void {
    this.queue.length = 0;
    this.cutscenePlayer.stop();
    this.isPlaying = false;
    this.currentCutscene = null;
    this.restoreCanvasFilter();
  }

  /** رد کردن کات‌سین فعال با کلیک یا کلید Space */
  public skipCutscene(): void {
    if (!this.isCutscenePlaying()) return;
    this.cutscenePlayer.skip();
  }

  public pauseCutscene(): void {
    this.cutscenePlayer.pause();
  }

  public resumeCutscene(): void {
    this.cutscenePlayer.resume();
  }

  public togglePauseCutscene(): void {
    if (this.cutscenePlayer.isPaused()) this.resumeCutscene();
    else this.pauseCutscene();
  }

  public isCutscenePlaying(): boolean {
    return this.isPlaying || this.cutscenePlayer.isPlaying();
  }

  public isCutscenePaused(): boolean {
    return this.cutscenePlayer.isPaused();
  }

  /** افزودن کات‌سین به صف پخش */
  public queueCutscene(cutsceneId: string): void {
    const cutscene = this.cutscenes.get(cutsceneId);
    if (!cutscene) return;
    if (!this.queue.some((c) => c.id === cutsceneId)) {
      this.queue.push(cutscene);
    }
    if (!this.isCutscenePlaying()) {
      void this.processNextInQueue();
    }
  }

  /** بررسی و اجرای خودکار کات‌سین مرتبط با مأموریت، رویداد یا نزدیکی مکان */
  public triggerByMission(missionId: string): void {
    for (const cs of this.cutscenes.values()) {
      for (const tr of cs.triggers) {
        if (tr.type === 'mission' && tr.condition.missionId === missionId && tr.canFire()) {
          tr.markTriggered();
          this.queueCutscene(cs.id);
          return;
        }
      }
    }
  }

  public triggerByEvent(eventName: string): void {
    for (const cs of this.cutscenes.values()) {
      for (const tr of cs.triggers) {
        if (tr.type === 'event' && tr.condition.eventName === eventName && tr.canFire()) {
          tr.markTriggered();
          this.queueCutscene(cs.id);
          return;
        }
      }
    }
  }

  public checkProximityTriggers(playerPos: Vec3): void {
    if (this.isCutscenePlaying()) return;
    for (const cs of this.cutscenes.values()) {
      for (const tr of cs.triggers) {
        if (tr.type === 'proximity' && tr.condition.position && tr.canFire()) {
          const r = tr.condition.radius ?? 8;
          if (playerPos.distance(tr.condition.position) <= r) {
            tr.markTriggered();
            void this.playCutscene(cs.id);
            return;
          }
        }
      }
    }
  }

  public getTimeScale(): number {
    return this.effectsManager.slowMotion.getTimeScale();
  }

  public getPostState(): CinematicPostState {
    return this.effectsManager.getPostState(this.isCutscenePlaying(), this.letterbox.height);
  }

  public getCamera(): CameraRig {
    return this.cameraDirector.getCamera();
  }

  public getCutsceneById(id: string): Cutscene | null {
    return this.cutscenes.get(id) ?? null;
  }

  public getCutscenesByCategory(category: CutsceneCategory): Cutscene[] {
    return Array.from(this.cutscenes.values()).filter((c) => c.category === category);
  }

  public getCutsceneCount(): number {
    return this.cutscenes.size;
  }

  public hasCompleted(cutsceneId: string): boolean {
    return this.completedIds.has(cutsceneId);
  }

  private async processNextInQueue(): Promise<void> {
    if (this.processingQueue || this.isCutscenePlaying() || this.queue.length === 0) return;
    this.processingQueue = true;
    const next = this.queue.shift();
    this.processingQueue = false;
    if (next) {
      await this.playCutscene(next.id);
    }
  }

  private createOverlayCanvas(): void {
    if (this.overlayCanvas) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'cinematic-post-canvas hidden';
    canvas.width = Math.max(1, window.innerWidth);
    canvas.height = Math.max(1, window.innerHeight);
    document.body.appendChild(canvas);
    this.overlayCanvas = canvas;
    this.overlayCtx = canvas.getContext('2d');
    const gameEl = document.getElementById('game-canvas');
    if (gameEl instanceof HTMLCanvasElement) {
      this.gameCanvas = gameEl;
    }
  }

  private applyCanvasColorFilter(): void {
    if (!this.gameCanvas) return;
    const filter = this.effectsManager.colorGrading.getCssFilterString();
    if (this.gameCanvas.style.filter !== filter) {
      this.gameCanvas.style.filter = filter;
    }
  }

  private restoreCanvasFilter(): void {
    if (this.gameCanvas && this.gameCanvas.style.filter !== '') {
      this.gameCanvas.style.filter = '';
    }
  }

  public dispose(): void {
    this.stopCutscene();
    this.restoreCanvasFilter();
    this.cutscenePlayer.dispose();
    this.cameraDirector.dispose();
    this.effectsManager.dispose();
    this.transitionManager.dispose();
    this.ui.dispose();
    this.editor.dispose();
    this.audio?.dispose();
    for (const cs of this.cutscenes.values()) {
      cs.dispose();
    }
    this.cutscenes.clear();
    this.overlayCanvas?.remove();
    this.overlayCanvas = null;
    this.overlayCtx = null;
    this.worldBridge = null;
    this.initialized = false;
  }
}
