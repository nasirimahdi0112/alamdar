import MISSION_CONFIG from '@/config/missionConfig';
import type { Mission } from '@/mission/Mission';
import { SideMission } from '@/mission/SideMission';
import { toPersianDigits } from '@/progression/StatTracker';

export interface MissionDetailCallbacks {
  readonly onStart: (missionId: string) => void;
  readonly onTrack: (missionId: string) => void;
  readonly onAbandon: (missionId: string) => void;
  readonly onShowOnMap: (missionId: string) => void;
  readonly resolveMissionTitle: (missionId: string) => string;
}

/**
 * پنل جزئیات کامل یک مأموریت: عنوان، توصیف، اهداف، جوایز، پیش‌نیازها و دکمه‌های کنش
 */
export class MissionDetailUI {
  private readonly container: HTMLElement;
  private readonly callbacks: MissionDetailCallbacks;
  private currentMission: Mission | null = null;

  public constructor(container: HTMLElement, callbacks: MissionDetailCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.renderEmpty();
  }

  public showMission(mission: Mission | null): void {
    this.currentMission = mission;
    if (!mission) {
      this.renderEmpty();
      return;
    }

    const typeCfg = MISSION_CONFIG.TYPES[mission.type];
    this.container.replaceChildren();

    const header = document.createElement('div');
    header.className = 'mission-card-top';

    const title = document.createElement('h3');
    title.className = 'mission-detail-title';
    title.style.color = typeCfg.color;
    title.textContent = mission.title;

    const badge = document.createElement('span');
    badge.className = 'mission-status-badge';
    badge.style.color = mission.state.getColor();
    badge.textContent = `${typeCfg.name} • ${mission.state.getLabel()}`;

    header.append(title, badge);

    const meta = document.createElement('div');
    meta.className = 'mission-log-item-meta';
    meta.textContent = `اپیزود ${toPersianDigits(mission.episode)} | پیشرفت: ${toPersianDigits(Math.round(mission.getProgress() * 100))}٪`;

    const desc = document.createElement('p');
    desc.className = 'mission-detail-desc';
    desc.textContent = mission.description;

    this.container.append(header, meta, desc);

    if (mission instanceof SideMission) {
      const quote = document.createElement('div');
      quote.className = 'mission-log-item';
      quote.textContent = `«${mission.getGiverDialogue()}»`;
      this.container.appendChild(quote);
    }

    // لیست اهداف
    const objTitle = document.createElement('div');
    objTitle.className = 'mission-detail-section-title';
    objTitle.textContent = 'اهداف مأموریت:';
    this.container.appendChild(objTitle);

    const objWrap = document.createElement('div');
    objWrap.className = 'objective-tracker';
    for (const obj of mission.objectives) {
      const row = document.createElement('div');
      row.className = `objective-row${obj.isComplete() ? ' is-done' : ''}`;
      const top = document.createElement('div');
      top.className = 'objective-row-top';
      const lbl = document.createElement('span');
      lbl.className = 'objective-row-label';
      lbl.textContent = `${obj.isComplete() ? '✓ ' : '• '}${obj.description}`;
      const val = document.createElement('span');
      val.className = 'objective-row-val';
      val.textContent = obj.getProgressText();
      top.append(lbl, val);
      row.appendChild(top);
      objWrap.appendChild(row);
    }
    this.container.appendChild(objWrap);

    // لیست پاداش‌ها
    const rwTitle = document.createElement('div');
    rwTitle.className = 'mission-detail-section-title';
    rwTitle.textContent = 'جوایز:';
    this.container.appendChild(rwTitle);

    const rwWrap = document.createElement('div');
    rwWrap.className = 'reward-popup-list';
    for (const rw of mission.rewards) {
      const row = document.createElement('div');
      row.className = 'reward-popup-row';
      row.style.borderColor = rw.getRarityColor();
      const l = document.createElement('span');
      l.textContent = `${rw.getIcon()} ${rw.getDescription()}`;
      const r = document.createElement('span');
      r.style.color = rw.getRarityColor();
      r.textContent = rw.getRarityLabel();
      row.append(l, r);
      rwWrap.appendChild(row);
    }
    this.container.appendChild(rwWrap);

    // پیش‌نیازها در صورت قفل بودن
    if (mission.state.isLocked() && mission.prerequisites.length > 0) {
      const preTitle = document.createElement('div');
      preTitle.className = 'mission-detail-section-title';
      preTitle.textContent = 'پیش‌نیازها:';
      const preText = document.createElement('div');
      preText.className = 'mission-log-item';
      preText.textContent = mission.prerequisites
        .map((id) => this.callbacks.resolveMissionTitle(id))
        .join(' ، ');
      this.container.append(preTitle, preText);
    }

    // دکمه‌های کنش
    const actions = document.createElement('div');
    actions.className = 'mission-detail-actions';

    if (
      mission.state.isAvailable() ||
      mission.state.isFailed() ||
      mission.state.isAbandoned() ||
      (mission.state.isCompleted() && mission.isRepeatable)
    ) {
      const startBtn = document.createElement('button');
      startBtn.type = 'button';
      startBtn.className = 'mission-primary-btn';
      startBtn.textContent = mission.state.isFailed() ? 'تلاش مجدد' : 'شروع مأموریت';
      startBtn.addEventListener('click', () => this.callbacks.onStart(mission.id));
      actions.appendChild(startBtn);
    } else if (mission.state.isActive()) {
      const trackBtn = document.createElement('button');
      trackBtn.type = 'button';
      trackBtn.className = 'mission-primary-btn';
      trackBtn.textContent = 'نمایش در HUD';
      trackBtn.addEventListener('click', () => this.callbacks.onTrack(mission.id));
      actions.appendChild(trackBtn);

      if (mission.type === 'SIDE' && (!(mission instanceof SideMission) || mission.canAbandon)) {
        const abandonBtn = document.createElement('button');
        abandonBtn.type = 'button';
        abandonBtn.className = 'mission-secondary-btn';
        abandonBtn.textContent = 'رها کردن';
        abandonBtn.addEventListener('click', () => this.callbacks.onAbandon(mission.id));
        actions.appendChild(abandonBtn);
      }
    }

    if (mission.getPrimaryMarkerPosition()) {
      const mapBtn = document.createElement('button');
      mapBtn.type = 'button';
      mapBtn.className = 'mission-secondary-btn';
      mapBtn.textContent = 'نمایش روی نقشه';
      mapBtn.addEventListener('click', () => this.callbacks.onShowOnMap(mission.id));
      actions.appendChild(mapBtn);
    }

    this.container.appendChild(actions);
  }

  public refresh(): void {
    this.showMission(this.currentMission);
  }

  private renderEmpty(): void {
    this.container.replaceChildren();
    const empty = document.createElement('div');
    empty.className = 'mission-empty-state';
    empty.textContent = 'برای مشاهده جزئیات، اهداف و جوایز، یکی از مأموریت‌ها را انتخاب کنید.';
    this.container.appendChild(empty);
  }
}
