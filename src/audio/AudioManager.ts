import { CHANNELS, REVERB } from '@/config/audioConfig';
import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import { AudioOptimizer } from '@/optimization/AudioOptimizer';
import { AmbientNight } from './AmbientNight';
import { AudioContextManager } from './AudioContextManager';
import { AudioMixer } from './AudioMixer';
import { CharacterAudio } from './CharacterAudio';
import { CrowdMurmur } from './CrowdMurmur';
import { FlagFlapSound } from './FlagFlapSound';
import { MusicEngine } from './MusicEngine';
import { ProceduralSound } from './ProceduralSound';
import { RainSound } from './RainSound';
import { ReverbGenerator } from './ReverbGenerator';
import { SnowSound } from './SnowSound';
import { SpatialAudio } from './SpatialAudio';
import { ThunderSound } from './ThunderSound';
import type { AudioState, AudioStatusSnapshot, ChannelName, MoodType } from './types';
import { WindSound } from './WindSound';
import { WindStormSound } from './WindStormSound';

const STATE_ORDER: readonly AudioState[] = ['silent', 'ambient', 'full', 'cinematic'];

/**
 * مدیر مرکزی سیستم صوتی بازی علم‌دار (الگوی Singleton)
 */
export class AudioManager {
  private static instance: AudioManager | null = null;
  public readonly optimizer = new AudioOptimizer(32);

  private readonly contextManager: AudioContextManager;
  private mixer: AudioMixer | null = null;
  private reverbGenerator: ReverbGenerator | null = null;
  private spatialAudio: SpatialAudio | null = null;

  private windSound: WindSound | null = null;
  private flagFlapSound: FlagFlapSound | null = null;
  private ambientNight: AmbientNight | null = null;
  private crowdMurmur: CrowdMurmur | null = null;
  private musicEngine: MusicEngine | null = null;
  private characterAudio: CharacterAudio | null = null;
  private rainSound: RainSound | null = null;
  private thunderSound: ThunderSound | null = null;
  private windStormSound: WindStormSound | null = null;
  private snowSound: SnowSound | null = null;
  private flagCarryAudioBoost = 1.0;
  private weatherMuffle = 0;

  private state: AudioState = 'full';
  private muted = false;
  private initialized = false;
  private graphBuilt = false;
  private started = false;
  private dialogueDuckActive = false;
  private cinematicDuckActive = false;
  private readonly emptyAnalyserData = new Uint8Array(64);
  private readonly pendingVolumes: Record<ChannelName, number> = { ...CHANNELS };
  private readonly lastListenerPos = new Vec3(0, 1.7, 0);

  private constructor() { this.contextManager = new AudioContextManager(); }

  /** دریافت نمونه یکتای AudioManager */
  public static getInstance(): AudioManager {
    if (!AudioManager.instance) {
      AudioManager.instance = new AudioManager();
    }
    return AudioManager.instance;
  }

  /**
   * آماده‌سازی سیستم صوتی و ثبت شنونده برای بازگشایی ایمن AudioContext با اولین تعامل کاربر
   */
  public async init(): Promise<void> {
    if (this.initialized) {
      return;
    }
    this.initialized = true;
    this.optimizer.init();

    if (!this.contextManager.isSupported()) {
      // عدم پشتیبانی مرورگر از Web Audio: ادامه بی‌خطا در حالت بی‌صدا
      return;
    }

    this.contextManager.onUnlock((ctx: AudioContext) => {
      this.setupAudioGraph(ctx);
      this.startAllLayers();
    });
  }

  /** درخواست صریح بازگشایی قفل صدا (مثلاً روی کلیک بنر فعال‌سازی صدا) */
  public async unlock(): Promise<boolean> {
    if (!this.contextManager.isSupported()) {
      return false;
    }
    const ctx = await this.contextManager.ensureRunning();
    if (ctx && ctx.state === 'running') {
      this.setupAudioGraph(ctx);
      this.startAllLayers();
      return true;
    }
    return false;
  }

