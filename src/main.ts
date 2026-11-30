import './styles/character.css';
import './styles/cinematic.css';
import './styles/crowd.css';
import './styles/dialogue.css';
import './styles/help.css';
import './styles/mission.css';
import './styles/night.css';
import './styles/performance.css';
import './styles/settings.css';
import type { CharacterInputData, CharacterRenderBatch } from '@/character/types';
import { NIGHT_LIGHTING } from '@/config/constants';
import { saveSettings } from '@/config/settings';
import { getStageEnvironment } from '@/config/stageEnvironment';
import { GameState, type RenderSceneData, type Scene } from '@/config/types';
import { Engine } from '@/core/Engine';
import { closePerformanceModals, handlePerformanceHotkeys, isAnyPerformanceModalOpen } from '@/core/PerformanceBridge';
import { Flag } from '@/entities/Flag';
import { FlagPole } from '@/entities/FlagPole';
import { Ground } from '@/entities/Ground';
import { Vec3 } from '@/math/Vec3';
import { TextureManager } from '@/renderer/TextureManager';
import { CharacterSelectMenu } from '@/ui/CharacterSelectMenu';

/**
 * صحنه اصلی شب اول در شهر ایرانی: میدان مرکزی با پرچم ایران، ۶ شخصیت قابل بازی، NPCهای خیابانی و دوربین سوم‌شخص/اول‌شخص/آزاد
 */
class MainNightScene implements Scene {
  public readonly name = 'main-night-scene';

  private readonly engine: Engine;
  private readonly ground: Ground;
  private readonly flagPole: FlagPole;
  private readonly flag: Flag;
  private readonly skyTextureCanvas: HTMLCanvasElement;
  private readonly lightDirection: Vec3;

  private readonly tempFollowTarget: Vec3 = new Vec3();
  private readonly flagModelMatrix: Float32Array;
  private readonly groundModelMatrix: Float32Array;

  public constructor(engine: Engine) {
    this.engine = engine;
    this.ground = new Ground();
    this.flagPole = new FlagPole();
    this.flag = new Flag(this.flagPole);
    this.skyTextureCanvas = TextureManager.createProceduralSkyCanvas(512);

    const [lx, ly, lz] = NIGHT_LIGHTING.moonDirection;
    this.lightDirection = new Vec3(lx, ly, lz).normalize();

    this.flagModelMatrix = this.flag.getModelMatrix().toArray();
    this.groundModelMatrix = this.ground.getModelMatrix().toArray();
  }

