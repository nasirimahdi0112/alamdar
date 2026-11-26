import type { CityState } from './CityState';
import type { CityPhase, EvolutionRecord } from './types';

interface PhaseMeta {
  readonly title: string;
  readonly description: string;
  readonly lightBoost: number;
  readonly flagPerDistrict: number;
  readonly moraleFloor: number;
}

const PHASE_METADATA: Readonly<Record<CityPhase, PhaseMeta>> = {
  PHASE_1: {
    title: 'فاز ۱ · شوک و بیداری (شب ۱ تا ۳۰)',
    description: 'شهر در تاریکی و شوک آغازین است؛ مردم کم‌کم در میدان مرکزی گرد هم می‌آیند.',
    lightBoost: 0.65,
    flagPerDistrict: 0,
    moraleFloor: 42,
  },
  PHASE_2: {
    title: 'فاز ۲ · مقاومت (شب ۳۱ تا ۶۰)',
    description: 'تجمعات کوچک در محله‌ها جان می‌گیرد و اولین پرچم‌ها در خیابان اصلی برافراشته می‌شوند.',
    lightBoost: 0.78,
    flagPerDistrict: 1,
    moraleFloor: 52,
  },
  PHASE_3: {
    title: 'فاز ۳ · سازماندهی (شب ۶۱ تا ۱۰۰)',
    description: 'همبستگی میان محله‌ها، بازار، مسجد و بیمارستان به تجمعات بزرگ و هماهنگ تبدیل می‌شود.',
    lightBoost: 0.88,
    flagPerDistrict: 2,
    moraleFloor: 62,
  },
  PHASE_4: {
    title: 'فاز ۴ · اوج حماسه (شب ۱۰۱ تا ۱۵۰)',
    description: 'بزرگ‌ترین تجمعات ۲۰۰ شب در زیر سایه پرچم ۵۰ متری و نور کامل خیابان‌ها رقم می‌خورد.',
    lightBoost: 0.96,
    flagPerDistrict: 4,
    moraleFloor: 72,
  },
  PHASE_5: {
    title: 'فاز ۵ · میراث و فردا (شب ۱۵۱ تا ۲۰۰)',
    description: 'یادمان‌ها در نقاط تاریخی شهر شکل می‌گیرند و خاطرات ۲۰۰ شب به نسل آینده سپرده می‌شود.',
    lightBoost: 1.0,
    flagPerDistrict: 6,
    moraleFloor: 80,
  },
};

/**
 * سیستم تکامل تاریخی شهر در طول ۲۰۰ شب (CityEvolution):
 * انتقال خودکار میان ۵ فاز تاریخی (شوک -> مقاومت -> سازماندهی -> اوج -> میراث)
 */
export class CityEvolution {
  public readonly cityState: CityState;
  public readonly evolutionHistory: EvolutionRecord[] = [];
  public currentPhase: CityPhase = 'PHASE_1';

  public constructor(cityState: CityState) {
    this.cityState = cityState;
  }

  public init(): void {
    this.currentPhase = 'PHASE_1';
    this.evolutionHistory.length = 0;
    this.applyPhaseChanges('PHASE_1', 1);
  }

  /** بررسی تغییر فاز شهر با پیشروی شماره شب و اعمال تغییرات ساختاری */
  public update(_dt: number, nightNumber: number): void {
    const nextPhase = this.resolvePhase(nightNumber);
    if (nextPhase !== this.currentPhase) {
      this.currentPhase = nextPhase;
      this.applyPhaseChanges(nextPhase, nightNumber);
    }
  }

  public getPhase(): CityPhase {
    return this.currentPhase;
  }

  public getPhaseDescription(): string {
    const meta = PHASE_METADATA[this.currentPhase];
    return `${meta.title} — ${meta.description}`;
  }

  public getEvolutionHistory(): EvolutionRecord[] {
    return [...this.evolutionHistory];
  }

  /** اعمال تغییرات نوری، پرچمی، یادمانی و روحیه‌ای هر فاز روی مناطق و نشانه‌های شهر */
  public applyPhaseChanges(phase: CityPhase, nightNumber = 1): void {
    const meta = PHASE_METADATA[phase];
    for (const district of this.cityState.districts.values()) {
      district.lightsIntensity = meta.lightBoost;
      district.flagCount =
        district.id === 'CENTRAL_SQUARE'
          ? Math.max(1, meta.flagPerDistrict + 1)
          : Math.max(district.flagCount, meta.flagPerDistrict);
      if (district.morale < meta.moraleFloor) {
        district.morale = meta.moraleFloor;
      }
    }

    if (phase === 'PHASE_5') {
      for (const landmark of this.cityState.landmarks.values()) {
        landmark.isMemorial = true;
        landmark.hasFlag = true;
      }
    }

    this.evolutionHistory.push({
      night: nightNumber,
      phase,
      title: meta.title,
      description: meta.description,
      timestamp: Date.now(),
    });
  }

  public dispose(): void {
    this.evolutionHistory.length = 0;
  }

  private resolvePhase(night: number): CityPhase {
    if (night <= 30) return 'PHASE_1';
    if (night <= 60) return 'PHASE_2';
    if (night <= 100) return 'PHASE_3';
    if (night <= 150) return 'PHASE_4';
    return 'PHASE_5';
  }
}
