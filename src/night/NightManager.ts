import type { AudioManager } from '@/audio/AudioManager';
import { CalendarUI } from '@/calendar/CalendarUI';
import { EventCalendar } from '@/calendar/EventCalendar';
import { CityEvolution } from '@/city/CityEvolution';
import { CityState } from '@/city/CityState';
import NIGHT_CONFIG from '@/config/nightConfig';
import { JournalSystem } from '@/journal/JournalSystem';
import { JournalUI } from '@/journal/JournalUI';
import { Vec3 } from '@/math/Vec3';
import { CityMemory } from '@/memory/CityMemory';
import type { MemoryCategoryId } from '@/memory/types';
import { CityMapUI } from '@/ui/CityMapUI';
import { EventNotification } from '@/ui/EventNotification';
import { MemoryJournalUI } from '@/ui/MemoryJournalUI';
import { NightCounterHUD } from '@/ui/NightCounterHUD';
import { NightSummaryUI } from '@/ui/NightSummaryUI';
import { TimelineUI } from '@/ui/TimelineUI';
import { WeatherState } from '@/weather/WeatherState';
import type { WeatherType } from '@/weather/types';
import { NightAtmosphere } from './NightAtmosphere';
import { NightCounter } from './NightCounter';
import { NightCycle } from './NightCycle';
import { NightEvent } from './NightEvent';
import { NightLog } from './NightLog';
import { NightSounds } from './NightSounds';
import { NightState } from './NightState';
import { NightSummary } from './NightSummary';
import { NightSystem } from './NightSystem';
import { NightTransition } from './NightTransition';
import type { NightWorldBridge } from './types';

/**
 * مدیر جامع فاز ۱۰ (NightManager):
 * یکپارچه‌سازی سیستم ۲۰۰ شب، چرخه شبانه، جو، صدا، حافظه شهر، تکامل/تخریب/بازسازی، تقویم و ژورنال
 */
export class NightManager {
  public readonly nightSystem: NightSystem;
  public readonly counter: NightCounter;
  public readonly cycle: NightCycle;
  public readonly atmosphere: NightAtmosphere;
  public readonly sounds: NightSounds;
  public readonly eventLog: NightLog;
  public readonly transition: NightTransition;
  public readonly cityMemory: CityMemory;
  public readonly cityState: CityState;
  public readonly cityEvolution: CityEvolution;
  public readonly eventCalendar: EventCalendar;
  public readonly calendarUI: CalendarUI;
  public readonly timelineUI: TimelineUI;
  public readonly journalSystem: JournalSystem;
  public readonly journalUI: JournalUI;
  public readonly memoryJournalUI: MemoryJournalUI;
  public readonly cityMapUI: CityMapUI;
  public readonly counterHUD: NightCounterHUD;
  public readonly summaryUI: NightSummaryUI;
  public readonly notification: EventNotification;

  public currentState: NightState;
  private nightActive = false;
  private endingInProgress = false;
  private initialized = false;
  private autoSaveTimer = 0;
  private stateSyncTimer = 0;
  private readonly playerActions: string[] = [];
  private bridge: NightWorldBridge | null = null;

  public constructor(audioManager: AudioManager, cityMemory?: CityMemory, uiParent: HTMLElement = document.body) {
    this.nightSystem = new NightSystem();
    this.counter = new NightCounter(NIGHT_CONFIG.GENERAL.TOTAL_NIGHTS);
    this.cycle = new NightCycle(NIGHT_CONFIG.GENERAL.NIGHT_DURATION);
    this.atmosphere = new NightAtmosphere();
    this.sounds = new NightSounds(audioManager);
    this.eventLog = new NightLog(NIGHT_CONFIG.MEMORY.MAX_ENTRIES_PER_NIGHT);
    this.transition = new NightTransition(uiParent);

    this.cityMemory = cityMemory ?? new CityMemory(NIGHT_CONFIG.MEMORY.MAX_ENTRIES);
    this.cityState = new CityState();
    this.cityEvolution = new CityEvolution(this.cityState);
    this.eventCalendar = new EventCalendar();
    this.journalSystem = new JournalSystem();

    this.calendarUI = new CalendarUI(this.eventCalendar, uiParent);
    this.timelineUI = new TimelineUI(this.eventCalendar, uiParent);
    this.journalUI = new JournalUI(this.journalSystem, uiParent);
    this.memoryJournalUI = new MemoryJournalUI(this.cityMemory, this.journalSystem, uiParent);
    this.cityMapUI = new CityMapUI(this.cityState, this.cityEvolution, uiParent);
    this.counterHUD = new NightCounterHUD(this.counter, this.cycle, uiParent);
    this.summaryUI = new NightSummaryUI(uiParent);
    this.notification = new EventNotification(uiParent);

    this.currentState = new NightState(1);
  }

