import { AudioManager } from '@/audio/AudioManager';
import { CharacterManager } from '@/character/CharacterManager';
import { createDefaultSettings, type GameSettings } from '@/config/settings';
import { GameState } from '@/config/types';
import { CrowdManager } from '@/crowd/CrowdManager';
import { DialogueManager } from '@/dialogue/DialogueManager';
import { InputManager } from '@/input/InputManager';
import { Vec3 } from '@/math/Vec3';
import { MissionManager } from '@/mission/MissionManager';
import type { Flag } from '@/entities/Flag';
import { NarrativeManager } from '@/narrative/NarrativeManager';
import { ProgressionManager } from '@/progression/ProgressionManager';
import { Camera } from '@/renderer/Camera';
import { Renderer } from '@/renderer/Renderer';
import { WebGL2Fallback } from '@/renderer/WebGL2Fallback';
import { WebGPURenderer } from '@/renderer/WebGPURenderer';
import { UIManager } from '@/ui/UIManager';
import { WeatherManager } from '@/weather/WeatherManager';
import { WorldManager } from '@/world/WorldManager';
import { EventBus } from './EventBus';
import { GameLoop } from './GameLoop';
import { SceneManager } from './SceneManager';
import { Time } from './Time';

/**
 * هسته مرکزی موتور بازی علم‌دار: یکپارچه‌سازی رندرر، جهان شهری، کاراکترها، فیزیک، سیستم صوتی پروسیجرال، ورودی و UI
 */
export class Engine {
  public readonly eventBus: EventBus;
  public readonly sceneManager: SceneManager;
  public readonly time: Time;
  public readonly settings: GameSettings;
  public readonly ui: UIManager;
  public readonly camera: Camera;
  public readonly audioManager: AudioManager;
  public worldManager: WorldManager | null = null;
  public characterManager: CharacterManager | null = null;
  public crowdManager: CrowdManager | null = null;
  public narrativeManager: NarrativeManager | null = null;
  public dialogueManager: DialogueManager | null = null;
  public weatherManager: WeatherManager | null = null;
  public progressionManager: ProgressionManager | null = null;
  public missionManager: MissionManager | null = null;

  private canvas: HTMLCanvasElement | null = null;
  private renderer: Renderer | null = null;
  private input: InputManager | null = null;
  private gameLoop: GameLoop | null = null;
  private state: GameState = GameState.LOADING;

  private currentWindStrength = 3.0;
  private currentFlagVelocity = 0.0;
  private activeFlag: Flag | null = null;
  private lastPlayerPos: Vec3 | null = null;
  private readonly tempForward: Vec3 = new Vec3();

  private readonly boundResize: () => void;
  private readonly boundBeforeUnload: () => void;
  private readonly boundVisibilityChange: () => void;

  public constructor() {
    this.eventBus = new EventBus();
    this.sceneManager = new SceneManager();
    this.time = new Time();
    this.settings = createDefaultSettings();
    this.ui = new UIManager();
    this.camera = new Camera(window.innerWidth / Math.max(window.innerHeight, 1));
    this.audioManager = AudioManager.getInstance();

    this.boundResize = this.handleResize.bind(this);
    this.boundBeforeUnload = this.shutdown.bind(this);
    this.boundVisibilityChange = this.handleVisibilityChange.bind(this);
  }

  public getState(): GameState {
    return this.state;
  }

  public setState(nextState: GameState): void {
    if (this.state === nextState) return;
    const previous = this.state;
    this.state = nextState;
    this.eventBus.emit('engine:stateChanged', { previous, current: nextState });
  }

  public getRenderer(): Renderer {
    if (!this.renderer) {
      throw new Error('رندرر هنوز مقداردهی اولیه نشده است.');
    }
    return this.renderer;
  }

  public getInput(): InputManager {
    if (!this.input) {
      throw new Error('سیستم ورودی هنوز مقداردهی اولیه نشده است.');
    }
    return this.input;
  }

  public getWorldManager(): WorldManager {
    if (!this.worldManager) {
      throw new Error('مدیر جهان شهری هنوز مقداردهی اولیه نشده است.');
    }
    return this.worldManager;
  }

  public getCharacterManager(): CharacterManager {
    if (!this.characterManager) {
      throw new Error('مدیر کاراکترها هنوز مقداردهی اولیه نشده است.');
    }
    return this.characterManager;
  }

