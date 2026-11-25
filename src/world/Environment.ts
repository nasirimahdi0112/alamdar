import { Vec3 } from '@/math/Vec3';
import { FogSystem } from './FogSystem';
import { NightSky } from './NightSky';

/**
 * مدیریت شرایط محیطی، آسمان شب، مه و زیرساخت چرخه روز و شب (فعلاً ثابت روی ساعت شب ۰.۸)
 */
export class Environment {
  public readonly nightSky: NightSky;
  public readonly fogSystem: FogSystem;

  /** زمان شبانه‌روز بین ۰ تا ۱ (۰.۵ = نیمه‌شب، ۰.۸ = شب عمیق شهری) */
  public timeOfDay = 0.8;
  public readonly ambientColor: Vec3 = new Vec3(0.05, 0.05, 0.1);
  public readonly moonColor: Vec3 = new Vec3(0.68, 0.78, 0.96);

  public constructor(fogSystem?: FogSystem) {
    this.nightSky = new NightSky(2200);
    this.fogSystem = fogSystem ?? new FogSystem();
    this.applyTimeOfDay(this.timeOfDay);
  }

  /** تنظیم ساعت شبانه‌روز با زیرساخت آماده برای گذار نرم شب به صبح در فازهای بعدی */
  public applyTimeOfDay(timeOfDay: number): void {
    this.timeOfDay = ((timeOfDay % 1) + 1) % 1;

    // در بازه شب (۰.۷ تا ۰.۳) رنگ‌ها سرد و آبی-سرمه‌ای باقی می‌مانند
    const nightFactor = Math.abs(this.timeOfDay - 0.5) < 0.35 ? 1.0 : 0.7;
    this.ambientColor.set(0.05 * nightFactor, 0.06 * nightFactor, 0.12 * nightFactor);
    this.fogSystem.updateFogColor(new Vec3(0.02, 0.024, 0.055));
  }

  /** به‌روزرسانی ابرها، ستاره‌ها و رویدادهای جوی آسمان شب */
  public update(dt: number): void {
    this.nightSky.update(dt);
  }
}
