import NIGHT_CONFIG from '@/config/nightConfig';
import { Vec3 } from '@/math/Vec3';
import type { MemoryEntry } from '@/memory/MemoryEntry';
import type { WeatherType } from '@/weather/types';
import { NightEvent } from './NightEvent';
import type { NightLog } from './NightLog';
import type { NightState } from './NightState';
import { NightSummary } from './NightSummary';
import type { FlagStatus, NightEventConfig, NightEventType, NightRecordData } from './types';

const NIGHT_HISTORY_KEY = 'alamdar_night_history_v1';

/**
 * رکورد آرشیوی یک شب کامل در تاریخچه ۲۰۰ شب
 */
export class NightRecord implements NightRecordData {
  public readonly nightNumber: number;
  public readonly startTime: number;
  public readonly endTime: number;
  public readonly events: NightEvent[];
  public readonly weather: WeatherType;
  public readonly crowdSize: number;
  public readonly morale: number;
  public readonly flagStatus: FlagStatus;
  public readonly playerActions: string[];
  public readonly memories: MemoryEntry[];

  public constructor(data: NightRecordData) {
    this.nightNumber = data.nightNumber;
    this.startTime = data.startTime;
    this.endTime = data.endTime;
    this.events = [...data.events];
    this.weather = data.weather;
    this.crowdSize = data.crowdSize;
    this.morale = data.morale;
    this.flagStatus = data.flagStatus;
    this.playerActions = [...data.playerActions];
    this.memories = [...data.memories];
  }
}

interface EventTemplate {
  readonly type: NightEventType;
  readonly title: string;
  readonly description: string;
  readonly importance: number;
  readonly moraleDelta: number;
  readonly destructionLevel?: number;
}

const EVENT_TEMPLATES: readonly EventTemplate[] = [
  {
    type: 'EXPLOSION',
    title: 'صدای انفجار در حاشیه شهر',
    description: 'انفجاری دوردست آسمان شب را لرزاند؛ چند ثانیه سکوت و سپس فریاد ایستادگی مردم.',
    importance: 4,
    moraleDelta: -7,
    destructionLevel: 2,
  },
  {
    type: 'CHANT',
    title: 'موج شعار جمعی میدان',
    description: 'صدای هم‌نوای مردم زیر پرچم ایران خیابان‌های اطراف را بیدار کرد.',
    importance: 4,
    moraleDelta: 8,
  },
  {
    type: 'GATHERING',
    title: 'پیوستن کاروان جدید شهروندان',
    description: 'گروه تازه‌ای از خانواده‌ها و جوانان با فانوس و پرچم به میدان مرکزی رسیدند.',
    importance: 3,
    moraleDelta: 6,
  },
  {
    type: 'ARRIVAL',
    title: 'ورود چهره شناخته‌شده محله',
    description: 'حضور چهره مورد اعتماد مردم میان جمعیت امید و آرامش تازه‌ای بخشید.',
    importance: 4,
    moraleDelta: 7,
  },
  {
    type: 'DEPARTURE',
    title: 'بازگشت گروهی از سالمندان',
    description: 'سالمندان برای استراحت به منازل رفتند و نوبت نگهبانی را به جوانان سپردند.',
    importance: 2,
    moraleDelta: -2,
  },
  {
    type: 'WEATHER',
    title: 'چرخش ناگهانی باد شبانه',
    description: 'نسیم سرد شبانه وزیدن گرفت و پرچم بزرگ میدان را با شکوه بیشتری به اهتزاز درآورد.',
    importance: 3,
    moraleDelta: 1,
  },
  {
    type: 'PERSONAL',
    title: 'لحظه تأمل کنار پایه پرچم',
    description: 'نگاهت به دست‌های گره‌خورده مردم و پرچم در باد، خاطره‌ای ماندگار در ذهنت ساخت.',
    importance: 3,
    moraleDelta: 4,
  },
];

