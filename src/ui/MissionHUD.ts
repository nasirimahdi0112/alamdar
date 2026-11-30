import MISSION_CONFIG from '@/config/missionConfig';
import type { Mission } from '@/mission/Mission';
import type { MissionType } from '@/mission/types';
import { toPersianDigits } from '@/progression/StatTracker';
import { ObjectiveTracker } from '@/ui/ObjectiveTracker';

const TYPE_EMOJIS: Readonly<Record<MissionType, string>> = {
  MAIN: '⭐',
  SIDE: '🔵',
  DYNAMIC: '⚡',
  HIDDEN: '👁️',
  CHALLENGE: '🏆',
  COLLECTION: '📦',
};

/**
 * نمایشگر مأموریت فعال در گوشه بالا-چپ بازی با امکان چرخش بین مأموریت‌های فعال و باز کردن لیست کامل
 */
export class MissionHUD {
  private readonly root: HTMLDivElement;
  private readonly iconEl: HTMLSpanElement;
  private readonly titleEl: HTMLSpanElement;
  private readonly cycleBtn: HTMLButtonElement;
  private readonly timerEl: HTMLDivElement;
  private readonly progressFill: HTMLDivElement;
  public readonly objectiveTracker: ObjectiveTracker;

  private activeIndex = 0;
  private visible = true;

  public constructor(parent: HTMLElement, onOpenList: () => void, onOpenMap: () => void) {
    this.root = document.createElement('div');
    this.root.className = 'mission-hud';

    const header = document.createElement('div');
    header.className = 'mission-hud-header';

    const titleWrap = document.createElement('div');
    titleWrap.className = 'mission-hud-title-wrap';
    titleWrap.title = 'کلیک برای باز کردن لیست کامل مأموریت‌ها (L)';
    titleWrap.addEventListener('click', onOpenList);

    this.iconEl = document.createElement('span');
    this.iconEl.className = 'mission-type-icon';
    this.iconEl.textContent = '⭐';

    this.titleEl = document.createElement('span');
    this.titleEl.className = 'mission-hud-title';
    this.titleEl.textContent = 'در انتظار مأموریت...';

    titleWrap.append(this.iconEl, this.titleEl);

    const actions = document.createElement('div');
    actions.className = 'mission-hud-actions';

    this.cycleBtn = document.createElement('button');
    this.cycleBtn.type = 'button';
    this.cycleBtn.className = 'mission-hud-btn';
    this.cycleBtn.textContent = '⇄';
    this.cycleBtn.title = 'مأموریت فعال بعدی';
    this.cycleBtn.style.display = 'none';
    this.cycleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.activeIndex += 1;
    });

    const mapBtn = document.createElement('button');
    mapBtn.type = 'button';
    mapBtn.className = 'mission-hud-btn';
    mapBtn.textContent = 'نقشه';
    mapBtn.title = 'نقشه مأموریت‌ها (K)';
    mapBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      onOpenMap();
    });

    const listBtn = document.createElement('button');
    listBtn.type = 'button';
    listBtn.className = 'mission-hud-btn';
    listBtn.textContent = 'L';
    listBtn.title = 'لیست کامل مأموریت‌ها (L)';
    listBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      onOpenList();
    });

    actions.append(this.cycleBtn, mapBtn, listBtn);
    header.append(titleWrap, actions);

    this.timerEl = document.createElement('div');
    this.timerEl.className = 'mission-hud-timer';
    this.timerEl.style.display = 'none';

    const progressTrack = document.createElement('div');
    progressTrack.className = 'mission-progress-track';
    this.progressFill = document.createElement('div');
    this.progressFill.className = 'mission-progress-fill';
    this.progressFill.style.width = '0%';
    progressTrack.appendChild(this.progressFill);

    this.root.append(header, this.timerEl, progressTrack);
    this.objectiveTracker = new ObjectiveTracker(this.root);

    parent.appendChild(this.root);
  }

  public focusMission(missionId: string, activeMissions: readonly Mission[]): void {
    const idx = activeMissions.findIndex((m) => m.id === missionId);
    if (idx >= 0) {
      this.activeIndex = idx;
    }
  }

  public getFocusedMission(activeMissions: readonly Mission[]): Mission | null {
    if (activeMissions.length === 0) return null;
    return activeMissions[this.activeIndex % activeMissions.length] ?? null;
  }

  public update(activeMissions: readonly Mission[]): void {
    if (!this.visible) return;

    if (activeMissions.length === 0) {
      this.iconEl.textContent = '🧭';
      this.titleEl.textContent = 'مأموریت جدید انتخاب کنید (M)';
      this.titleEl.style.color = '#90caf9';
      this.cycleBtn.style.display = 'none';
      this.timerEl.style.display = 'none';
      this.progressFill.style.width = '0%';
      this.objectiveTracker.update(null);
      return;
    }

    const mission = activeMissions[this.activeIndex % activeMissions.length];
    const typeCfg = MISSION_CONFIG.TYPES[mission.type];

    this.iconEl.textContent = TYPE_EMOJIS[mission.type];
    this.iconEl.style.border = `1px solid ${typeCfg.color}`;
    this.titleEl.textContent = mission.title;
    this.titleEl.style.color = typeCfg.color;

    if (activeMissions.length > 1) {
      this.cycleBtn.style.display = 'inline-block';
      this.cycleBtn.textContent = `${toPersianDigits((this.activeIndex % activeMissions.length) + 1)}/${toPersianDigits(activeMissions.length)} ⇄`;
    } else {
      this.cycleBtn.style.display = 'none';
    }

    const remaining = mission.getRemainingTime();
    if (remaining !== null) {
      const mins = Math.floor(remaining / 60);
      const secs = Math.floor(remaining % 60);
      const pad = (n: number): string => (n < 10 ? `0${n}` : `${n}`);
      this.timerEl.style.display = 'block';
      this.timerEl.textContent = `⏱ زمان باقی‌مانده: ${toPersianDigits(`${pad(mins)}:${pad(secs)}`)}`;
      this.timerEl.classList.toggle('is-urgent', remaining <= 30);
    } else {
      this.timerEl.style.display = 'none';
    }

    this.progressFill.style.width = `${Math.round(mission.getProgress() * 100)}%`;
    this.objectiveTracker.update(mission);
  }

  public setVisible(visible: boolean): void {
    this.visible = visible;
    this.root.style.display = visible ? 'block' : 'none';
  }

  public dispose(): void {
    this.objectiveTracker.dispose();
    this.root.remove();
  }
}
