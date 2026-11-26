import CITY_CONFIG from '@/config/cityConfig';
import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import type { NightEvent } from '@/night/NightEvent';
import type { WeatherType } from '@/weather/types';
import { CityDistrict } from './CityDistrict';
import { CityLandmark } from './CityLandmark';
import { CityMood } from './CityMood';
import { CityPopulation } from './CityPopulation';
import { CityWeatherHistory } from './CityWeatherHistory';
import { DestructionSystem } from './DestructionSystem';
import { ReconstructionSystem } from './ReconstructionSystem';
import type { DistrictId, DistrictSnapshot } from './types';

const CITY_STATE_STORAGE_KEY = 'alamdar_city_state_v1';

const DISTRICT_CENTERS: Readonly<Record<DistrictId, readonly [number, number, number]>> = {
  CENTRAL_SQUARE: [0, 0, 0],
  MAIN_STREET: [0, 0, 58],
  RESIDENTIAL: [-72, 0, -45],
  COMMERCIAL: [70, 0, 28],
  MOSQUE: [55, 0, -60],
  SCHOOL: [-68, 0, 62],
  HOSPITAL: [82, 0, -18],
  PARK: [-25, 0, -82],
};

/**
 * وضعیت جامع و زنده شهر (CityState):
 * نگهداری ۸ منطقه شهری، نشانه‌های شاخص، جمعیت، خلق‌وخو، تخریب‌های ماندگار، بازسازی و تاریخچه آب‌وهوا
 */
export class CityState {
  public readonly districts: Map<string, CityDistrict> = new Map();
  public readonly landmarks: Map<string, CityLandmark> = new Map();
  public readonly populationSystem: CityPopulation = new CityPopulation();
  public readonly moodSystem: CityMood = new CityMood();
  public readonly weatherHistorySystem: CityWeatherHistory = new CityWeatherHistory();
  public readonly destruction: DestructionSystem = new DestructionSystem();
  public readonly reconstruction: ReconstructionSystem = new ReconstructionSystem();

  public population = 0;
  public mood = 56;
  public destructionLevel = 0;
  public reconstructionProgress = 1;
  public weatherHistory: WeatherType[] = [];
  public readonly events: NightEvent[] = [];

  private initialized = false;

  public init(): void {
    if (this.initialized) return;
    this.buildDefaultDistricts();
    this.buildDefaultLandmarks();
    this.destruction.init();
    this.reconstruction.init();

    this.reconstruction.setOnTaskCompleted((task) => {
      this.applyReconstruction(task.location, 1.5);
    });

    this.load();
    this.recomputeAggregates();
    this.initialized = true;
  }

  public update(dt: number): void {
    if (!this.initialized) return;
    this.reconstruction.update(dt);
    this.recomputeAggregates();
  }

  public getDistrict(id: string): CityDistrict | null {
    return this.districts.get(id) ?? null;
  }

  public getLandmark(id: string): CityLandmark | null {
    return this.landmarks.get(id) ?? null;
  }

  public getPopulation(): number {
    return this.population;
  }

  public getMood(): number {
    return this.mood;
  }

  public getDestructionLevel(): number {
    return this.destructionLevel;
  }

  public getDistrictSnapshots(): DistrictSnapshot[] {
    return Array.from(this.districts.values()).map((d) => d.toSnapshot());
  }

  /** اعمال تخریب ماندگار در یک مختصات و به‌روزرسانی نزدیک‌ترین منطقه و نشانه شهری */
  public applyDestruction(location: Vec3, amount: number, cause = 'انفجار شبانه', night = 1): void {
    const clamped = MathUtils.clamp(amount, 0.5, 5);
    this.destruction.addDestruction(location, cause, Math.ceil(clamped), night);

    const nearest = this.findNearestDistrict(location);
    if (nearest) {
      nearest.applyDamage(clamped);
    }

    for (const lm of this.landmarks.values()) {
      if (Math.hypot(lm.position.x - location.x, lm.position.z - location.z) <= 45) {
        lm.damage(clamped * 12);
      }
    }

    if (CITY_CONFIG.RECONSTRUCTION.ENABLED) {
      this.reconstruction.addTask(location, `بازسازی ${nearest?.name ?? 'بافت شهری'}`);
    }

    this.recomputeAggregates();
    this.save();
  }

  /** اعمال بازسازی و بهبود روحیه در منطقه آسیب‌دیده */
  public applyReconstruction(location: Vec3, amount: number): void {
    this.destruction.repair(location, MathUtils.clamp(amount * 0.45, 0.1, 1));
    const nearest = this.findNearestDistrict(location);
    if (nearest) {
      nearest.applyRepair(amount);
    }
    for (const lm of this.landmarks.values()) {
      if (Math.hypot(lm.position.x - location.x, lm.position.z - location.z) <= 45) {
        lm.repair(amount * 14);
      }
    }
    this.recomputeAggregates();
    this.save();
  }

  public recordWeather(night: number, weather: WeatherType): void {
    this.weatherHistorySystem.record(night, weather);
    this.weatherHistory = this.weatherHistorySystem.getTypesList();
  }

