import CROWD_CONFIG from '@/config/crowdConfig';
import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import type { CrowdSystem } from './CrowdSystem';
import type { MoraleEvent, MoraleLevel } from './types';

/**
 * سیستم روحیه ملی (۰ تا ۱۰۰): محاسبه میانگین وزنی، ثبت تاریخچه نمودار، رویدادهای روحیه و سطوح رفتاری
 */
export class CrowdMorale {
  public globalMorale: number = CROWD_CONFIG.MORALE.INITIAL_MORALE;
  public readonly moraleHistory: number[] = [];
  public readonly moraleEvents: MoraleEvent[] = [];

  private readonly crowdSystem: CrowdSystem;
  private readonly referencePosition: Vec3 = new Vec3();
  private historyTimer = 0;
  private nightProgressTimer = 0;

  public constructor(crowdSystem: CrowdSystem) {
    this.crowdSystem = crowdSystem;
    this.moraleHistory.push(this.globalMorale);
  }

  public setReferencePosition(pos: Vec3): void {
    this.referencePosition.copy(pos);
  }

  /** به‌روزرسانی پیوسته روحیه ملی، افت بسیار ملایم طبیعی و افزایش تدریجی با پیشروی شب */
  public update(dt: number, flagCarried: boolean, isChanting: boolean): void {
    const entities = this.crowdSystem.entities;

    // افزایش تدریجی روحیه با پایداری در شب (هر ۶۰ ثانیه معادل پیشرفت شب)
    this.nightProgressTimer += dt;
    if (this.nightProgressTimer >= 60) {
      this.nightProgressTimer = 0;
      this.triggerEvent({
        type: 'NIGHT_PROGRESS',
        delta: 2,
        center: this.referencePosition.clone(),
        radius: 250,
        label: 'پایداری در شب',
      });
    }

    // تعادل تدریجی روحیه هر فرد (کاهش ملایم در حالت عادی، افزایش هنگام شعار یا اهتزاز پرچم)
    const passiveDelta =
      (isChanting ? CROWD_CONFIG.MORALE.MORALE_BOOST_RATE * 1.4 : 0) +
      (flagCarried ? CROWD_CONFIG.MORALE.MORALE_BOOST_RATE * 0.9 : 0) -
      CROWD_CONFIG.MORALE.MORALE_DECAY_RATE;

    if (entities.length > 0 && Math.abs(passiveDelta) > 1e-4) {
      for (let i = 0; i < entities.length; i++) {
        const e = entities[i];
        e.morale = MathUtils.clamp(e.morale + passiveDelta * dt, 5, 100);
      }
    }

    const computed = this.calculateGlobalMorale();
    this.globalMorale = MathUtils.lerp(this.globalMorale, computed, Math.min(1, dt * 3.0));

    // ذخیره نمونه تاریخچه روحیه هر ۲ ثانیه برای نمودار و آمار
    this.historyTimer += dt;
    if (this.historyTimer >= 2.0) {
      this.historyTimer = 0;
      this.moraleHistory.push(Math.round(this.globalMorale));
      if (this.moraleHistory.length > 120) {
        this.moraleHistory.shift();
      }
    }
  }

  /** محاسبه میانگین وزنی روحیه تمام افراد با وزن بیشتر برای افراد نزدیک‌تر به بازیکن */
  public calculateGlobalMorale(): number {
    const entities = this.crowdSystem.entities;
    if (entities.length === 0) return this.globalMorale;

    let weightedSum = 0;
    let totalWeight = 0;
    const rx = this.referencePosition.x;
    const rz = this.referencePosition.z;

    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (!e.flags.active) continue;
      const dist = Math.hypot(e.position.x - rx, e.position.z - rz);
      const weight = 1 + 2.5 / (1 + dist * 0.045);
      weightedSum += e.morale * weight;
      totalWeight += weight;
    }
    return totalWeight > 0 ? MathUtils.clamp(weightedSum / totalWeight, 0, 100) : this.globalMorale;
  }

  /** افزایش روحیه تمام افراد در شعاع مشخص حول یک کانون */
  public boostMorale(amount: number, radius: number, center: Vec3): void {
    const nearby = this.crowdSystem.getEntitiesInRadius(center, radius);
    for (let i = 0; i < nearby.length; i++) {
      const e = nearby[i];
      const dist = e.position.distance(center);
      const factor = MathUtils.clamp(1 - dist / Math.max(1, radius) * 0.55, 0.35, 1);
      e.morale = MathUtils.clamp(e.morale + amount * factor, 0, 100);
    }
    this.globalMorale = MathUtils.clamp(this.globalMorale + amount * 0.45, 0, 100);
  }

  /** کاهش روحیه افراد در شعاع مشخص (مثلاً هنگام انفجار یا خبر بد) */
  public reduceMorale(amount: number, radius: number, center: Vec3): void {
    const nearby = this.crowdSystem.getEntitiesInRadius(center, radius);
    for (let i = 0; i < nearby.length; i++) {
      const e = nearby[i];
      const dist = e.position.distance(center);
      const factor = MathUtils.clamp(1 - dist / Math.max(1, radius) * 0.5, 0.3, 1);
      e.morale = MathUtils.clamp(e.morale - amount * factor, 0, 100);
    }
    this.globalMorale = MathUtils.clamp(this.globalMorale - amount * 0.45, 0, 100);
  }

  /** اعمال یک رویداد روحیه و ثبت در تاریخچه رویدادها */
  public triggerEvent(event: MoraleEvent): void {
    this.moraleEvents.push(event);
    if (this.moraleEvents.length > 40) {
      this.moraleEvents.shift();
    }
    if (event.delta >= 0) {
      this.boostMorale(event.delta, event.radius, event.center);
    } else {
      this.reduceMorale(Math.abs(event.delta), event.radius, event.center);
    }
  }

  /** دسته‌بندی سطح روحیه ملی برای رنگ‌بندی HUD و تصمیم‌گیری رفتاری */
  public getMoraleLevel(): MoraleLevel {
    if (this.globalMorale < 30) return 'low';
    if (this.globalMorale < 60) return 'medium';
    if (this.globalMorale < 80) return 'high';
    return 'epic';
  }
}
