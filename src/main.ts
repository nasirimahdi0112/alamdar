import './styles/character.css';
import './styles/crowd.css';
import './styles/dialogue.css';
import './styles/mission.css';
import type { CharacterInputData, CharacterRenderBatch } from '@/character/types';
import { NIGHT_LIGHTING, WIND_PRESETS } from '@/config/constants';
import { GameState, type RenderSceneData, type Scene } from '@/config/types';
import { Engine } from '@/core/Engine';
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
    this.flag.cloth.setWindDirection(new Vec3(1, 0, 0.3));
    this.flag.cloth.setWindStrength(this.engine.settings.windStrength);
    this.flag.cloth.wind.frequency = this.engine.settings.windFrequency;
    this.flag.cloth.wind.amplitude = this.engine.settings.windAmplitude;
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
      world.setActiveEpisodeRegions(ep.unlockedRegions);
      this.engine.ui.updateEpisodeBadge(ep.number, ep.title);
      this.engine.ui.hud.setNightTitle(`اپیزود ${ep.number} · ${ep.title}`);
    });
    this.engine.ui.bindNarrativeButtons(
      () => {
        if (!dialogueMgr.isDialogueActive()) {
          dialogueMgr.relationshipTracker.hide();
          dialogueMgr.journal.toggle();
        }
      },
      () => {
        if (!dialogueMgr.isDialogueActive()) {
          dialogueMgr.journal.hide();
          dialogueMgr.relationshipTracker.toggle();
        }
      },
      () => {
        if (!dialogueMgr.isDialogueActive()) {
          const nextEp = (narrativeMgr.getCurrentEpisode() % 10) + 1;
          void dialogueMgr.playEpisodeIntro(nextEp);
        }
      }
    );

    // فعال‌سازی حالت نمایش چرخ‌فلک برای منوی انتخاب کاراکتر روی میدان مرکزی
    charMgr.setShowcaseMode(true);
    const initialChar = charMgr.getActiveCharacter();
    initialChar.setPosition(new Vec3(0, 0, 5.2));
    this.engine.camera.setShowcaseView(initialChar.position);

    // شروع با آب‌وهوای صاف و اتصال رویداد تغییر آب‌وهوا به EventBus
    const weatherMgr = this.engine.getWeatherManager();
    weatherMgr.setWeather('CLEAR', true);
    weatherMgr.setOnWeatherChanged((st) => {
      this.engine.eventBus.emit('weather:changed', {
        type: st.type,
        temperature: st.temperature,
        windStrength: st.windStrength,
      });
    });

    this.engine.audioManager.setWindDirection(this.flag.cloth.windDirection);
    this.engine.setAudioPhysicsInputs(this.flag.cloth.windStrength, this.flag.cloth.getFlagVelocity());

    this.engine.ui.hud.setNightTitle(`${this.engine.settings.nightTitle} · میدان مرکزی`);
    this.engine.ui.updateWindDisplay(this.flag.cloth.windStrength);
    this.engine.ui.updateCityStats(world.getBuildingCount(), world.lodManager.getVisibleCount());
    this.engine.ui.updateCameraMode(this.engine.camera.mode);
    this.engine.ui.loadingScreen.setProgress(98, 'آماده‌سازی منوی انتخاب شخصیت...');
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
    const isPlaying = this.engine.getState() === GameState.PLAYING;

    // حالت فعال بودن دیالوگ: Space ادامه، ۱ تا ۴ انتخاب سریع، Esc رد کردن با تأیید
    if (isPlaying && dialogueMgr.isDialogueActive()) {
      if (input.isKeyPressed('space')) {
        dialogueMgr.continueDialogue();
      }
      for (let choiceIdx = 1; choiceIdx <= 4; choiceIdx++) {
        if (input.isKeyPressed(String(choiceIdx))) {
          dialogueMgr.selectChoice(choiceIdx - 1);
        }
      }
      if (input.isKeyPressed('escape')) {
        dialogueMgr.requestSkipConfirm();
      }
      input.update();
      return {
        forward: 0,
        right: 0,
        run: false,
        sprint: false,
        jumpPressed: false,
        interactPressed: false,
        flagTogglePressed: false,
        cameraYaw: camera.getHeadingRadians(),
        windDirection: this.flag.cloth.windDirection,
        windStrength: this.flag.cloth.windStrength,
        canMove: false,
        collisionCheck: (pos: Vec3, radius: number) => world.checkCollision(pos, radius),
      };
    }

    // کلیدهای پنجره‌های روایت و مأموریت: M مأموریت‌ها، L ژورنال مأموریت، K نقشه، Tab ردیاب، J/R خاطرات/روابط، Esc بستن
    const missionMgr = this.engine.getMissionManager();
    if (isPlaying) {
      if (input.isKeyPressed('m')) missionMgr.ui?.toggleMissionList();
      if (input.isKeyPressed('l')) missionMgr.ui?.toggleMissionLog();
      if (input.isKeyPressed('k')) missionMgr.ui?.toggleMissionMap();
      if (input.isKeyPressed('tab')) missionMgr.ui?.toggleObjectiveTracker();
      if (input.isKeyPressed('j')) { dialogueMgr.relationshipTracker.hide(); dialogueMgr.journal.toggle(); }
      if (input.isKeyPressed('r')) { dialogueMgr.journal.hide(); dialogueMgr.relationshipTracker.toggle(); }
      if (input.isKeyPressed('escape')) {
        dialogueMgr.journal.hide();
        dialogueMgr.relationshipTracker.hide();
        missionMgr.ui?.closeAllModals();
      }
    }

    const overlayBlocksMove = dialogueMgr.isOverlayOpen() || Boolean(missionMgr.ui?.isAnyModalOpen());
    const moveFwd = overlayBlocksMove ? 0 : (input.isKeyDown('w') ? 1 : 0) - (input.isKeyDown('s') ? 1 : 0);
    const moveRight = overlayBlocksMove ? 0 : (input.isKeyDown('d') ? 1 : 0) - (input.isKeyDown('a') ? 1 : 0);
    const run = !overlayBlocksMove && input.isKeyDown('shift');
    const sprint = !overlayBlocksMove && input.isKeyDown('ctrl');
    const jumpPressed = isPlaying && !overlayBlocksMove && input.isKeyPressed('space');
    const interactPressed = isPlaying && !overlayBlocksMove && input.isKeyPressed('e');
    const flagTogglePressed = isPlaying && !overlayBlocksMove && input.isKeyPressed('q');

    if (isPlaying && !overlayBlocksMove) {
      // تغییر بین حالت سوم‌شخص و پرواز آزاد با کلید G، اول/سوم‌شخص با C
      if (input.isKeyPressed('g')) this.engine.ui.updateCameraMode(camera.toggleMode());
      if (input.isKeyPressed('c')) this.engine.ui.updateCameraMode(camera.toggleFirstThirdPerson());
      if (input.isKeyPressed('t')) this.engine.getCrowdManager().setPlayerCharacter(charMgr.cycleActiveCharacter());

      // کنترل‌های سیستم جمعیت: F1 نقشه حرارتی، F2 شعار جمعی، F3 تغییر تعداد جمعیت، F4 رویداد تستی
      const crowdMgr = this.engine.getCrowdManager();
      if (input.isKeyPressed('f1')) crowdMgr.toggleHeatmap();
      if (input.isKeyPressed('f2') && crowdMgr.toggleChant()) missionMgr.onChantStarted();
      if (input.isKeyPressed('f3')) crowdMgr.cycleCrowdSize();
      if (input.isKeyPressed('f4')) crowdMgr.triggerNextTestEvent();

      // کنترل‌های آب‌وهوای پویا: F5 چرخه، F6 باران شدید، F7 طوفان، F8 برف سنگین، F9 مه غلیظ
      const weatherMgr = this.engine.getWeatherManager();
      if (input.isKeyPressed('f5')) weatherMgr.cycleWeather();
      if (input.isKeyPressed('f6')) weatherMgr.setWeather('RAIN_HEAVY');
      if (input.isKeyPressed('f7')) weatherMgr.setWeather('STORM');
      if (input.isKeyPressed('f8')) weatherMgr.setWeather('SNOW_HEAVY');
      if (input.isKeyPressed('f9')) weatherMgr.setWeather('FOG');

      // چرخش دوربین با درگ ماوس
      const { dx, dy } = input.getMouseDelta();
      if ((input.isMouseButtonDown(0) || input.isMouseButtonDown(2)) && (dx !== 0 || dy !== 0)) {
        const player = charMgr.getActiveCharacter();
        this.tempFollowTarget.set(player.position.x, player.position.y + player.heightMeters * 0.82, player.position.z);
        camera.orbitAround(this.tempFollowTarget, dx * 0.007, dy * 0.006);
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

      // کنترل شدت باد با کلیدهای ۱ تا ۵ (انگلیسی و فارسی)
      for (let preset = 1; preset <= 5; preset++) {
        if (input.isKeyPressed(String(preset))) {
          const nextStrength = WIND_PRESETS[preset];
          if (nextStrength !== undefined) {
            this.flag.setWindStrength(nextStrength);
            weatherMgr.setManualWind(this.flag.cloth.windDirection, nextStrength);
            this.engine.settings.windStrength = nextStrength;
            this.engine.ui.updateWindDisplay(nextStrength);
            this.engine.eventBus.emit('wind:changed', {
              strength: nextStrength,
              direction: this.flag.cloth.windDirection.clone(),
            });
          }
        }
      }

      // تغییر تصادفی جهت باد با کلید V
      if (input.isKeyPressed('v')) {
        const nextDir = this.flag.randomizeWindDirection();
        weatherMgr.setManualWind(nextDir, this.flag.cloth.windStrength);
        this.engine.audioManager.setWindDirection(nextDir);
        this.engine.eventBus.emit('wind:changed', {
          strength: this.flag.cloth.windStrength,
          direction: nextDir,
        });
      }

      // کنترل‌های صوتی: U قطع/وصل، ۸ افزایش موسیقی، ۹ کاهش موسیقی، ۰ تغییر حالت صوتی
      if (input.isKeyPressed('u')) {
        this.engine.audioManager.toggleMute();
        this.engine.ui.updateAudioStatus(this.engine.audioManager.getStatus());
      }
      if (input.isKeyPressed('8')) {
        this.engine.audioManager.adjustMusicVolume(0.1);
        this.engine.ui.updateAudioStatus(this.engine.audioManager.getStatus());
      }
      if (input.isKeyPressed('9')) {
        this.engine.audioManager.adjustMusicVolume(-0.1);
        this.engine.ui.updateAudioStatus(this.engine.audioManager.getStatus());
      }
      if (input.isKeyPressed('0')) {
        this.engine.audioManager.cycleState();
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

    // شروع رندر زنده در پس‌زمینه و نمایش منوی چرخ‌فلک انتخاب شخصیت
    engine.startLoopInMenu();
    const charMgr = engine.getCharacterManager();
    const selectMenu = new CharacterSelectMenu(charMgr.getPlayableCharacters(), (previewChar) => {
      charMgr.setActiveCharacter(previewChar.name);
      engine.camera.setShowcaseView(previewChar.position);
    });

    const chosenCharacter = await selectMenu.show();
    charMgr.setActiveCharacter(chosenCharacter.name);
    charMgr.setShowcaseMode(false);
    engine.getCrowdManager().setPlayerCharacter(chosenCharacter);
    engine.camera.enterCharacterFollow(chosenCharacter.position);
    engine.ui.updateCameraMode(engine.camera.mode);
    selectMenu.dispose();

    engine.enterPlaying();
    // نمایش کارت عنوان اپیزود ۱ («شب اول»)، کات‌سین افتتاحیه و آغاز اولین دیالوگ
    void engine.getDialogueManager().playEpisodeIntro(1);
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