  public setWorldBridge(bridge: NightWorldBridge): void {
    this.bridge = bridge;
  }

  /** مقداردهی اولیه کامل تمام زیرسیستم‌های شب، حافظه شهر، تکامل شهری، تقویم و ژورنال */
  public async init(): Promise<void> {
    if (this.initialized) return;

    this.counter.load();
    this.nightSystem.init();
    this.eventLog.load();
    this.atmosphere.init();
    await this.sounds.init();
    await this.cityMemory.init();
    this.cityState.init();
    this.cityEvolution.init();
    this.eventCalendar.init();
    await this.journalSystem.init();
    this.counterHUD.init();
    this.notification.init((evType) => this.sounds.playEventSound(evType));

    this.nightSystem.setOnEventTriggered((ev) => this.handleNightEventTriggered(ev));
    this.cycle.setOnPhaseChanged((_prev, next) => {
      this.sounds.setPhase(next);
    });

    this.initialized = true;
  }

  /** شروع یک شب مشخص (نمایش کارت عنوان، فعال‌سازی جو، ثبت رویدادها در تقویم و حافظه) */
  public startNight(nightNumber: number, showTitleCard = true): void {
    const safeNight = Math.max(1, Math.min(NIGHT_CONFIG.GENERAL.TOTAL_NIGHTS, Math.round(nightNumber)));
    this.counter.setCurrent(safeNight);
    this.cycle.reset();
    this.playerActions.length = 0;

    this.currentState = new NightState(safeNight);
    this.currentState.morale = this.bridge?.getMorale() ?? this.cityState.getMood();
    this.currentState.moraleStart = this.currentState.morale;
    this.currentState.crowdSize = this.bridge?.getCrowdSize() ?? 140;
    this.currentState.crowdPeak = this.currentState.crowdSize;
    this.currentState.flagStatus = this.bridge?.getFlagStatus() ?? 'RAISED';
    this.currentState.weather = new WeatherState(this.bridge?.getWeatherType() ?? 'CLEAR');

    this.cityState.destruction.setCurrentNight(safeNight);
    this.cityEvolution.update(0, safeNight);
    this.eventCalendar.setCurrentNight(safeNight);
    this.cityMemory.currentNight = safeNight;

    const scheduled = this.nightSystem.startNight(safeNight);
    for (const ev of scheduled) {
      this.eventCalendar.addEvent(safeNight, ev);
    }

    this.atmosphere.update(1, safeNight, this.cycle.getPhase());
    this.currentState.atmosphere = this.atmosphere.getAtmosphereState();
    this.sounds.setPhase(this.cycle.getPhase());

    this.nightActive = true;
    this.endingInProgress = false;

    const milestone = this.counter.getMilestoneText(safeNight);
    if (showTitleCard) {
      this.transition.showTitleCard(
        this.counter.getFormatted(),
        milestone ?? this.cityEvolution.getPhaseDescription()
      );
    }
    if (milestone) {
      this.counterHUD.showMilestone(milestone);
    }

    // ثبت خاطره شروع شب در صورت نخستین ورود به این شب
    if (this.cityMemory.getMemoriesByNight(safeNight).length === 0) {
      this.addMemoryAndJournal(
        'EVENT',
        `آغاز ${this.counter.getFormatted()}`,
        milestone ?? `شب ${safeNight} در میدان مرکزی و در کنار پرچم ایران آغاز شد.`,
        safeNight === 1 || Boolean(milestone) ? 5 : 3,
        new Vec3(0, 0, 0),
        [],
        ['night_start', 'flag']
      );
    }

    this.counterHUD.update(0);
    this.bridge?.onNightStarted?.(safeNight, this.currentState.atmosphere);
  }

