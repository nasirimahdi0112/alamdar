import type { NightCounter } from '@/night/NightCounter';
import type { NightCycle } from '@/night/NightCycle';

/**
 * شمارنده زیبای شب در گوشه بالا-وسط HUD (NightCounterHUD):
 * نمایش «شب ۱»، ساعت شبانه، نوار پیشرفت شب، انیمیشن تغییر شماره و نشان ویژه نقاط عطف
 */
export class NightCounterHUD {
  private readonly counter: NightCounter;
  private readonly cycle: NightCycle;
  private readonly root: HTMLDivElement;
  private readonly labelEl: HTMLDivElement;
  private readonly clockEl: HTMLDivElement;
  private readonly milestoneEl: HTMLDivElement;
  private readonly progressFillEl: HTMLDivElement;

  private lastNight = 1;
  private milestoneTimer = 0;

  public constructor(nightCounter: NightCounter, nightCycle: NightCycle, parent: HTMLElement = document.body) {
    this.counter = nightCounter;
    this.cycle = nightCycle;

    this.root = document.createElement('div');
    this.root.className = 'night-counter-hud hidden';
    this.root.setAttribute('dir', 'rtl');

    this.labelEl = document.createElement('div');
    this.labelEl.className = 'night-counter-title';
    this.labelEl.textContent = this.counter.getFormatted();

    this.clockEl = document.createElement('div');
    this.clockEl.className = 'night-counter-clock';
    this.clockEl.textContent = '۲۱:۰۰ · آغاز شب';

    const bar = document.createElement('div');
    bar.className = 'night-counter-bar';
    this.progressFillEl = document.createElement('div');
    this.progressFillEl.className = 'night-counter-bar-fill';
    bar.appendChild(this.progressFillEl);

    this.milestoneEl = document.createElement('div');
    this.milestoneEl.className = 'night-counter-milestone hidden';

    this.root.append(this.labelEl, this.clockEl, bar, this.milestoneEl);
    parent.appendChild(this.root);
  }

  public init(): void {
    this.lastNight = this.counter.getCurrent();
    this.update(0);
  }

  public update(dt = 0): void {
    const current = this.counter.getCurrent();
    if (current !== this.lastNight) {
      this.animateChange(this.lastNight, current);
      this.lastNight = current;
    }

    this.labelEl.textContent = this.counter.getFormatted();
    this.root.classList.toggle('is-milestone', this.counter.isMilestone(current));
    this.clockEl.textContent = `${this.cycle.getFormattedClock()} · ${this.cycle.getPhaseLabel()}`;
    this.progressFillEl.style.width = `${(this.cycle.getProgress() * 100).toFixed(1)}%`;

    if (this.milestoneTimer > 0) {
      this.milestoneTimer = Math.max(0, this.milestoneTimer - dt);
      if (this.milestoneTimer <= 0) {
        this.milestoneEl.classList.add('hidden');
      }
    }
  }

  public show(): void {
    this.root.classList.remove('hidden');
  }

  public hide(): void {
    this.root.classList.add('hidden');
  }

  /** انیمیشن تغییر شماره شب هنگام عبور به شب جدید */
  public animateChange(_oldNight: number, newNight: number): void {
    this.labelEl.classList.remove('night-counter-bump');
    void this.labelEl.offsetWidth;
    this.labelEl.classList.add('night-counter-bump');
    const milestone = this.counter.getMilestoneText(newNight);
    if (milestone) {
      this.showMilestone(milestone);
    }
  }

  public showMilestone(text: string): void {
    this.milestoneEl.textContent = `⭐ ${text}`;
    this.milestoneEl.classList.remove('hidden');
    this.milestoneTimer = 7.0;
  }

  public dispose(): void {
    this.root.remove();
  }
}