  /** ساخت درخت گره‌های صوتی: مستر، ریورب، میکسر، فضاسازی سه‌بعدی و تمام مولدهای پروسیجرال */
  private setupAudioGraph(ctx: AudioContext): void {
    if (this.graphBuilt) {
      return;
    }

    this.reverbGenerator = new ReverbGenerator(ctx);
    const convolver = this.reverbGenerator.createConvolver(
      REVERB.decay,
      REVERB.decay,
      REVERB.preDelay
    );

    this.mixer = new AudioMixer(ctx, convolver);
    this.spatialAudio = new SpatialAudio(ctx);

    // اعمال سطوح صدای تنظیم‌شده پیش از بازگشایی
    (Object.keys(this.pendingVolumes) as ChannelName[]).forEach((ch) => {
      this.mixer?.setVolume(ch, this.pendingVolumes[ch], 0.02);
    });

    // اتصال پرچم از طریق Panner سه‌بعدی و فیلتر فاصله به کانال flag
    const flagPos = new Vec3(1.5, 4.0, 0);
    const flagPanner = this.spatialAudio.createPanner(flagPos, 'flag');
    const flagDistFilter = this.spatialAudio.getDistanceFilter('flag');
    const flagChannelGain = this.mixer.getChannelGain('flag');

    if (flagDistFilter) {
      flagDistFilter.connect(flagPanner);
      flagPanner.connect(flagChannelGain);
      this.flagFlapSound = new FlagFlapSound(ctx, flagDistFilter);
    } else {
      flagPanner.connect(flagChannelGain);
      this.flagFlapSound = new FlagFlapSound(ctx, flagPanner);
    }

    this.windSound = new WindSound(ctx, this.mixer.getChannelGain('wind'));
    this.ambientNight = new AmbientNight(ctx, this.mixer.getChannelGain('ambient'));
    this.crowdMurmur = new CrowdMurmur(ctx, this.mixer.getChannelGain('crowd'));
    this.musicEngine = new MusicEngine(ctx, this.mixer.getChannelGain('music'));
    this.characterAudio = new CharacterAudio(ctx, this.mixer.getChannelGain('sfx'));
    this.rainSound = new RainSound(ctx, this.mixer.getChannelGain('ambient'));
    this.thunderSound = new ThunderSound(ctx, this.mixer.getChannelGain('sfx'));
    this.windStormSound = new WindStormSound(ctx, this.mixer.getChannelGain('wind'));
    this.snowSound = new SnowSound(ctx, this.mixer.getChannelGain('ambient'));

    // وضعیت شب اول: جمعیت صفر، موسیقی آرام ایرانی و فضای شب آرام
    this.crowdMurmur.setCrowdSize(0);
    this.ambientNight.setMood('calm');
    this.musicEngine.setMood('calm');
    this.musicEngine.setIntensity(1);

    this.graphBuilt = true;
    this.applyAudioState();
    if (this.muted) {
      this.mixer.mute('master');
    }
  }

  private startAllLayers(): void {
    if (this.started || !this.graphBuilt) return;
    this.windSound?.start(); this.flagFlapSound?.start(); this.ambientNight?.start();
    this.crowdMurmur?.start(); this.musicEngine?.start(); this.rainSound?.start();
    this.windStormSound?.start(); this.snowSound?.start();
    const o = this.lastListenerPos;
    this.optimizer.registerBed(5, o); this.optimizer.registerBed(5, o); this.optimizer.registerBed(4, o);
    this.optimizer.registerBed(4, o); this.optimizer.registerBed(3, o); this.optimizer.registerBed(3, o);
    this.started = true;
  }

  /** تعلیق کامل موتور صوتی */
  public suspend(): void {
    void this.contextManager.suspend();
  }

  /** ادامه پخش موتور صوتی */
  public resume(): void {
    void this.contextManager.resume();
  }

  /** تنظیم سطح صدای یک کانال */
  public setChannelVolume(channel: ChannelName, volume: number): void {
    const clamped = MathUtils.clamp(volume, 0, 1);
    this.pendingVolumes[channel] = clamped;
    this.mixer?.setVolume(channel, clamped);
  }

  /** دریافت سطح صدای یک کانال */
  public getChannelVolume(channel: ChannelName): number {
    return this.mixer ? this.mixer.getVolume(channel) : this.pendingVolumes[channel];
  }

  /** تغییر تدریجی صدای موسیقی (برای کلیدهای ۸ و ۹) */
  public adjustMusicVolume(delta: number): number {
    const next = MathUtils.clamp(this.getChannelVolume('music') + delta, 0, 1);
    this.setChannelVolume('music', next);
    return next;
  }