  /** به‌روزرسانی فوق‌سریع (< ۱ میلی‌ثانیه) چرخه شب، جو، رویدادها، شهر و ذخیره خودکار ۶۰ ثانیه‌ای */
  public update(dt: number): void {
    if (!this.initialized) return;
    this.transition.update(dt);
    this.notification.update(dt);

    if (!this.nightActive || this.endingInProgress || this.summaryUI.isVisible()) {
      return;
    }

    const nightNum = this.counter.getCurrent();
    this.cycle.update(dt);
    this.atmosphere.update(dt, nightNum, this.cycle.getPhase());
    this.nightSystem.update(dt);
    this.cityState.update(dt);
    this.cityEvolution.update(dt, nightNum);

    // همگام‌سازی سبک وضعیت زنده از پل جهان هر ۰.۲۵ ثانیه برای حفظ کارایی < 1ms
    this.stateSyncTimer += dt;
    if (this.stateSyncTimer >= 0.25) {
      this.stateSyncTimer = 0;
      if (this.bridge) {
        this.currentState.crowdSize = this.bridge.getCrowdSize();
        this.currentState.morale = this.bridge.getMorale();
        this.currentState.flagStatus = this.bridge.getFlagStatus();
        this.currentState.playerPosition.copy(this.bridge.getPlayerPosition());
        this.currentState.playerState = this.bridge.getPlayerState();
      }
      this.currentState.activeEvents = this.nightSystem.getActiveEvents();
      this.currentState.atmosphere = this.atmosphere.getAtmosphereState();
      this.cityState.populationSystem.setActiveCrowd(this.currentState.crowdSize, nightNum);
      this.bridge?.onAtmosphereUpdated?.(this.currentState.atmosphere, nightNum);
    }

    this.currentState.update(dt);
    this.sounds.update(dt, this.currentState);
    this.counterHUD.update(dt);

    // ذخیره خودکار هر ۶۰ ثانیه
    this.autoSaveTimer += dt;
    if (this.autoSaveTimer >= NIGHT_CONFIG.MEMORY.AUTO_SAVE_INTERVAL) {
      this.autoSaveTimer = 0;
      this.cityMemory.tick(nightNum);
      this.eventLog.save();
      this.cityState.save();
    }

    if (this.cycle.isComplete()) {
      void this.endNight();
    }
  }

  /** پایان شب جاری، نمایش خلاصه شب، ذخیره و انتقال خودکار به شب بعد */
  public async endNight(): Promise<void> {
    if (!this.nightActive || this.endingInProgress) return;
    this.endingInProgress = true;
    this.nightActive = false;

    const currentNight = this.counter.getCurrent();
    const nightMemories = this.cityMemory.getMemoriesByNight(currentNight);
    const weatherList = this.cityState.weatherHistorySystem.getForNight(currentNight);
    const summary = this.nightSystem.endNight(
      this.currentState,
      this.eventLog,
      nightMemories,
      weatherList,
      this.playerActions
    );

    this.cityState.moodSystem.recordNightMood(currentNight, this.currentState.morale);
    this.cityMemory.save();
    this.eventLog.save();
    this.cityState.save();
    this.sounds.playEventSound('TRANSITION');

    await this.summaryUI.show(summary, false);

    const nextNight =
      currentNight < NIGHT_CONFIG.GENERAL.TOTAL_NIGHTS ? this.counter.increment() : currentNight;
    const transitionType = currentNight % 20 === 0 ? 'Sunrise' : 'FadeToBlack';
    this.transition.startTransition(transitionType, () => {
      this.startNight(nextNight, true);
    });
  }