  /** آماده‌سازی بافت رسمی پرچم، شبیه‌سازی باد، تولید ۶ کاراکتر + ۲۰ NPC و کادربندی نمایش منوی انتخاب */
  public async init(): Promise<void> {
    this.engine.ui.loadingScreen.setProgress(80, 'بارگذاری تصویر رسمی پرچم و آماده‌سازی بافت پارچه...');
    await this.flag.loadFlagImageTexture();

    this.engine.ui.loadingScreen.setProgress(86, 'شبیه‌سازی آیرودینامیک باد و نورپردازی خیابان‌ها...');
    const savedEp = this.engine.getNarrativeManager().getCurrentEpisode();
    const initialEnv = getStageEnvironment(savedEp);
    const [wx, wy, wz] = initialEnv.windDirection;
    this.flag.cloth.setWindDirection(new Vec3(wx, wy, wz));
    this.flag.cloth.setWindStrength(initialEnv.windStrength);
    this.flag.cloth.wind.frequency = initialEnv.windFrequency;
    this.flag.cloth.wind.amplitude = initialEnv.windAmplitude;
    this.flag.cloth.iterationCount = this.engine.settings.clothIterations;
    this.flag.cloth.warmup(140);

    const world = this.engine.getWorldManager();
    const charMgr = this.engine.getCharacterManager();
    this.engine.ui.loadingScreen.setProgress(92, 'ساخت مدل‌های پروسیجرال کاراکترها و شهروندان شب...');
    charMgr.bindWorld(world, this.flag);
    await charMgr.init();

    // راه‌اندازی سیستم جمعیت ۱۰,۰۰۰ نفری متصل به کاراکتر فعال و پرچم ایران
    const crowdMgr = this.engine.getCrowdManager();
    this.engine.ui.loadingScreen.setProgress(95, 'راه‌اندازی سیستم جمعیت، روحیه ملی و رندر Impostor...');
    crowdMgr.bindActors(charMgr.getActiveCharacter(), this.flag);
    this.engine.bindMissionFlag(this.flag);
    await crowdMgr.init();

    // اتصال سیستم دیالوگ و روایت اپیزودیک به جمعیت، NPCها، مناطق شهر و دکمه‌های HUD
    const dialogueMgr = this.engine.getDialogueManager();
    const narrativeMgr = this.engine.getNarrativeManager();
    dialogueMgr.setWorldBridge({
      onMoraleChange: (delta: number) => {
        const refPos = charMgr.getActiveCharacter().position;
        if (delta >= 0) crowdMgr.morale.boostMorale(delta, 100, refPos);
        else crowdMgr.morale.reduceMorale(Math.abs(delta), 100, refPos);
      },
      onCrowdEvent: (eventName: string) => crowdMgr.triggerCrowdEvent(eventName),
      onCrowdBehavior: (behavior: string) => crowdMgr.applyDialogueBehavior(behavior),
      getCrowdSize: () => crowdMgr.getCrowdCount(),
      getMorale: () => crowdMgr.getAverageMorale(),
    });
    charMgr.setNpcDialogueCallback((npc) => {
      if (!dialogueMgr.isOverlayOpen()) {
        void npc.startDialogue(dialogueMgr);
      }
    });
    narrativeMgr.setOnEpisodeStart((ep) => {
      dialogueMgr.registerEpisodeTrees(ep);
      world.setActiveEpisodeRegions(ep.unlockedRegions);
      this.engine.ui.updateEpisodeBadge(ep.number, ep.title);
      this.engine.ui.hud.setNightTitle(`اپیزود ${ep.number} · ${ep.title}`);
      this.applyStageEnvironment(ep.number, false);
    });
    this.engine.ui.bindNarrativeButtons(
      () => {
        if (!dialogueMgr.isDialogueActive()) {
          dialogueMgr.relationshipTracker.hide();
          dialogueMgr.journal.hide();
          this.engine.nightManager?.toggleJournal();
        }
      },
      () => {
        if (!dialogueMgr.isDialogueActive()) {
          dialogueMgr.journal.hide();
          this.engine.nightManager?.closeAllModals();
          dialogueMgr.relationshipTracker.toggle();
        }
      },
      () => {
        if (!dialogueMgr.isDialogueActive()) {
          // This button describes the current episode; it must never skip the
          // player past locked missions or wrap a finished story back to one.
          void dialogueMgr.playEpisodeIntro(narrativeMgr.getCurrentEpisode());
        }
      }
    );

    // فعال‌سازی حالت نمایش چرخ‌فلک برای منوی انتخاب کاراکتر روی میدان مرکزی
    charMgr.setShowcaseMode(true);
    const initialChar = charMgr.getActiveCharacter();
    initialChar.setPosition(new Vec3(0, 0, 5.2));
    this.engine.camera.setShowcaseView(initialChar.position);

    const weatherMgr = this.engine.getWeatherManager();
    weatherMgr.setOnWeatherChanged((st) => {
      this.engine.nightManager?.recordWeather(st.type);
      if (st.rainIntensity >= 0.45) narrativeMgr.emitMajorEvent('first_rain');
      this.engine.eventBus.emit('weather:changed', { type: st.type, temperature: st.temperature, windStrength: st.windStrength });
    });

    const curEp = narrativeMgr.episodeManager.getCurrentEpisode();
    if (curEp) { world.setActiveEpisodeRegions(curEp.unlockedRegions); this.engine.ui.updateEpisodeBadge(curEp.number, curEp.title); }
    this.applyStageEnvironment(savedEp, true);
    this.engine.setAudioPhysicsInputs(this.flag.cloth.windStrength, this.flag.cloth.getFlagVelocity());
    this.engine.ui.hud.setNightTitle(`اپیزود ${savedEp} · ${this.engine.settings.nightTitle}`);
    this.engine.ui.updateCityStats(world.getBuildingCount(), world.lodManager.getVisibleCount());
    this.engine.ui.updateCameraMode(this.engine.camera.mode);
    this.engine.ui.loadingScreen.setProgress(98, 'آماده‌سازی منوی انتخاب شخصیت...');
  }