/**
 * منطق اصلی سیستم ۲۰۰ شب (NightSystem):
 * تولید رویدادهای وزن‌دار هر شب، مدیریت چرخه رویدادهای فعال/تکمیل‌شده و آرشیو سوابق شب‌ها
 */
export class NightSystem {
  public currentNight = 1;
  public readonly totalNights: number = NIGHT_CONFIG.GENERAL.TOTAL_NIGHTS;
  public readonly nightHistory: NightRecord[] = [];
  public readonly activeEvents: NightEvent[] = [];
  public readonly completedEvents: NightEvent[] = [];

  private readonly scheduledEvents: NightEvent[] = [];
  private readonly historyByNight: Map<number, NightRecord> = new Map();
  private nightStartTimestamp = Date.now();
  private nightElapsed = 0;
  private onEventTriggered: ((event: NightEvent) => void) | null = null;

  public init(): void {
    this.load();
  }

  public setOnEventTriggered(cb: (event: NightEvent) => void): void {
    this.onEventTriggered = cb;
  }

  /** آغاز یک شب جدید و تولید برنامه زمان‌بندی‌شده رویدادهای وزن‌دار آن شب */
  public startNight(nightNumber: number): NightEvent[] {
    this.currentNight = Math.max(1, Math.min(this.totalNights, nightNumber));
    this.nightStartTimestamp = Date.now();
    this.nightElapsed = 0;
    this.activeEvents.length = 0;
    this.completedEvents.length = 0;
    this.scheduledEvents.length = 0;

    const generated = this.generateNightEvents(this.currentNight);
    this.scheduledEvents.push(...generated);
    return generated;
  }

  /** به‌روزرسانی سبک (< 0.1ms) رویدادهای زمان‌بندی‌شده و فعال در هر فریم */
  public update(dt: number): void {
    this.nightElapsed += Math.max(0, dt);

    // بررسی زمان‌بندی رویدادهای آماده اجرا
    for (let i = this.scheduledEvents.length - 1; i >= 0; i--) {
      const ev = this.scheduledEvents[i];
      if (!ev.isTriggered && this.nightElapsed >= ev.time) {
        this.scheduledEvents.splice(i, 1);
        this.triggerEvent(ev);
      }
    }

    // پیشبرد رویدادهای فعال
    for (let i = this.activeEvents.length - 1; i >= 0; i--) {
      const ev = this.activeEvents[i];
      ev.update(dt);
      if (ev.isComplete()) {
        this.activeEvents.splice(i, 1);
        this.completedEvents.push(ev);
      }
    }
  }

  /** پایان شب جاری، ثبت رکورد آرشیوی و تولید خلاصه شب */
  public endNight(
    state: NightState,
    log: NightLog,
    memories: MemoryEntry[],
    weatherHistory: WeatherType[],
    playerActions: string[]
  ): NightSummary {
    const allNightEvents = [...this.completedEvents, ...this.activeEvents];
    const record = new NightRecord({
      nightNumber: this.currentNight,
      startTime: this.nightStartTimestamp,
      endTime: Date.now(),
      events: allNightEvents,
      weather: state.weather.type,
      crowdSize: Math.max(state.crowdPeak, state.crowdSize),
      morale: Math.round(state.morale),
      flagStatus: state.flagStatus,
      playerActions,
      memories,
    });
    this.nightHistory.push(record);
    this.historyByNight.set(record.nightNumber, record);

    const summary = new NightSummary(this.currentNight);
    summary.generate(state, log, {
      eventsCompleted: this.completedEvents.length,
      eventsTotal: allNightEvents.length + this.scheduledEvents.length,
      weatherHistory,
      playerActions,
      memoriesCreated: memories.length,
    });

    this.save();
    return summary;
  }

  public getNightRecord(nightNumber: number): NightRecord | null {
    return this.historyByNight.get(nightNumber) ?? null;
  }

  public getActiveEvents(): NightEvent[] {
    return [...this.activeEvents];
  }

  public getScheduledEvents(): NightEvent[] {
    return [...this.scheduledEvents];
  }