  public getCrowdManager(): CrowdManager {
    if (!this.crowdManager) {
      throw new Error('مدیر سیستم جمعیت هنوز مقداردهی اولیه نشده است.');
    }
    return this.crowdManager;
  }

  public getNarrativeManager(): NarrativeManager {
    if (!this.narrativeManager) {
      throw new Error('مدیر روایت هنوز مقداردهی اولیه نشده است.');
    }
    return this.narrativeManager;
  }

  public getDialogueManager(): DialogueManager {
    if (!this.dialogueManager) {
      throw new Error('مدیر سیستم دیالوگ هنوز مقداردهی اولیه نشده است.');
    }
    return this.dialogueManager;
  }

  public getWeatherManager(): WeatherManager {
    if (!this.weatherManager) {
      throw new Error('مدیر سیستم آب‌وهوا هنوز مقداردهی اولیه نشده است.');
    }
    return this.weatherManager;
  }

  public getMissionManager(): MissionManager {
    if (!this.missionManager) {
      throw new Error('مدیر سیستم مأموریت‌ها هنوز مقداردهی اولیه نشده است.');
    }
    return this.missionManager;
  }

  public getProgressionManager(): ProgressionManager {
    if (!this.progressionManager) {
      throw new Error('مدیر سیستم پیشرفت هنوز مقداردهی اولیه نشده است.');
    }
    return this.progressionManager;
  }

  /** اتصال موجودیت پرچم صحنه به سیستم مأموریت و آمار */
  public bindMissionFlag(flag: Flag): void {
    this.activeFlag = flag;
  }

  /** دریافت داده‌های لحظه‌ای باد و سرعت پرچم از صحنه برای به‌روزرسانی سیستم صوتی */
  public setAudioPhysicsInputs(windStrength: number, flagVelocity: number): void {
    this.currentWindStrength = windStrength;
    this.currentFlagVelocity = flagVelocity;
  }

