import { toPersianDigits } from '@/progression/StatTracker';
import type { ProgressionSnapshot } from '@/progression/types';

/**
 * نوار پیشرفت بازیکن در گوشه صفحه (سطح، امتیاز تجربه، درصد تکمیل و دستاوردها)
 */
export class ProgressionBar {
  private readonly root: HTMLDivElement;
  private readonly levelEl: HTMLSpanElement;
  private readonly xpTextEl: HTMLSpanElement;
  private readonly fillEl: HTMLDivElement;
  private readonly completionEl: HTMLSpanElement;
  private readonly achEl: HTMLSpanElement;

  public constructor(parent: HTMLElement, onClickOpenLog?: () => void) {
    this.root = document.createElement('div');
    this.root.className = 'progression-bar-widget';
    this.root.title = 'باز کردن ژورنال پیشرفت و دستاوردها (L)';

    const top = document.createElement('div');
    top.className = 'progression-bar-top';

    this.levelEl = document.createElement('span');
    this.levelEl.className = 'progression-level-badge';
    this.levelEl.textContent = 'سطح ۱';

    this.xpTextEl = document.createElement('span');
    this.xpTextEl.textContent = '۰ / ۱۰۰ XP';

    top.append(this.levelEl, this.xpTextEl);

    const track = document.createElement('div');
    track.className = 'mission-progress-track';
    this.fillEl = document.createElement('div');
    this.fillEl.className = 'mission-progress-fill';
    this.fillEl.style.width = '0%';
    track.appendChild(this.fillEl);

    const meta = document.createElement('div');
    meta.className = 'progression-bar-meta';

    this.completionEl = document.createElement('span');
    this.completionEl.textContent = 'تکمیل کل: ۰٪';

    this.achEl = document.createElement('span');
    this.achEl.textContent = 'دستاورد: ۰/۱۷';

    meta.append(this.completionEl, this.achEl);

    this.root.append(top, track, meta);
    if (onClickOpenLog) {
      this.root.addEventListener('click', onClickOpenLog);
    }

    parent.appendChild(this.root);
  }

  public update(snapshot: ProgressionSnapshot): void {
    this.levelEl.textContent = `سطح ${toPersianDigits(snapshot.level)}`;
    this.xpTextEl.textContent = `${toPersianDigits(snapshot.currentXP)} / ${toPersianDigits(snapshot.xpToNextLevel)} XP`;
    this.fillEl.style.width = `${Math.round(snapshot.levelProgress * 100)}%`;
    this.completionEl.textContent = `تکمیل کل: ${toPersianDigits(snapshot.completionPercent.toFixed(1))}٪`;
    this.achEl.textContent = `🏆 ${toPersianDigits(snapshot.unlockedAchievements)}/${toPersianDigits(snapshot.totalAchievements)}`;
  }

  public setVisible(visible: boolean): void {
    this.root.style.display = visible ? 'block' : 'none';
  }

  public dispose(): void {
    this.root.remove();
  }
}