  /** تنظیم صریح وضعیت قطع/وصل کل صدا از منوی تنظیمات */
  public setMuted(muted: boolean): boolean {
    this.muted = muted;
    if (this.mixer) {
      if (this.muted) this.mixer.mute('master');
      else this.mixer.unmute('master');
    }
    return this.muted;
  }

  /** تغییر وضعیت قطع/وصل کل صدا (کلید U) */
  public toggleMute(): boolean {
    return this.setMuted(!this.muted);
  }

  /** تنظیم حالت صوتی (silent / ambient / full / cinematic) */
  public setState(state: AudioState): void {
    this.state = state;
    this.applyAudioState();
  }

  /** چرخش به حالت صوتی بعدی (کلید ۰) */
  public cycleState(): AudioState {
    const idx = STATE_ORDER.indexOf(this.state);
    const next = STATE_ORDER[(idx + 1) % STATE_ORDER.length];
    this.setState(next);
    return next;
  }

  /** تنظیم حال‌وهوای موسیقی و محیط شب */
  public setMood(mood: MoodType): void {
    this.musicEngine?.setMood(mood);
    if (mood === 'calm' || mood === 'tense' || mood === 'epic' || mood === 'mournful') {
      this.ambientNight?.setMood(mood);
    }
  }

  /** تنظیم جهت سه‌بعدی باد برای صدای استریوی باد */
  public setWindDirection(direction: Vec3): void {
    this.windSound?.setDirection(direction);
  }

  /** تنظیم اندازه جمعیت برای شبیه‌ساز CrowdMurmur */
  public setCrowdSize(size: number): void {
    this.crowdMurmur?.setCrowdSize(size);
  }

  /** همگام‌سازی زنده صدای زمزمه، شعار، دست‌زدن و جشن جمعیت بر اساس تعداد و تراکم */
  public updateCrowdAudio(
    count: number,
    density: number,
    isChanting: boolean,
    isCelebrating: boolean,
    movingRatio: number
  ): void {
    this.crowdMurmur?.setCrowdMetrics(count, density, isChanting, isCelebrating, movingRatio);
  }

  /** به‌روزرسانی موقعیت دوربین برای فضاسازی صوتی سه‌بعدی */
  public updateListener(position: Vec3, forward: Vec3, up: Vec3): void {
    this.lastListenerPos.copy(position);
    this.spatialAudio?.updateListenerPosition(position, forward, up);
    this.optimizer.update(position);
  }

  /** تقویت صدای شلاق پارچه هنگام حمل مستقیم پرچم نزدیک کاراکتر */
  public setFlagCarriedBoost(carried: boolean): void { this.flagCarryAudioBoost = carried ? 1.45 : 1.0; }

  /** پخش صدای قدم کاراکتر بر اساس سطح زیر پا و سرعت حرکت */
  public playCharacterFootstep(surface: 'stone' | 'asphalt', speed: number): void {
    if (!this.characterAudio || !this.contextManager.isUnlocked() || this.muted) return;
    if (this.optimizer.registerTransient(2, this.lastListenerPos, 240) !== -1) this.characterAudio.playFootstep(surface, speed);
  }

  /** پخش صدای پرش یا فرود کاراکتر */
  public playCharacterJump(type: 'takeoff' | 'land'): void {
    if (!this.characterAudio || !this.contextManager.isUnlocked() || this.muted) return;
    if (this.optimizer.registerTransient(3, this.lastListenerPos, 350) !== -1) this.characterAudio.playJump(type);
  }

  /** پخش صدای برداشتن یا کاشتن پرچم */
  public playFlagAction(action: 'pickup' | 'drop'): void {
    if (!this.characterAudio || !this.contextManager.isUnlocked() || this.muted) return;
    if (this.optimizer.registerTransient(5, this.lastListenerPos, 520) !== -1) this.characterAudio.playFlagAction(action);
  }

  /** پخش صدای تعامل با NPC */
  public playInteract(): void {
    if (!this.characterAudio || !this.contextManager.isUnlocked() || this.muted) return;
    if (this.optimizer.registerTransient(4, this.lastListenerPos, 400) !== -1) this.characterAudio.playInteract();
  }