  /**
   * اعمال خودکار تمام فاکتورهای محیطی مرحله (آب‌وهوا، سرعت و جهت باد، جمعیت هدف، حال‌وهوای موسیقی و خط موشک آسمان)
   */
  private applyStageEnvironment(episodeNumber: number, immediate: boolean): void {
    const env = getStageEnvironment(episodeNumber);
    const windDir = new Vec3(env.windDirection[0], env.windDirection[1], env.windDirection[2]).normalize();

    this.engine.settings.nightNumber = env.episodeNumber;
    this.engine.settings.nightTitle = env.title;
    this.engine.settings.windStrength = env.windStrength;
    this.engine.settings.windFrequency = env.windFrequency;
    this.engine.settings.windAmplitude = env.windAmplitude;
    this.engine.settings.enableRocketStreak = env.enableRocketStreak;

    this.flag.cloth.setWindDirection(windDir);
    this.flag.setWindStrength(env.windStrength);
    this.flag.cloth.wind.frequency = env.windFrequency;
    this.flag.cloth.wind.amplitude = env.windAmplitude;

    this.engine.getWeatherManager().setStageEnvironment(env.weather, windDir, env.windStrength, immediate);
    this.engine.audioManager.setWindDirection(windDir);
    this.engine.audioManager.setMood(env.mood);
    this.engine.getCrowdManager().setStageCrowdTarget(env.targetCrowdSize, env.initialMorale);
    this.engine.ui.updateWindDisplay(env.windStrength);
    this.engine.ui.settingsMenu.setStageEnvironment(env);
    this.engine.eventBus.emit('wind:changed', { strength: env.windStrength, direction: windDir });
  }

  /** به‌روزرسانی ورودی حرکت/کاراکتر/دوربین/باد/صدا، فیزیک پرچم و جهان شهری در گام ثابت ۱۲۰ هرتز */
  public update(dt: number): void {
    const charInput = this.handleInput(dt);
    const charMgr = this.engine.getCharacterManager();
    charMgr.update(dt, charInput);

    // تعقیب نرم دوربین روی کاراکتر فعال در حالت گیم‌پلی سوم‌شخص یا اول‌شخص
    const camera = this.engine.camera;
    const player = charMgr.getActiveCharacter();
    if (this.engine.getState() === GameState.PLAYING && camera.mode !== 'free') {
      camera.followCharacter(player.position, player.heightMeters);
    }

    // اعمال تأثیرات آب‌وهوا بر پرچم، کاراکتر و جمعیت پیش از گام فیزیک
    const weatherMgr = this.engine.getWeatherManager();
    weatherMgr.effects.applyToFlag(this.flag, dt);
    weatherMgr.setFlagWetness(this.flag.wetness);
    weatherMgr.effects.applyToCharacter(player, dt);
    weatherMgr.effects.applyToCrowd(this.engine.getCrowdManager(), dt);

    this.flag.update(dt);
    this.flagPole.update(dt);
    this.ground.update(dt);

    const world = this.engine.getWorldManager();
    const activePos = camera.mode === 'free' ? camera.position : player.position;
    world.update(dt, activePos, this.flag.cloth.windDirection, this.flag.cloth.windStrength);
    this.engine.getCrowdManager().update(dt);

    this.engine.setAudioPhysicsInputs(this.flag.cloth.windStrength, this.flag.cloth.getFlagVelocity());
  }