  /**
   * مقداردهی اولیه کامل زیرسیستم‌های موتور: بوم، رندرر WebGPU/WebGL2، سیستم صوتی، جهان شهری، کاراکترها و ورودی
   */
  public async init(canvas: HTMLCanvasElement): Promise<void> {
    this.canvas = canvas;
    this.setState(GameState.LOADING);
    this.ui.loadingScreen.setProgress(12, 'بررسی قابلیت‌های گرافیکی مرورگر...');

    this.syncCanvasSize();
    this.input = new InputManager(canvas);

    let activeRenderer: Renderer | null = null;

    if (Renderer.isWebGPUSupported()) {
      this.ui.loadingScreen.setProgress(26, 'راه‌اندازی موتور گرافیکی WebGPU...');
      const gpuRenderer = new WebGPURenderer();
      if (await gpuRenderer.init(canvas)) {
        activeRenderer = gpuRenderer;
      }
    }

    if (!activeRenderer) {
      this.ui.loadingScreen.setProgress(36, 'راه‌اندازی موتور گرافیکی پشتیبان WebGL2...');
      const glRenderer = new WebGL2Fallback();
      if (await glRenderer.init(canvas)) {
        activeRenderer = glRenderer;
      }
    }

    if (!activeRenderer) {
      const errorMessage =
        'مرورگر یا کارت گرافیک شما از WebGPU و WebGL2 پشتیبانی نمی‌کند. لطفاً از نسخه به‌روز Chrome، Edge یا Firefox با شتاب سخت‌افزاری فعال استفاده کنید.';
      this.eventBus.emit('renderer:error', { message: errorMessage });
      throw new Error(errorMessage);
    }

    this.renderer = activeRenderer;
    this.ui.setBackend(activeRenderer.getBackendName());
    this.eventBus.emit('renderer:ready', { backend: activeRenderer.getBackendName() });

    // مقداردهی اولیه سیستم صوتی پروسیجرال
    this.ui.loadingScreen.setProgress(46, 'راه‌اندازی سیستم صوتی پروسیجرال...');
    await this.audioManager.init();

    // تولید محیط شهری سه‌بعدی شبانه (خیابان‌ها، ساختمان‌های ایرانی، چراغ‌ها و مبلمان شهری)
    this.ui.loadingScreen.setProgress(58, 'تولید شهر پروسیجرال، خیابان‌ها و نورپردازی شب...');
    this.worldManager = new WorldManager(activeRenderer, this.camera, 12345);
    await this.worldManager.init();

    // ساخت مدیر کاراکترها و اتصال رویدادهای صوتی قدم، پرش، پرچم و تعامل
    this.ui.loadingScreen.setProgress(68, 'آماده‌سازی سیستم اسکلتی و شش شخصیت قابل بازی...');
    this.characterManager = new CharacterManager(this.camera);
    this.characterManager.setAudioEventCallback((eventName: string, pos: Vec3, speed: number) => {
      if (eventName === 'footstep_left' || eventName === 'footstep_right') {
        const snowDepth = this.weatherManager?.snowSystem.accumulation.getHeight(pos) ?? 0;
        if (snowDepth > 0.015) {
          this.audioManager.playSnowFootstep(speed);
        } else {
          const surface = Math.hypot(pos.x, pos.z) < 18 ? 'stone' : 'asphalt';
          this.audioManager.playCharacterFootstep(surface, speed);
        }
      } else if (eventName === 'jump_takeoff') {
        this.audioManager.playCharacterJump('takeoff');
      } else if (eventName === 'jump_land') {
        this.audioManager.playCharacterJump('land');
      } else if (eventName === 'flag_pickup') {
        this.audioManager.playFlagAction('pickup');
        this.missionManager?.onFlagPickedUp();
      } else if (eventName === 'flag_drop') {
        this.audioManager.playFlagAction('drop');
      } else if (eventName === 'interact') {
        this.audioManager.playInteract();
      }
    });

    // ساخت مدیر سیستم جمعیت ۱۰,۰۰۰ نفری متصل به جهان شهری و دوربین
    this.crowdManager = new CrowdManager(this.worldManager, this.camera);

    // ساخت و مقداردهی اولیه سیستم روایت اپیزودیک و دیالوگ شاخه‌ای
    this.ui.loadingScreen.setProgress(71, 'بارگذاری سیستم دیالوگ، حافظه شخصیت‌ها و روایت اپیزودیک...');
    this.narrativeManager = new NarrativeManager();
    await this.narrativeManager.init();
    this.dialogueManager = new DialogueManager(this.narrativeManager, this.audioManager);
    await this.dialogueManager.init();

    // راه‌اندازی سیستم آب‌وهوای پویا (باران، برف، طوفان، مه، باد، چاله‌ها و سطوح خیس)
    this.ui.loadingScreen.setProgress(73, 'راه‌اندازی سیستم آب‌وهوای پویا و چرخه جوی شبانه...');
    this.weatherManager = new WeatherManager(this.camera, this.audioManager);
    await this.weatherManager.init();

    // راه‌اندازی سیستم مأموریت‌ها (۲۰۰+ مأموریت)، پیشرفت، دستاوردها و نقشه مأموریت
    this.ui.loadingScreen.setProgress(74, 'بارگذاری سیستم مأموریت‌ها، دستاوردها و پیشرفت...');
    this.progressionManager = new ProgressionManager();
    this.missionManager = new MissionManager(this.progressionManager, this.narrativeManager.getStoryState());
    this.missionManager.setDependencies({
      storyState: this.narrativeManager.getStoryState(),
      audioManager: this.audioManager,
      worldManager: this.worldManager,
      bridge: {
        onRewardMorale: (delta) => {
          const refPos = this.characterManager?.playerCharacter?.position ?? new Vec3(0, 0, 0);
          if (delta >= 0) this.crowdManager?.morale.boostMorale(delta, 100, refPos);
          else this.crowdManager?.morale.reduceMorale(Math.abs(delta), 100, refPos);
        },
        onMissionCompletedNarrative: (id, ep) => this.narrativeManager?.onMissionCompleted(id, ep),
      },
    });
    await this.missionManager.init(document.getElementById('ui-overlay') ?? document.body);
    this.dialogueManager.setOnDialogueCompleted((treeId, speakers) => {
      this.missionManager?.onDialogueCompleted(treeId, speakers);
    });
    this.dialogueManager.setOnChoiceMade(() => this.missionManager?.onChoiceMade());
    this.ui.bindMissionButtons(
      () => this.missionManager?.ui?.toggleMissionList(),
      () => this.missionManager?.ui?.toggleMissionMap()
    );

    // ایجاد حلقه اصلی با همگام‌سازی فیزیک، کاراکترها، محیط شهری، آکوستیک باد، رندر و UI
    this.gameLoop = new GameLoop(
      (fixedDt: number) => {
        if (
          this.state === GameState.PLAYING ||
          this.state === GameState.CUTSCENE ||
          this.state === GameState.MENU
        ) {
          this.weatherManager?.update(fixedDt);
          this.sceneManager.update(fixedDt);
        }
      },
      (_alpha: number, time: Time) => {
        const frameDt = Math.max(time.deltaTime, 1 / 240);
        this.camera.update(frameDt);

        // تعدیل شدت صدای باد در کوچه‌ها و همگام‌سازی صدای تنفس و حمل پرچم کاراکتر
        const enclosure = this.worldManager?.getUrbanEnclosureFactor() ?? 0;
        const shelteredWind = Math.max(0.4, this.currentWindStrength * (1 - enclosure * 0.45));

        const activeChar = this.characterManager?.playerCharacter;
        if (activeChar && this.state === GameState.PLAYING) {
          const horizSpeed = Math.hypot(activeChar.velocity.x, activeChar.velocity.z);
          const staminaRatio = activeChar.stamina / Math.max(1, activeChar.stats.maxStamina);
          this.audioManager.setFlagCarriedBoost(activeChar.isCarryingFlag);
          this.audioManager.updateCharacterBreathing(frameDt, horizSpeed, staminaRatio);
        } else {
          this.audioManager.setFlagCarriedBoost(false);
        }

        if (this.crowdManager) {
          const cm = this.crowdManager.getAudioMetrics();
          this.audioManager.updateCrowdAudio(cm.count, cm.density, cm.isChanting, cm.isCelebrating, cm.movingRatio);
        }

        this.tempForward.copy(this.camera.target).sub(this.camera.position).normalize();
        this.audioManager.updateListener(this.camera.position, this.tempForward, this.camera.up);
        this.audioManager.update(frameDt, shelteredWind, this.currentFlagVelocity);

        this.worldManager?.render();
        this.characterManager?.render();
        this.weatherManager?.render();
        this.dialogueManager?.update(frameDt);
        this.dialogueManager?.render();
        this.updateMissionFrame(frameDt);
        this.sceneManager.render();

        this.ui.updateFps(time.fps, time.elapsedTime);
        this.ui.updateAudioStatus(this.audioManager.getStatus());
        if (this.weatherManager) {
          this.ui.updateWeatherHUD(this.weatherManager.getHudSnapshot());
        }
        this.ui.drawAudioVisualizer(this.audioManager.getAnalyserData('master'));
      },
      this.time
    );

    window.addEventListener('resize', this.boundResize);
    window.addEventListener('beforeunload', this.boundBeforeUnload);
    document.addEventListener('visibilitychange', this.boundVisibilityChange);
    this.handleResize();

    this.ui.loadingScreen.setProgress(74, 'آماده‌سازی پرچم میدان مرکزی و فیزیک پارچه...');
  }