  /** به‌روزرسانی صدای تنفس و خستگی کاراکتر */
  public updateCharacterBreathing(dt: number, speed: number, staminaRatio: number): void {
    if (!this.characterAudio || !this.contextManager.isUnlocked() || this.muted) return;
    this.characterAudio.updateBreathing(dt, speed, staminaRatio);
  }

  /** به‌روزرسانی لایه‌های صوتی آب‌وهوا (باران، برف، زوزه طوفان و خفه‌شدن صداها در برف/کولاک) */
  public updateWeatherAudio(dt: number, rainIntensity: number, snowIntensity: number, stormWind: number, muffle: number): void {
    if (!this.started || !this.graphBuilt || !this.contextManager.isUnlocked()) return;
    this.rainSound?.setIntensity(rainIntensity); this.rainSound?.update(dt);
    this.snowSound?.setIntensity(snowIntensity); this.snowSound?.update(dt);
    this.windStormSound?.setIntensity(stormWind); this.windStormSound?.update(dt);
    if (Math.abs(this.weatherMuffle - muffle) > 0.04 && this.mixer && !this.dialogueDuckActive) {
      this.weatherMuffle = muffle;
      const crowdScale = Math.max(0.42, 1.0 - muffle * 0.55);
      this.mixer.setVolume('crowd', this.pendingVolumes.crowd * crowdScale, 0.35);
    }
  }

  /** پخش صدای رعد با تأخیر فیزیکی بر اساس فاصله صاعقه */
  public playThunder(distanceMeters: number): void {
    if (!this.thunderSound || !this.contextManager.isUnlocked() || this.muted) return;
    if (this.optimizer.registerTransient(5, this.lastListenerPos, 2400, 1000) !== -1) this.thunderSound.play(distanceMeters);
  }

  /** جهش صدای زوزه باد در وزش‌های ناگهانی طوفان */
  public triggerWindStormGust(strength: number): void {
    if (!this.windStormSound || !this.contextManager.isUnlocked() || this.muted) return;
    this.windStormSound.triggerGust(strength);
  }

  /** پخش صدای قرچ‌قرچ قدم در برف */
  public playSnowFootstep(speed: number): void {
    if (!this.snowSound || !this.contextManager.isUnlocked() || this.muted) return;
    if (this.optimizer.registerTransient(2, this.lastListenerPos, 260) !== -1) this.snowSound.playSnowFootstep(speed);
  }

  /** نوای کوتاه تغییر شب برای همراهی با کارت عنوان شب جدید */
  public playNightTransitionCue(): void {
    if (!this.characterAudio || !this.contextManager.isUnlocked() || this.muted) return;
    this.characterAudio.playInteract();
  }

  /**
   * به‌روزرسانی لحظه‌ای صدای باد، شلاق پرچم، محیط شب، جمعیت و موسیقی
   */
  public update(dt: number, windStrength: number, flagVelocity: number): void {
    if (!this.started || !this.graphBuilt || !this.contextManager.isUnlocked()) {
      return;
    }

    // به‌روزرسانی باد و پرچم (با تقویت صدا هنگام حمل پرچم)
    this.windSound?.setIntensity(windStrength);
    this.windSound?.update(dt);
    this.flagFlapSound?.update(flagVelocity * this.flagCarryAudioBoost, windStrength, dt);

    // همگام‌سازی شدت موسیقی با شدت باد در حالت عادی
    if (this.musicEngine) {
      const targetMusicIntensity = windStrength >= 7 ? 3 : windStrength >= 4.5 ? 2 : 1;
      this.musicEngine.setIntensity(targetMusicIntensity);
      this.musicEngine.update(dt);
    }

    this.ambientNight?.update(dt);
    this.crowdMurmur?.update(dt);
  }

  /** دریافت گره‌های Web Audio برای استفاده توسط DialogueAudio و VoiceManager */
  public getDialogueAudioNodes(): {
    ctx: AudioContext;
    sfxGain: GainNode;
    ambientGain: GainNode;
    musicGain: GainNode;
  } | null {
    const ctx = this.contextManager.getContext();
    if (!ctx || !this.mixer) return null;
    return {
      ctx,
      sfxGain: this.mixer.getChannelGain('sfx'),
      ambientGain: this.mixer.getChannelGain('ambient'),
      musicGain: this.mixer.getChannelGain('music'),
    };
  }

