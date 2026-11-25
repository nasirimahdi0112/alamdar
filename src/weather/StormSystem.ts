import type { AudioManager } from '@/audio/AudioManager';
import WEATHER_CONFIG from '@/config/weatherConfig';
import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import { Lightning } from './Lightning';
import type { RainSystem } from './RainSystem';
import { Thunder } from './Thunder';
import { WindGust, type WindSystem } from './WindSystem';

/**
 * سیستم طوفان: مدیریت رعد و برق چندفاز، صدای رعد با تأخیر فیزیکی، وزش‌های شدید باد و باران مورب
 */
export class StormSystem {
  public readonly lightning: Lightning;
  public readonly thunder: Thunder;
  public readonly windGusts: WindGust[] = [];
  public intensity = 0;
  public active = false;

  private readonly rainSystem: RainSystem;
  private readonly audioManager: AudioManager | null;
  private windSystem: WindSystem | null = null;
  private lightningTimer = 3.0;
  private multiFlashRemaining = 0;
  private multiFlashTimer = 0;
  private gustTimer = 4.0;
  private elapsed = 0;
  private focusPos: Vec3 = new Vec3();

  public constructor(rainSystem: RainSystem, audioManager: AudioManager | null = null) {
    this.rainSystem = rainSystem;
    this.audioManager = audioManager;
    this.lightning = new Lightning();
    this.thunder = new Thunder(null, null, (distance: number) => {
      this.audioManager?.playThunder(distance);
    });
  }

  public bindWindSystem(windSystem: WindSystem): void {
    this.windSystem = windSystem;
  }

  public init(): void {
    this.intensity = 0;
    this.active = false;
    this.lightningTimer = 2.0;
    this.gustTimer = 3.5;
    this.multiFlashRemaining = 0;
    this.windGusts.length = 0;
  }

  public setIntensity(intensity: number): void {
    const prevActive = this.active;
    this.intensity = MathUtils.clamp(intensity, 0, 1);
    this.active = this.intensity > 0.15;

    // هنگام شروع طوفان، اولین رعد و برق سریع‌تر رخ می‌دهد تا حس طوفان فوری منتقل شود
    if (this.active && !prevActive) {
      this.lightningTimer = 0.8;
      this.gustTimer = 1.2;
    }

    const targetAngle = this.active ? WEATHER_CONFIG.STORM.RAIN_ANGLE * this.intensity : 0;
    this.rainSystem.setAngle(targetAngle);
  }

  public update(dt: number, cameraPos?: Vec3): void {
    this.elapsed += dt;
    if (cameraPos) {
      this.focusPos.copy(cameraPos);
    }

    this.lightning.update(dt);

    // پاکسازی وزش‌های منقضی
    for (let i = this.windGusts.length - 1; i >= 0; i--) {
      if (!this.windGusts[i].active) {
        this.windGusts.splice(i, 1);
      } else {
        this.windGusts[i].evaluate(this.elapsed);
      }
    }

    if (!this.active) {
      return;
    }

    // رعد و برق چندگانه (۲ تا ۳ فلش متوالی)
    if (this.multiFlashRemaining > 0) {
      this.multiFlashTimer -= dt;
      if (this.multiFlashTimer <= 0) {
        this.spawnVisualBoltOnly();
        this.multiFlashRemaining -= 1;
        this.multiFlashTimer = 0.08 + Math.random() * 0.14;
      }
    }

    // زمان‌بندی صاعقه بعدی هر ۵ تا ۲۰ ثانیه
    this.lightningTimer -= dt;
    if (this.lightningTimer <= 0) {
      this.triggerLightning();
      const [minInt, maxInt] = WEATHER_CONFIG.STORM.LIGHTNING_INTERVAL;
      const scale = MathUtils.lerp(1.2, 0.72, this.intensity);
      this.lightningTimer = (minInt + Math.random() * (maxInt - minInt)) * scale;
    }

    // زمان‌بندی وزش‌های ناگهانی باد هر ۳ تا ۸ ثانیه
    this.gustTimer -= dt;
    if (this.gustTimer <= 0) {
      this.triggerWindGust();
      const [minG, maxG] = WEATHER_CONFIG.STORM.WIND_GUST_INTERVAL;
      this.gustTimer = minG + Math.random() * (maxG - minG);
    }
  }

  /** تولید صاعقه در آسمان، فلش سراسری و زمان‌بندی صدای رعد با تأخیر ۰.۵ تا ۳ ثانیه */
  public triggerLightning(): void {
    const distance = 180 + Math.random() * 820;
    const angle = Math.random() * Math.PI * 2;
    const visualDist = MathUtils.clamp(distance * 0.14, 42, 130);
    const start = new Vec3(
      this.focusPos.x + Math.cos(angle) * visualDist,
      110 + Math.random() * 35,
      this.focusPos.z + Math.sin(angle) * visualDist
    );
    const end = new Vec3(
      start.x + (Math.random() - 0.5) * 28,
      0,
      start.z + (Math.random() - 0.5) * 28
    );

    this.lightning.generateBolt(start, end);

    // احتمال ۴۵٪ برای صاعقه چندفلشه سینمایی (۲ تا ۳ فلش پی‌درپی)
    if (Math.random() < 0.45) {
      this.multiFlashRemaining = 1 + Math.floor(Math.random() * 2);
      this.multiFlashTimer = 0.09 + Math.random() * 0.12;
    }

    // صدای رعد با تأخیر متناسب با فاصله (۰.۵ تا ۳.۰ ثانیه)
    const [minDelay, maxDelay] = WEATHER_CONFIG.STORM.THUNDER_DELAY;
    const delayRatio = MathUtils.clamp((distance - 180) / 820, 0, 1);
    const effectiveDistance = MathUtils.lerp(minDelay * 343, maxDelay * 343, delayRatio);
    this.thunder.play(effectiveDistance);
  }

  private spawnVisualBoltOnly(): void {
    const angle = Math.random() * Math.PI * 2;
    const dist = 48 + Math.random() * 80;
    const start = new Vec3(this.focusPos.x + Math.cos(angle) * dist, 115, this.focusPos.z + Math.sin(angle) * dist);
    const end = new Vec3(start.x + (Math.random() - 0.5) * 18, 0, start.z + (Math.random() - 0.5) * 18);
    this.lightning.generateBolt(start, end);
  }

  /** تولید وزش ناگهانی باد طوفانی با ضربه شدید بر پرچم و صدای سوت طوفان */
  public triggerWindGust(): void {
    const strength = WEATHER_CONFIG.STORM.WIND_GUST_STRENGTH * (0.45 + this.intensity * 0.55);
    const duration = 1.6 + Math.random() * 2.4;
    const dir = this.windSystem ? this.windSystem.getWindDirection() : new Vec3(1, 0, 0.3).normalize();
    const gust = new WindGust(this.elapsed, duration, strength, dir);
    this.windGusts.push(gust);

    this.windSystem?.addGust(strength * 0.55, duration);
    this.audioManager?.triggerWindStormGust(this.intensity);
  }

  public getLightningFlash(): number {
    return this.lightning.getFlashIntensity();
  }

  public isActive(): boolean {
    return this.active;
  }

  public dispose(): void {
    this.lightning.dispose();
    this.thunder.dispose();
    this.windGusts.length = 0;
    this.active = false;
  }
}