  /** شروع حلقه رندر زنده در حالت منوی انتخاب کاراکتر (نمایش چرخ‌فلک سه‌بعدی) */
  public startLoopInMenu(): void {
    if (!this.gameLoop) {
      throw new Error('ابتدا باید متد init موتور فراخوانی شود.');
    }
    this.setState(GameState.MENU);
    this.ui.loadingScreen.hide();
    this.gameLoop.start();
  }

  /** ورود از منوی انتخاب کاراکتر به حالت گیم‌پلی فعال با فعال‌سازی HUD و صدا */
  public enterPlaying(): void {
    if (!this.gameLoop) {
      throw new Error('ابتدا باید متد init موتور فراخوانی شود.');
    }
    this.setState(GameState.PLAYING);
    this.ui.showHUD();
    this.ui.loadingScreen.hide();
    this.missionManager?.ui?.setGameplayVisible(true);
    this.missionManager?.ensureInitialMissionStarted();

    // باز کردن قفل AudioContext روی ژست کلیک/Enter دکمه انتخاب کاراکتر
    void this.audioManager.unlock().then(() => {
      const status = this.audioManager.getStatus();
      this.ui.updateAudioStatus(status);
      if (status.supported && !status.unlocked) {
        this.ui.showAudioUnlockPrompt(() => {
          void this.audioManager.unlock().then(() => {
            this.ui.updateAudioStatus(this.audioManager.getStatus());
          });
        });
      }
    });
  }