  /** کاهش نرم صدای محیط، باد، جمعیت و موسیقی هنگام فعال بودن دیالوگ و بازگرداندن پس از پایان */
  public setDialogueDucking(active: boolean, ambientScale = 0.4, musicScale = 0.3): void {
    if (this.dialogueDuckActive === active) return;
    this.dialogueDuckActive = active;
    if (!this.mixer) return;

    const ambMult = active ? ambientScale : 1.0;
    const musMult = active ? musicScale : 1.0;
    this.mixer.setVolume('ambient', this.pendingVolumes.ambient * ambMult, 0.25);
    this.mixer.setVolume('wind', this.pendingVolumes.wind * ambMult, 0.25);
    this.mixer.setVolume('crowd', this.pendingVolumes.crowd * ambMult, 0.25);
    this.mixer.setVolume('music', this.pendingVolumes.music * musMult, 0.25);
  }

  /** کاهش صدای محیط و باد هنگام پخش کات‌سین و بازگرداندن پس از اتمام */
  public setCinematicDucking(active: boolean): void {
    if (this.cinematicDuckActive === active) return;
    this.cinematicDuckActive = active;
    if (!this.mixer) return;
    const ambScale = active ? 0.25 : 1.0;
    const windScale = active ? 0.35 : 1.0;
    this.mixer.setVolume('ambient', this.pendingVolumes.ambient * ambScale, 0.35);
    this.mixer.setVolume('wind', this.pendingVolumes.wind * windScale, 0.35);
    this.mixer.setVolume('crowd', this.pendingVolumes.crowd * (active ? 0.4 : 1.0), 0.35);
  }

  /** دریافت داده فرکانسی کانال برای نمایش در AudioVisualizer */
  public getAnalyserData(channel: ChannelName = 'master'): Uint8Array {
    if (!this.mixer || !this.contextManager.isUnlocked()) {
      return this.emptyAnalyserData;
    }
    return this.mixer.getAnalyserData(channel);
  }

  /** دریافت خلاصه وضعیت صوتی برای نمایش در HUD */
  public getStatus(): AudioStatusSnapshot {
    return {
      unlocked: this.contextManager.isUnlocked(),
      muted: this.muted,
      state: this.state,
      musicVolume: this.getChannelVolume('music'),
      supported: this.contextManager.isSupported(),
    };
  }

  /** خاموشی کامل و آزادسازی تمام منابع صوتی بدون نشت حافظه */
  public shutdown(): void {
    this.optimizer.dispose();
    this.windSound?.dispose();
    this.flagFlapSound?.dispose();
    this.ambientNight?.dispose();
    this.crowdMurmur?.dispose();
    this.musicEngine?.dispose();
    this.rainSound?.dispose();
    this.thunderSound?.dispose();
    this.windStormSound?.dispose();
    this.snowSound?.dispose();
    this.spatialAudio?.dispose();
    this.mixer?.dispose();
    this.reverbGenerator?.dispose();
    ProceduralSound.clearCache();
    void this.contextManager.close();

    this.windSound = null;
    this.flagFlapSound = null;
    this.ambientNight = null;
    this.crowdMurmur = null;
    this.musicEngine = null;
    this.rainSound = null;
    this.thunderSound = null;
    this.windStormSound = null;
    this.snowSound = null;
    this.spatialAudio = null;
    this.mixer = null;
    this.reverbGenerator = null;
    this.graphBuilt = false;
    this.started = false;
    this.initialized = false;
  }

  private applyAudioState(): void {
    if (!this.mixer) {
      return;
    }

    switch (this.state) {
      case 'silent':
        this.mixer.mute('music');
        this.mixer.mute('ambient');
        this.mixer.mute('sfx');
        break;
      case 'ambient':
        this.mixer.mute('music');
        this.mixer.unmute('ambient');
        this.mixer.unmute('sfx');
        break;
      case 'full':
        this.mixer.unmute('music');
        this.mixer.unmute('ambient');
        this.mixer.unmute('sfx');
        break;
      case 'cinematic':
        this.mixer.unmute('music');
        this.mixer.mute('ambient');
        this.mixer.unmute('sfx');
        break;
    }
  }
}
