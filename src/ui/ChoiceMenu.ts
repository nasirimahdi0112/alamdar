import type { DialogueChoice } from '@/dialogue/DialogueChoice';
import type { StoryStateSnapshot } from '@/narrative/types';

/**
 * منوی عمودی انتخاب‌های دیالوگ (حداکثر ۴ گزینه، انتخاب سریع با کلیدهای ۱ تا ۴ و نوار زمان برای انتخاب‌های زمانی)
 */
export class ChoiceMenu {
  private readonly container: HTMLDivElement;
  private readonly timerTrack: HTMLDivElement;
  private readonly timerFill: HTMLDivElement;
  private readonly listWrap: HTMLDivElement;

  private activeChoices: DialogueChoice[] = [];
  private onSelectCallback: ((index: number) => void) | null = null;
  private timerMax = 0;
  private timerRemaining = 0;
  private defaultChoiceIndex = 0;

  public constructor(parent: HTMLElement) {
    this.container = document.createElement('div');
    this.container.className = 'choice-menu-wrap';

    this.timerTrack = document.createElement('div');
    this.timerTrack.className = 'choice-timer-track';
    this.timerFill = document.createElement('div');
    this.timerFill.className = 'choice-timer-fill';
    this.timerTrack.appendChild(this.timerFill);

    this.listWrap = document.createElement('div');
    this.listWrap.style.display = 'flex';
    this.listWrap.style.flexDirection = 'column';
    this.listWrap.style.gap = '9px';

    this.container.appendChild(this.timerTrack);
    this.container.appendChild(this.listWrap);
    parent.appendChild(this.container);
  }

  public setOnSelect(cb: (index: number) => void): void {
    this.onSelectCallback = cb;
  }

  public showChoices(choices: DialogueChoice[], state?: StoryStateSnapshot): void {
    this.activeChoices = choices.slice(0, 4);
    this.listWrap.innerHTML = '';
    this.timerMax = 0;
    this.timerRemaining = 0;
    this.defaultChoiceIndex = 0;

    if (this.activeChoices.length === 0) {
      this.clear();
      return;
    }

    const persianNums = ['۱', '۲', '۳', '۴'];
    this.activeChoices.forEach((choice, index) => {
      if (choice.isDefault) this.defaultChoiceIndex = index;
      if (choice.timeLimit > this.timerMax) {
        this.timerMax = choice.timeLimit;
        this.timerRemaining = choice.timeLimit;
      }

      const selectable = state ? choice.isSelectable(state) : true;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.disabled = !selectable;

      const badge = document.createElement('span');
      badge.className = 'choice-key-badge';
      badge.textContent = persianNums[index] ?? String(index + 1);

      const label = document.createElement('span');
      label.className = 'choice-label-text';
      label.textContent = choice.getDisplayText(state);

      btn.appendChild(badge);
      btn.appendChild(label);

      if (choice.tooltip) {
        const tip = document.createElement('span');
        tip.className = 'choice-tooltip';
        tip.textContent = choice.tooltip;
        btn.appendChild(tip);
      }

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (selectable) {
          this.onSelectCallback?.(index);
        }
      });

      this.listWrap.appendChild(btn);
    });

    this.timerTrack.classList.toggle('visible', this.timerMax > 0);
    this.timerFill.style.width = '100%';
    this.container.classList.add('visible');
  }

  public clear(): void {
    this.activeChoices = [];
    this.listWrap.innerHTML = '';
    this.timerMax = 0;
    this.timerRemaining = 0;
    this.timerTrack.classList.remove('visible');
    this.container.classList.remove('visible');
  }

  public hasChoices(): boolean {
    return this.activeChoices.length > 0;
  }

  public update(dt: number): void {
    if (this.timerMax <= 0 || this.activeChoices.length === 0) return;
    this.timerRemaining -= dt;
    const pct = Math.max(0, (this.timerRemaining / this.timerMax) * 100);
    this.timerFill.style.width = `${pct}%`;
    if (this.timerRemaining <= 0) {
      this.timerMax = 0;
      this.onSelectCallback?.(this.defaultChoiceIndex);
    }
  }

  public dispose(): void {
    this.container.remove();
  }
}