  /** رد کردن شب جاری (پس از گذشت حداقل SKIP_NIGHT_DELAY ثانیه) با انتقال TimeLapse */
  public skipNight(): void {
    if (!this.nightActive || this.endingInProgress) return;
    if (this.cycle.elapsed < NIGHT_CONFIG.GENERAL.SKIP_NIGHT_DELAY) return;
    this.transition.startTransition('TimeLapse', () => {
      void this.endNight();
    });
  }

  /** نمایش گزارش لحظه‌ای خلاصه شب فعلی (کلید Tab + N) بدون پایان دادن به شب */
  public showNightSummaryPreview(): void {
    if (!this.initialized || this.summaryUI.isVisible()) return;
    const nightNum = this.counter.getCurrent();
    const preview = new NightSummary(nightNum);
    preview.generate(this.currentState, this.eventLog, {
      eventsCompleted: this.nightSystem.completedEvents.length,
      eventsTotal:
        this.nightSystem.completedEvents.length +
        this.nightSystem.activeEvents.length +
        this.nightSystem.getScheduledEvents().length,
      weatherHistory: this.cityState.weatherHistorySystem.getForNight(nightNum),
      playerActions: this.playerActions,
      memoriesCreated: this.cityMemory.getMemoriesByNight(nightNum).length,
    });
    void this.summaryUI.show(preview, true);
  }

  // --- متدهای ثبت خودکار رویدادها از سایر زیرسیستم‌های بازی (دیالوگ، مأموریت، جمعیت، آب‌وهوا) ---

  public recordDialogue(treeTitle: string, speakers: string[]): void {
    this.playerActions.push(`گفتگو با ${speakers.join(' و ')}`);
    const desc = `در شب ${this.counter.getCurrent()} با ${speakers.join('، ') || 'همراهان میدان'} گفتگو شد.`;
    this.addMemoryAndJournal('DIALOGUE', `گفتگو: ${treeTitle}`, desc, 3, this.bridge?.getPlayerPosition() ?? null, speakers, ['dialogue']);
  }

  public recordChoice(choiceText: string, speaker = ''): void {
    this.playerActions.push(`انتخاب: ${choiceText}`);
    const desc = `${speaker ? `${speaker} — ` : ''}${choiceText}`;
    this.addMemoryAndJournal('CHOICE', 'انتخاب سرنوشت‌ساز', desc, 4, this.bridge?.getPlayerPosition() ?? null, speaker ? [speaker] : [], ['choice', 'hope']);
  }

  public recordMission(title: string, completed: boolean): void {
    this.playerActions.push(completed ? `تکمیل مأموریت: ${title}` : `آغاز مأموریت: ${title}`);
    const head = completed ? `تکمیل مأموریت: ${title}` : `مأموریت جدید: ${title}`;
    const desc = completed ? `مأموریت «${title}» در شب ${this.counter.getCurrent()} با موفقیت انجام شد.` : `مأموریت «${title}» آغاز شد.`;
    this.addMemoryAndJournal('EVENT', head, desc, completed ? 4 : 2, this.bridge?.getPlayerPosition() ?? null, [], ['mission', completed ? 'hope' : 'active']);
  }

  public recordWeather(weather: WeatherType): void {
    const night = this.counter.getCurrent();
    this.currentState.weather = new WeatherState(weather);
    this.cityState.recordWeather(night, weather);
    if (weather !== 'CLEAR') {
      const imp = weather === 'STORM' || weather === 'BLIZZARD' ? 4 : 2;
      this.addMemoryAndJournal('WEATHER', `تغییر آب‌وهوا: ${weather}`, `در شب ${night} وضعیت جوی شهر به ${weather} تغییر کرد.`, imp, null, [], ['weather']);
    }
  }

  public recordCrowdEvent(label: string, position: Vec3): void {
    this.addMemoryAndJournal('EMOTION', label, `موج احساسی جمعیت در شب ${this.counter.getCurrent()}: ${label}`, 3, position, [], ['gathering', 'chant']);
  }

  // --- کنترل مودال‌ها و HUD فاز ۱۰ ---