  public start(): void {
    this.enterPlaying();
    this.gameLoop?.start();
  }

  private syncCanvasSize(): { width: number; height: number } {
    if (!this.canvas) return { width: 1, height: 1 };
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssWidth = Math.max(this.canvas.clientWidth || window.innerWidth, 1);
    const cssHeight = Math.max(this.canvas.clientHeight || window.innerHeight, 1);
    const pixelWidth = Math.floor(cssWidth * dpr);
    const pixelHeight = Math.floor(cssHeight * dpr);

    if (this.canvas.width !== pixelWidth || this.canvas.height !== pixelHeight) {
      this.canvas.width = pixelWidth;
      this.canvas.height = pixelHeight;
    }
    return { width: pixelWidth, height: pixelHeight };
  }

  private handleResize(): void {
    const { width, height } = this.syncCanvasSize();
    this.camera.setAspect(width, height);
    this.renderer?.resize(width, height);
  }

  private handleVisibilityChange(): void {
    if (document.hidden) {
      this.audioManager.suspend();
    } else if (this.audioManager.getStatus().unlocked) {
      this.audioManager.resume();
    }
  }

  private updateMissionFrame(dt: number): void {
    if (!this.missionManager || this.state !== GameState.PLAYING) return;
    const player = this.characterManager?.playerCharacter;
    const pos = player ? player.position : this.camera.position;
    let moved = 0;
    if (this.lastPlayerPos) {
      moved = Math.hypot(pos.x - this.lastPlayerPos.x, pos.z - this.lastPlayerPos.z);
    }
    this.lastPlayerPos = pos.clone();
    const crowdHud = this.crowdManager?.getHudSnapshot();
    const weather = this.weatherManager?.getCurrentWeather();
    this.missionManager.update(dt, {
      dt,
      playerPosition: pos,
      playerMovingDistance: moved,
      isCarryingFlag: Boolean(this.activeFlag?.isBeingCarried() || player?.isCarryingFlag),
      flagPosition: this.activeFlag ? this.activeFlag.getBasePosition() : pos,
      flagCarriedTime: this.activeFlag?.getCarriedDuration() ?? 0,
      crowdCount: crowdHud?.totalCount ?? 0,
      crowdNearPlayer: this.crowdManager ? this.crowdManager.getCrowdNearPosition(pos, 26) : 0,
      morale: crowdHud?.morale ?? 50,
      isChanting: crowdHud?.isChanting ?? false,
      chanterCount: crowdHud?.chanterCount ?? 0,
      weatherType: weather?.type ?? 'CLEAR',
      rainIntensity: weather?.rainIntensity ?? 0,
      isStorming: this.weatherManager?.isStorming() ?? false,
      timeOfDay: this.narrativeManager?.getStoryState().timeOfDay ?? 22.5,
      currentEpisode: this.narrativeManager?.getCurrentEpisode() ?? 1,
    });
  }

  public shutdown(): void {
    this.gameLoop?.stop();
    this.sceneManager.destroyAll();
    this.missionManager?.dispose();
    this.weatherManager?.dispose();
    this.dialogueManager?.dispose();
    this.narrativeManager?.dispose();
    this.crowdManager?.dispose();
    this.characterManager?.dispose();
    this.worldManager?.dispose();
    this.audioManager.shutdown();
    this.input?.dispose();
    this.renderer?.dispose();
    this.ui.dispose();
    this.eventBus.clear();

    window.removeEventListener('resize', this.boundResize);
    window.removeEventListener('beforeunload', this.boundBeforeUnload);
    document.removeEventListener('visibilitychange', this.boundVisibilityChange);

    this.missionManager = null;
    this.progressionManager = null;
    this.weatherManager = null;
    this.dialogueManager = null;
    this.narrativeManager = null;
    this.crowdManager = null;
    this.characterManager = null;
    this.worldManager = null;
    this.gameLoop = null;
    this.input = null;
    this.renderer = null;
    this.canvas = null;
  }
}