  /** پردازش کنترل‌های WASD، Shift، Ctrl، Space، Q، E، C، T، Tab، ماوس، باد و سیستم صوتی */
  private handleInput(dt: number): CharacterInputData {
    const input = this.engine.getInput();
    const camera = this.engine.camera;
    const world = this.engine.getWorldManager();
    const charMgr = this.engine.getCharacterManager();
    const dialogueMgr = this.engine.getDialogueManager();
    const cinematicMgr = this.engine.getCinematicManager();
    const isPlaying = this.engine.getState() === GameState.PLAYING;

    const lockedInput = (): CharacterInputData => ({
      forward: 0, right: 0, run: false, sprint: false, jumpPressed: false,
      interactPressed: false, flagTogglePressed: false, cameraYaw: camera.getHeadingRadians(),
      windDirection: this.flag.cloth.windDirection, windStrength: this.flag.cloth.windStrength,
      canMove: false, collisionCheck: (pos: Vec3, radius: number) => world.checkCollision(pos, radius),
    });

    // حالت فعال بودن کات‌سین سینمایی: Space رد کردن، Esc توقف موقت/ادامه، تعلیق کامل گیم‌پلی
    if (cinematicMgr.isCutscenePlaying()) {
      if (input.isKeyPressed('space')) cinematicMgr.skipCutscene();
      if (input.isKeyPressed('escape')) cinematicMgr.togglePauseCutscene();
      input.update();
      return lockedInput();
    }

    // حالت فعال بودن دیالوگ: Space ادامه، ۱ تا ۴ انتخاب سریع، Esc رد کردن با تأیید
    if (isPlaying && dialogueMgr.isDialogueActive()) {
      if (input.isKeyPressed('space')) dialogueMgr.continueDialogue();
      for (let choiceIdx = 1; choiceIdx <= 4; choiceIdx++) {
        if (input.isKeyPressed(String(choiceIdx))) dialogueMgr.selectChoice(choiceIdx - 1);
      }
      if (input.isKeyPressed('escape')) dialogueMgr.requestSkipConfirm();
      input.update();
      return lockedInput();
    }

    // کلیدهای پنجره‌های فاز ۱۰ (N، Tab+N، J، M)، مأموریت‌ها (L/K)، تنظیمات (O) و تالار سینمایی (F10)
    const missionMgr = this.engine.getMissionManager();
    const nightMgr = this.engine.nightManager;
    if (isPlaying) {
      handlePerformanceHotkeys(input, this.engine);
      if (input.isKeyPressed('h')) this.engine.ui.helpGuideMenu.toggle();
      if (input.isKeyPressed('o')) this.engine.ui.settingsMenu.toggle(this.engine.settings);
      if (input.isKeyDown('tab') && input.isKeyPressed('n')) nightMgr?.showNightSummaryPreview();
      else if (input.isKeyPressed('n')) nightMgr?.toggleCalendar();
      else if (input.isKeyPressed('tab')) missionMgr.ui?.toggleObjectiveTracker();
      if (input.isKeyPressed('m')) nightMgr?.toggleCityMap();
      if (input.isKeyPressed('l')) missionMgr.ui?.toggleMissionList();
      if (input.isKeyPressed('k')) missionMgr.ui?.toggleMissionMap();
      if (input.isKeyPressed('f10')) cinematicMgr.editor.toggle();
      if (input.isKeyPressed('j')) {
        dialogueMgr.relationshipTracker.hide(); dialogueMgr.journal.hide(); nightMgr?.toggleJournal();
      }
      if (input.isKeyPressed('r')) {
        nightMgr?.closeAllModals(); dialogueMgr.journal.hide(); dialogueMgr.relationshipTracker.toggle();
      }
      if (input.isKeyPressed('escape')) {
        this.engine.ui.helpGuideMenu.hide(); this.engine.ui.settingsMenu.hide(); dialogueMgr.journal.hide();
        dialogueMgr.relationshipTracker.hide(); missionMgr.ui?.closeAllModals(); nightMgr?.closeAllModals();
        cinematicMgr.editor.hide(); closePerformanceModals(this.engine.performanceSuite);
      }
    }

    const overlayBlocksMove =
      this.engine.ui.helpGuideMenu.isVisible() || this.engine.ui.settingsMenu.isVisible() ||
      dialogueMgr.isOverlayOpen() || Boolean(missionMgr.ui?.isAnyModalOpen()) ||
      Boolean(nightMgr?.isAnyModalOpen()) || cinematicMgr.editor.isVisible() ||
      isAnyPerformanceModalOpen(this.engine.performanceSuite);
    const moveFwd = overlayBlocksMove ? 0 : (input.isKeyDown('w') ? 1 : 0) - (input.isKeyDown('s') ? 1 : 0);
    const moveRight = overlayBlocksMove ? 0 : (input.isKeyDown('d') ? 1 : 0) - (input.isKeyDown('a') ? 1 : 0);
    const run = !overlayBlocksMove && input.isKeyDown('shift');
    const sprint = !overlayBlocksMove && input.isKeyDown('ctrl');
    const jumpPressed = isPlaying && !overlayBlocksMove && input.isKeyPressed('space');
    const interactPressed = isPlaying && !overlayBlocksMove && input.isKeyPressed('e');
    const flagTogglePressed = isPlaying && !overlayBlocksMove && input.isKeyPressed('q');

    if (isPlaying && !overlayBlocksMove) {
      // تغییر بین حالت سوم‌شخص و پرواز آزاد با کلید G، اول/سوم‌شخص با C و تعویض شخصیت با T
      if (input.isKeyPressed('g')) this.engine.ui.updateCameraMode(camera.toggleMode());
      if (input.isKeyPressed('c')) this.engine.ui.updateCameraMode(camera.toggleFirstThirdPerson());
      if (input.isKeyPressed('t')) this.engine.getCrowdManager().setPlayerCharacter(charMgr.cycleActiveCharacter());

      // تعامل‌های گیم‌پلی جمعیت: F6 نقشه حرارتی، F7 آغاز/توقف شعار جمعی
      const crowdMgr = this.engine.getCrowdManager();
      if (input.isKeyPressed('f6')) {
        this.engine.settings.showCrowdHeatmap = crowdMgr.toggleHeatmap();
        saveSettings(this.engine.settings);
      }
      if (input.isKeyPressed('f7') && crowdMgr.toggleChant()) missionMgr.onChantStarted();

      // چرخش دوربین با درگ ماوس (با اعمال حساسیت و معکوس محور عمودی از تنظیمات)
      // Note: mouse delta is frame-based, not physics-step based — processed once per fixed step
      // but clamped to avoid double-counting when multiple fixed steps occur per render frame
      const { dx, dy } = input.getMouseDelta();
      const clampedDx = Math.max(-80, Math.min(80, dx));
      const clampedDy = Math.max(-80, Math.min(80, dy));
      if ((input.isMouseButtonDown(0) || input.isMouseButtonDown(2)) && (clampedDx !== 0 || clampedDy !== 0)) {
        const player = charMgr.getActiveCharacter();
        const sens = this.engine.settings.mouseSensitivity;
        const ySign = this.engine.settings.invertY ? -1 : 1;
        this.tempFollowTarget.set(player.position.x, player.position.y + player.heightMeters * 0.82, player.position.z);
        camera.orbitAround(this.tempFollowTarget, clampedDx * 0.007 * sens, clampedDy * 0.006 * sens * ySign);
      }

      // زوم دوربین با اسکرول
      const scroll = input.getScrollDelta();
      if (scroll !== 0) {
        camera.zoom(scroll * 0.008);
      }

      // حرکت آزاد دوربین در حالت Free-Fly
      if (camera.mode === 'free') {
        const moveUp = (input.isKeyDown('space') ? 1 : 0) - (input.isKeyDown('q') ? 1 : 0);
        const flySpeed = run ? 26.0 : 12.0;
        if (moveFwd !== 0 || moveRight !== 0 || moveUp !== 0) {
          camera.moveFree(moveFwd, moveRight, moveUp, flySpeed, dt);
        }
      }

      // قطع/وصل سریع صدا با کلید U (همگام با منوی تنظیمات)
      if (input.isKeyPressed('u')) {
        this.engine.settings.muted = this.engine.audioManager.toggleMute();
        saveSettings(this.engine.settings);
        this.engine.ui.updateAudioStatus(this.engine.audioManager.getStatus());
      }
    }

    input.update();

    return {
      forward: moveFwd,
      right: moveRight,
      run,
      sprint,
      jumpPressed,
      interactPressed,
      flagTogglePressed,
      cameraYaw: camera.getHeadingRadians(),
      windDirection: this.flag.cloth.windDirection,
      windStrength: this.flag.cloth.windStrength,
      canMove: isPlaying && !overlayBlocksMove && camera.mode !== 'free',
      collisionCheck: (pos: Vec3, radius: number) => world.checkCollision(pos, radius),
    };
  }