  public recordEvent(event: NightEvent): void {
    this.events.push(event);
    if (this.events.length > 300) {
      this.events.shift();
    }
  }

  public findNearestDistrict(location: Vec3): CityDistrict | null {
    let best: CityDistrict | null = null;
    let bestDist = Infinity;
    for (const d of this.districts.values()) {
      const dist = d.getDistanceTo(location);
      if (dist < bestDist) {
        bestDist = dist;
        best = d;
      }
    }
    return best;
  }

  public save(): void {
    try {
      const payload = {
        districts: Array.from(this.districts.values()).map((d) => ({
          id: d.id,
          population: d.population,
          morale: d.morale,
          destructionLevel: d.destructionLevel,
          reconstructionProgress: d.reconstructionProgress,
          flagCount: d.flagCount,
        })),
        mood: this.mood,
      };
      window.localStorage.setItem(CITY_STATE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // محدودیت حافظه مرورگر نادیده گرفته می‌شود
    }
  }

  public load(): void {
    try {
      const raw = window.localStorage.getItem(CITY_STATE_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        districts?: Array<{
          id: string;
          population: number;
          morale: number;
          destructionLevel: number;
          reconstructionProgress: number;
          flagCount: number;
        }>;
      };
      if (!Array.isArray(parsed.districts)) return;
      for (const item of parsed.districts) {
        const d = this.districts.get(item.id);
        if (!d) continue;
        d.population = item.population;
        d.morale = item.morale;
        d.destructionLevel = item.destructionLevel;
        d.reconstructionProgress = item.reconstructionProgress;
        d.flagCount = item.flagCount;
      }
    } catch {
      // خطای خواندن نادیده گرفته می‌شود
    }
  }

  public dispose(): void {
    this.save();
    this.destruction.dispose();
    this.reconstruction.dispose();
    this.districts.clear();
    this.landmarks.clear();
    this.events.length = 0;
    this.initialized = false;
  }

  private buildDefaultDistricts(): void {
    const entries = Object.entries(CITY_CONFIG.DISTRICTS) as Array<
      [DistrictId, (typeof CITY_CONFIG.DISTRICTS)[DistrictId]]
    >;
    for (const [id, cfg] of entries) {
      const [cx, cy, cz] = DISTRICT_CENTERS[id];
      this.districts.set(
        id,
        new CityDistrict({
          id,
          name: cfg.name,
          type: cfg.type,
          center: new Vec3(cx, cy, cz),
          radius: 42,
          importance: cfg.importance,
          capacity: cfg.capacity,
          initialPopulation: Math.round(cfg.capacity * 0.22),
        })
      );
    }
  }

  private buildDefaultLandmarks(): void {
    const defs: Array<{
      id: string;
      name: string;
      districtId: DistrictId;
      pos: [number, number, number];
      desc: string;
      hasFlag?: boolean;
    }> = [
      {
        id: 'central_square_plaza',
        name: 'میدان پرچم مرکزی',
        districtId: 'CENTRAL_SQUARE',
        pos: [0, 0, 0],
        desc: 'قلب شهر و محل برافراشته شدن اولین پرچم در شب اول.',
        hasFlag: true,
      },
      {
        id: 'grand_mosque',
        name: 'مسجد جامع شبانه',
        districtId: 'MOSQUE',
        pos: [55, 0, -60],
        desc: 'پناهگاه آرامش، دعا و گردهمایی خانواده‌های محله.',
      },
      {
        id: 'bazaar_arch',
        name: 'سردر بازار قدیم',
        districtId: 'COMMERCIAL',
        pos: [70, 0, 28],
        desc: 'مرکز تأمین تدارکات، آب گرم و چای شبانه مردم.',
      },
      {
        id: 'city_hospital',
        name: 'بیمارستان امید',
        districtId: 'HOSPITAL',
        pos: [82, 0, -18],
        desc: 'درمانگاه شبانه‌روزی با حضور دکتر نوری و داوطلبان.',
      },
      {
        id: 'neighborhood_school',
        name: 'مدرسه سپیده',
        districtId: 'SCHOOL',
        pos: [-68, 0, 62],
        desc: 'محل نگهداری کودکان و آماده‌سازی پرچم‌های کوچک.',
      },
    ];

    for (const def of defs) {
      this.landmarks.set(
        def.id,
        new CityLandmark({
          id: def.id,
          name: def.name,
          districtId: def.districtId,
          position: new Vec3(def.pos[0], def.pos[1], def.pos[2]),
          description: def.desc,
          hasFlag: def.hasFlag,
        })
      );
    }
  }

  private recomputeAggregates(): void {
    this.population = this.populationSystem.recalculate(this.districts.values());
    this.mood = this.moodSystem.updateFromDistricts(this.districts.values());
    let destSum = 0;
    let count = 0;
    for (const d of this.districts.values()) {
      destSum += d.destructionLevel;
      count++;
    }
    this.destructionLevel = count > 0 ? Number((destSum / count).toFixed(2)) : 0;
    this.reconstructionProgress = this.reconstruction.getProgress();
  }
}
