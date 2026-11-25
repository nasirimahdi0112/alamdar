import CROWD_CONFIG from '@/config/crowdConfig';
import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import type { CrowdEntity } from './CrowdEntity';
import type { CrowdSystem } from './CrowdSystem';
import type { Chant } from './types';

/** مجموعه شعارهای حماسی جمعی با ریتم هماهنگ */
export const DEFAULT_CHANTS: readonly Chant[] = [
  {
    name: 'ایران ایران',
    lyrics: ['ایران! ایران!', 'پاینده ایران!', 'ایران سربلند!'],
    rhythm: 108,
    duration: CROWD_CONFIG.CHANT.CHANT_DURATION,
    moraleBoost: CROWD_CONFIG.MORALE.CHANT_BOOST,
  },
  {
    name: 'پیروزی پیروزی',
    lyrics: ['پیروزی! پیروزی!', 'تا سپیده صبح ایستاده‌ایم!'],
    rhythm: 112,
    duration: CROWD_CONFIG.CHANT.CHANT_DURATION,
    moraleBoost: CROWD_CONFIG.MORALE.CHANT_BOOST + 1,
  },
  {
    name: 'ما همه با هم هستیم',
    lyrics: ['ما همه با هم هستیم!', 'شانه به شانه، تا صبح!'],
    rhythm: 100,
    duration: CROWD_CONFIG.CHANT.CHANT_DURATION + 2,
    moraleBoost: CROWD_CONFIG.MORALE.CHANT_BOOST + 2,
  },
  {
    name: 'پرچم بالا بماند',
    lyrics: ['علم‌دار، پرچم بالا بماند!', 'ایران جاودان!'],
    rhythm: 104,
    duration: CROWD_CONFIG.CHANT.CHANT_DURATION,
    moraleBoost: CROWD_CONFIG.MORALE.CHANT_BOOST + 2,
  },
];

/**
 * سیستم مدیریت و انتشار موجی شعارهای جمعی (Wave Propagation) با هماهنگ‌سازی ریتم بالا بردن دست‌ها
 */
export class CrowdChant {
  public activeChant: Chant | null = null;
  public readonly chantQueue: Chant[] = [];
  public readonly chanters: CrowdEntity[] = [];

  private readonly crowdSystem: CrowdSystem;
  private readonly chanterSet: Set<CrowdEntity> = new Set();
  private readonly chantOrigin: Vec3 = new Vec3();
  private readonly scratchQuery: CrowdEntity[] = [];

  private elapsed = 0;
  private propagationAccumulator = 0;
  private waveDelayTimer = 0;
  private autoChantTimer = 18;
  private syncPhase = 0;
  private chantIndex = 0;

  public constructor(crowdSystem: CrowdSystem) {
    this.crowdSystem = crowdSystem;
  }

  /** انتخاب شعار بعدی از فهرست شعارهای جمعی */
  public pickNextChant(): Chant {
    const chant = DEFAULT_CHANTS[this.chantIndex % DEFAULT_CHANTS.length];
    this.chantIndex += 1;
    return chant;
  }

  /**
   * آغاز یک شعار جمعی حول یک آغازگر (initiator) یا مرکز مشخص و شروع انتشار موجی
   */
  public startChant(chant: Chant, initiator: CrowdEntity | null, originOverride?: Vec3, force = false): boolean {
    const count = this.crowdSystem.entities.length;
    if (!force && count < CROWD_CONFIG.CHANT.CHANT_THRESHOLD) {
      return false;
    }

    this.stopChant();
    this.activeChant = chant;
    this.elapsed = 0;
    this.propagationAccumulator = 0;
    this.waveDelayTimer = 0;
    this.syncPhase = 0;

    if (originOverride) {
      this.chantOrigin.copy(originOverride);
    } else if (initiator) {
      this.chantOrigin.copy(initiator.position);
    } else {
      this.chantOrigin.set(0, 0, 0);
    }

    // شروع با آغازگر و چند نفر بسیار نزدیک
    if (initiator && initiator.flags.active) {
      this.addChanter(initiator);
    }
    const initialRing = this.crowdSystem.getEntitiesInRadius(this.chantOrigin, 7.5, this.scratchQuery);
    const seedMax = Math.min(8, initialRing.length);
    for (let i = 0; i < seedMax; i++) {
      this.addChanter(initialRing[i]);
    }
    return true;
  }