  /** ارسال داده‌های شهر، کاراکترها، پرچم و نورپردازی به رندرر و به‌روزرسانی قطب‌نما، مینی‌مپ و CharacterHUD */
  public render(): void {
    const renderer = this.engine.getRenderer();
    const world = this.engine.getWorldManager();
    const charMgr = this.engine.getCharacterManager();
    const worldBatch = world.getRenderBatch();
    this.flag.render(renderer);

    // در نمای اول‌شخص بدنه خود بازیکن مخفی می‌شود تا داخل دوربین نیفتد، اما NPCها رندر می‌شوند
    const rawCharBatch = charMgr.getRenderBatch();
    const characterBatch: CharacterRenderBatch =
      this.engine.camera.mode === 'first_person'
        ? { activeCharacters: [], npcBatches: rawCharBatch.npcBatches }
        : rawCharBatch;

    const crowdMgr = this.engine.getCrowdManager();
    const crowdBatch = crowdMgr.getRenderBatch();

    const renderData: RenderSceneData = {
      time: this.engine.time.elapsedTime,
      windDirection: this.flag.cloth.windDirection,
      windStrength: this.flag.cloth.windStrength,
      lightDirection: this.lightDirection,
      flagPositions: this.flag.cloth.getPositionData(),
      flagNormals: this.flag.cloth.getNormalData(),
      flagUvs: this.flag.cloth.getUVData(),
      flagWeights: this.flag.cloth.getWeightData(),
      flagIndices: this.flag.cloth.getIndices(),
      flagModelMatrix: this.flagModelMatrix,
      poleMesh: this.flagPole.mesh,
      poleModelMatrix: this.flag.getPoleModelMatrix(),
      groundMesh: this.ground.mesh,
      groundModelMatrix: this.groundModelMatrix,
      flagTextureCanvas: this.flag.textureCanvas,
      groundTextureCanvas: this.ground.textureCanvas,
      skyTextureCanvas: this.skyTextureCanvas,
      enableRocketStreak: this.engine.settings.enableRocketStreak,
      worldBatch,
      characterBatch,
      crowdBatch,
      weatherBatch: this.engine.getWeatherManager().getRenderBatch(),
      cinematicPost: this.engine.cinematicManager?.getPostState() ?? null,
    };

    renderer.render(renderData, this.engine.camera);

    // به‌روزرسانی قطب‌نما، مینی‌مپ زنده با نقشه حرارتی تراکم، شمارنده جمعیت، روحیه ملی و CharacterHUD
    const player = charMgr.getActiveCharacter();
    const navPos = this.engine.camera.mode === 'free' ? this.engine.camera.position : player.position;
    const crowdHud = crowdMgr.getHudSnapshot();
    this.engine.ui.updateNavigation(
      navPos,
      this.engine.camera.getHeadingRadians(),
      world.getCityData(),
      this.engine.time.elapsedTime,
      crowdHud.densityMap,
      this.engine.getMissionManager().getActiveMarkers()
    );
    if (worldBatch) {
      this.engine.ui.updateCityStats(worldBatch.buildingCount, worldBatch.visibleBuildings);
    }
    this.engine.ui.updateWindDisplay(this.flag.cloth.windStrength);
    this.engine.ui.updateCharacterHUD(charMgr.getHudSnapshot());
    this.engine.ui.updateCrowdHUD(crowdHud);
  }