  public setHudVisible(visible: boolean): void { if (visible) this.counterHUD.show(); else this.counterHUD.hide(); }
  public toggleCalendar(): void { const open = !this.timelineUI.isVisible(); this.closeAllModals(); if (open) this.timelineUI.show(); }
  public toggleJournal(): void { const open = !this.memoryJournalUI.isVisible(); this.closeAllModals(); if (open) this.memoryJournalUI.show(); }
  public toggleCityMap(): void { const open = !this.cityMapUI.isVisible(); this.closeAllModals(); if (open) this.cityMapUI.show(); }

  public closeAllModals(): void {
    this.calendarUI.hide(); this.timelineUI.hide(); this.journalUI.hide();
    this.memoryJournalUI.hide(); this.cityMapUI.hide();
  }

  public isAnyModalOpen(): boolean {
    return this.calendarUI.isVisible() || this.timelineUI.isVisible() || this.journalUI.isVisible()
      || this.memoryJournalUI.isVisible() || this.cityMapUI.isVisible() || this.summaryUI.isVisible();
  }

  public getCurrentNight(): number { return this.counter.getCurrent(); }
  public getNightProgress(): number { return this.cycle.getProgress(); }
  public getRemainingTime(): number { return this.cycle.getRemainingTime(); }
  public isNightActive(): boolean { return this.nightActive; }
  public getNightState(): NightState { return this.currentState; }

  public dispose(): void {
    this.cityMemory.dispose(); this.cityState.dispose(); this.cityEvolution.dispose();
    this.eventCalendar.dispose(); this.journalSystem.dispose(); this.calendarUI.dispose();
    this.timelineUI.dispose(); this.journalUI.dispose(); this.memoryJournalUI.dispose();
    this.cityMapUI.dispose(); this.counterHUD.dispose(); this.summaryUI.dispose();
    this.notification.dispose(); this.transition.dispose(); this.atmosphere.dispose();
    this.sounds.dispose(); this.nightActive = false; this.initialized = false;
  }

  private handleNightEventTriggered(ev: NightEvent): void {
    const night = this.counter.getCurrent();
    this.eventLog.addEntry({
      timestamp: Date.now(), night, type: ev.type, title: ev.title, description: ev.description,
      location: ev.location, importance: ev.importance, tags: [ev.type.toLowerCase()],
    });
    this.eventCalendar.addEvent(night, ev);
    this.cityState.recordEvent(ev);
    this.notification.showNotification(ev);

    const pos = ev.location ?? new Vec3(0, 0, 0);
    for (const eff of ev.effects) {
      if (eff.kind === 'morale') this.bridge?.onCrowdMoraleDelta?.(eff.value, pos);
      else if (eff.kind === 'destruction') {
        this.cityState.applyDestruction(pos, eff.value, ev.title, night);
        this.bridge?.onDestructionAdded?.(pos, eff.value);
      } else if (eff.kind === 'chant') this.bridge?.onCrowdEvent?.('CHANT_START');
    }

    if (ev.type === 'EXPLOSION') this.bridge?.onCrowdEvent?.('EXPLOSION');
    else if (ev.type === 'GATHERING') this.bridge?.onCrowdEvent?.('NEWS_GOOD');
    this.addMemoryAndJournal('EVENT', ev.title, ev.description, ev.importance, ev.location, [], [ev.type.toLowerCase()]);
  }

  private addMemoryAndJournal(
    category: MemoryCategoryId, title: string, description: string, importance: number,
    location: Vec3 | null, characters: string[], tags: string[]
  ): void {
    const night = this.counter.getCurrent();
    this.cityMemory.addMemory({ night, category, title, description, importance, location, characters, tags });
    const jMap: Readonly<Record<MemoryCategoryId, 'dialogue' | 'choice' | 'emotion' | 'location' | 'person' | 'weather' | 'event'>> = {
      EVENT: 'event', DIALOGUE: 'dialogue', CHOICE: 'choice', EMOTION: 'emotion',
      LOCATION: 'location', PERSON: 'person', OBJECT: 'event', WEATHER: 'weather',
    };
    this.journalSystem.addEntry({
      night, category: jMap[category], title, content: description, location, characters, mood: this.cityState.moodSystem.getLabel(),
    });
  }
}