  /** به‌روزرسانی انتشار موجی شعار، هماهنگ‌سازی فاز ریتمیک دست‌ها و مدیریت شعارهای خودکار */
  public update(dt: number, globalMorale: number, focalPoint: Vec3): void {
    // آغاز خودکار شعار در صورت حضور حداقل ۵۰ نفر و روحیه مناسب
    if (!this.activeChant) {
      if (this.chantQueue.length > 0) {
        const queued = this.chantQueue.shift()!;
        this.startChant(queued, this.findNearestEntity(focalPoint), focalPoint, true);
        return;
      }

      if (this.crowdSystem.entities.length >= CROWD_CONFIG.CHANT.CHANT_THRESHOLD && globalMorale >= 48) {
        this.autoChantTimer -= dt * (globalMorale > 70 ? 1.5 : 1.0);
        if (this.autoChantTimer <= 0) {
          const [minI, maxI] = CROWD_CONFIG.CHANT.CHANT_INTERVAL;
          this.autoChantTimer = minI + Math.random() * (maxI - minI);
          this.startChant(this.pickNextChant(), this.findNearestEntity(focalPoint), focalPoint, false);
        }
      }
      return;
    }

    this.elapsed += dt;
    if (this.elapsed >= this.activeChant.duration) {
      this.stopChant();
      return;
    }

    // هماهنگ‌سازی ریتمیک فاز حرکت دست‌ها برای همه شعاردهندگان (بر اساس BPM شعار)
    const beatsPerSec = this.activeChant.rhythm / 60;
    this.syncPhase += dt * beatsPerSec * Math.PI * 2;
    for (let i = this.chanters.length - 1; i >= 0; i--) {
      const ch = this.chanters[i];
      if (!ch.flags.active) {
        this.chanterSet.delete(ch);
        this.chanters.splice(i, 1);
        continue;
      }
      ch.chantSyncPhase = this.syncPhase;
      ch.flags.isChanting = true;
    }

    // الگوریتم انتشار موجی پس از تاخیر کوتاه اولیه (نرخ PROPAGATION_SPEED نفر/ثانیه)
    this.waveDelayTimer += dt;
    if (this.waveDelayTimer < 0.8) {
      return;
    }

    this.propagationAccumulator += dt * CROWD_CONFIG.CHANT.PROPAGATION_SPEED * 2.2;
    const toJoin = Math.floor(this.propagationAccumulator);
    if (toJoin <= 0) return;
    this.propagationAccumulator -= toJoin;

    // انتخاب یک کانون از میان شعاردهندگان فعلی و پیوستن همسایگان تا شعاع شنیدن شعار
    const currentRadius = Math.min(
      CROWD_CONFIG.CHANT.CHANT_RADIUS,
      6 + this.elapsed * 4.5
    );
    const candidates = this.crowdSystem.getEntitiesInRadius(this.chantOrigin, currentRadius, this.scratchQuery);
    let added = 0;
    for (let i = 0; i < candidates.length && added < toJoin; i++) {
      const cand = candidates[i];
      if (this.chanterSet.has(cand)) continue;
      if (cand.morale < 25) continue;
      this.addChanter(cand);
      added++;
    }
  }

  public stopChant(): void {
    for (let i = 0; i < this.chanters.length; i++) {
      this.chanters[i].flags.isChanting = false;
    }
    this.chanters.length = 0;
    this.chanterSet.clear();
    this.activeChant = null;
    this.elapsed = 0;
  }

  public isChanting(): boolean {
    return this.activeChant !== null;
  }

  public getChantProgress(): number {
    if (!this.activeChant || this.activeChant.duration <= 0) return 0;
    return MathUtils.clamp(this.elapsed / this.activeChant.duration, 0, 1);
  }

  public getCurrentLyric(): string | null {
    if (!this.activeChant) return null;
    const lyrics = this.activeChant.lyrics;
    if (lyrics.length === 0) return this.activeChant.name;
    const idx = Math.floor((this.elapsed / 2.6) % lyrics.length);
    return lyrics[idx];
  }

  public getChanters(): CrowdEntity[] {
    return this.chanters;
  }

  public getChantOrigin(): Vec3 {
    return this.chantOrigin;
  }

  private addChanter(entity: CrowdEntity): void {
    if (this.chanterSet.has(entity)) return;
    this.chanterSet.add(entity);
    this.chanters.push(entity);
    entity.flags.isChanting = true;
    entity.chantSyncPhase = this.syncPhase;
    entity.setTarget(this.chantOrigin);
  }

  private findNearestEntity(pos: Vec3): CrowdEntity | null {
    const near = this.crowdSystem.getEntitiesInRadius(pos, 18, this.scratchQuery);
    if (near.length === 0) return this.crowdSystem.entities[0] ?? null;
    return near[0];
  }
}