  public destroy(): void {
    this.flag.destroy();
    this.flagPole.destroy();
    this.ground.destroy();
  }
}

/**
 * نقطه ورود اصلی برنامه «علم‌دار: ۲۰۰ شب حماسه»
 */
async function bootstrap(): Promise<void> {
  const engine = new Engine();

  try {
    const canvasElement = document.getElementById('game-canvas');
    if (!(canvasElement instanceof HTMLCanvasElement)) {
      throw new Error('عنصر بوم گرافیکی (#game-canvas) در صفحه پیدا نشد.');
    }

    await engine.init(canvasElement);

    const mainScene = new MainNightScene(engine);
    engine.sceneManager.addScene(mainScene.name, mainScene);
    await engine.sceneManager.switchScene(mainScene.name);

    // شروع رندر زنده در پس‌زمینه و پخش کات‌سین افتتاحیه بازی (با کلیک یا Space رد می‌شود)
    engine.startLoopInMenu();
    const onCutsceneClick = (ev: MouseEvent): void => {
      void engine.audioManager.unlock();
      const target = ev.target instanceof HTMLElement ? ev.target : null;
      if (target?.closest('.cinematic-editor-modal')) return;
      const cm = engine.cinematicManager;
      if (cm?.isCutscenePlaying() && cm.cutscenePlayer.getElapsedTime() > 0.35) {
        cm.skipCutscene();
      }
    };
    window.addEventListener('click', onCutsceneClick);

    await engine.getCinematicManager().playCutscene('intro_game');

    const charMgr = engine.getCharacterManager();
    engine.camera.setShowcaseView(charMgr.getActiveCharacter().position);
    const selectMenu = new CharacterSelectMenu(charMgr.getPlayableCharacters(), (previewChar) => {
      charMgr.setActiveCharacter(previewChar.name);
      engine.camera.setShowcaseView(previewChar.position);
    });

    const chosenCharacter = await selectMenu.show();
    charMgr.setActiveCharacter(chosenCharacter.name);
    charMgr.setShowcaseMode(false);
    engine.getCrowdManager().setPlayerCharacter(chosenCharacter);
    engine.camera.enterCharacterFollow(chosenCharacter.position);
    if (engine.settings.defaultCameraMode === 'first_person' && engine.camera.mode !== 'first_person') {
      engine.camera.toggleFirstThirdPerson();
    }
    engine.ui.updateCameraMode(engine.camera.mode);
    selectMenu.dispose();

    const nm = engine.getNarrativeManager();
    const starter = engine.getMissionManager().getMissionById('ep1_main_1');
    const firstVisit = nm.getCurrentEpisode() === 1 && !nm.storyState.isEpisodeCompleted(1)
      && !nm.storyState.getFlag('ep1_intro_seen') && Boolean(starter?.state.isAvailable());
    // Start the opening sequence before starting its mission: both used to
    // launch the same cutscene concurrently, with dialogue over the picture.
    engine.enterPlaying(!firstVisit);
    if (firstVisit) {
      await engine.getDialogueManager().playEpisodeIntro(1);
      nm.storyState.setFlag('ep1_intro_seen', true);
      nm.save();
      engine.getMissionManager().ensureInitialMissionStarted();
    }
  } catch (err: unknown) {
    const message =
      err instanceof Error
        ? err.message
        : 'خطای غیرمنتظره‌ای در هنگام راه‌اندازی موتور بازی رخ داد.';
    engine.ui.showError(
      'عدم امکان اجرای موتور گرافیکی علم‌دار',
      message,
      'اطمینان حاصل کنید که مرورگر شما به‌روز است و شتاب سخت‌افزاری (Hardware Acceleration) در تنظیمات مرورگر فعال شده باشد.'
    );
  }
}

void bootstrap();