  public triggerEvent(event: NightEvent): void {
    event.trigger();
    this.activeEvents.push(event);
    this.onEventTriggered?.(event);
  }

  /** خلق‌وخوی کلی شب جاری بر اساس رویدادهای رخ‌داده (۰ تا ۱۰۰) */
  public getNightMood(): number {
    let score = 55;
    for (const ev of [...this.completedEvents, ...this.activeEvents]) {
      for (const eff of ev.effects) {
        if (eff.kind === 'morale') score += eff.value;
      }
    }
    return Math.max(5, Math.min(100, Math.round(score)));
  }

  public save(): void {
    try {
      const compact = this.nightHistory.slice(-200).map((r) => ({
        nightNumber: r.nightNumber,
        crowdSize: r.crowdSize,
        morale: r.morale,
        weather: r.weather,
        flagStatus: r.flagStatus,
      }));
      window.localStorage.setItem(NIGHT_HISTORY_KEY, JSON.stringify(compact));
    } catch {
      // محدودیت حافظه مرورگر نادیده گرفته می‌شود
    }
  }

  public load(): void {
    try {
      const raw = window.localStorage.getItem(NIGHT_HISTORY_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Array<{
        nightNumber: number;
        crowdSize: number;
        morale: number;
        weather: WeatherType;
        flagStatus: FlagStatus;
      }>;
      if (!Array.isArray(parsed)) return;
      this.nightHistory.length = 0;
      this.historyByNight.clear();
      for (const item of parsed) {
        const rec = new NightRecord({
          nightNumber: item.nightNumber,
          startTime: 0,
          endTime: 0,
          events: [],
          weather: item.weather ?? 'CLEAR',
          crowdSize: item.crowdSize ?? 120,
          morale: item.morale ?? 55,
          flagStatus: item.flagStatus ?? 'RAISED',
          playerActions: [],
          memories: [],
        });
        this.nightHistory.push(rec);
        this.historyByNight.set(rec.nightNumber, rec);
      }
    } catch {
      // خطای خواندن نادیده گرفته می‌شود
    }
  }

  private generateNightEvents(nightNumber: number): NightEvent[] {
    const duration = NIGHT_CONFIG.GENERAL.NIGHT_DURATION;
    const count = Math.min(NIGHT_CONFIG.EVENTS.MAX_EVENTS_PER_NIGHT, 4 + (nightNumber % 4));
    const events: NightEvent[] = [];

    for (let i = 0; i < count; i++) {
      const type = this.pickWeightedType(nightNumber * 31 + i * 17);
      const tpl = EVENT_TEMPLATES.find((t) => t.type === type) ?? EVENT_TEMPLATES[0];
      const timeSec = Math.round(((i + 0.55) / count) * (duration - 25) + 12);
      const angle = ((nightNumber * 1.3 + i * 2.1) % (Math.PI * 2));
      const radius = type === 'EXPLOSION' ? 58 : 24;
      const loc = new Vec3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);

      const effects: NonNullable<NightEventConfig['effects']> = [
        { kind: 'morale', value: tpl.moraleDelta, label: tpl.title },
      ];
      if (tpl.destructionLevel) {
        effects.push({ kind: 'destruction', value: tpl.destructionLevel, label: 'آسیب به بافت شهری' });
      }
      if (type === 'CHANT') {
        effects.push({ kind: 'chant', value: 1, label: 'هم‌نوایی شعار' });
      }

      events.push(
        new NightEvent({
          type,
          title: tpl.title,
          description: tpl.description,
          time: timeSec,
          location: loc,
          importance: tpl.importance,
          effects,
        })
      );
    }
    return events;
  }

  private pickWeightedType(seed: number): NightEventType {
    const weights = NIGHT_CONFIG.EVENTS.EVENT_WEIGHTS;
    const entries = Object.entries(weights) as Array<[NightEventType, number]>;
    const pseudo = Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1;
    let acc = 0;
    for (const [type, weight] of entries) {
      acc += weight;
      if (pseudo <= acc) return type;
    }
    return 'GATHERING';
  }
}
