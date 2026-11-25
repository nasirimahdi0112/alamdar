import MISSION_CONFIG from '@/config/missionConfig';
import type { Mission } from '@/mission/Mission';
import type { MissionType } from '@/mission/types';
import { toPersianDigits } from '@/progression/StatTracker';
import { type MissionDetailCallbacks, MissionDetailUI } from '@/ui/MissionDetailUI';

const TAB_ORDER: readonly MissionType[] = ['MAIN', 'SIDE', 'DYNAMIC', 'CHALLENGE', 'COLLECTION', 'HIDDEN'];

/**
 * پنجره فهرست کامل مأموریت‌ها با ۶ تب تخصصی و پنل جزئیات زنده (کلید M)
 */
export class MissionListUI {
  private readonly root: HTMLDivElement;
  private readonly tabsEl: HTMLDivElement;
  private readonly listPane: HTMLDivElement;
  private readonly detailUI: MissionDetailUI;
  private readonly getMissionsByType: (type: MissionType) => Mission[];

  private visible = false;
  private activeTab: MissionType = 'MAIN';
  private selectedMissionId: string | null = null;

  public constructor(
    parent: HTMLElement,
    getMissionsByType: (type: MissionType) => Mission[],
    detailCallbacks: MissionDetailCallbacks
  ) {
    this.getMissionsByType = getMissionsByType;

    this.root = document.createElement('div');
    this.root.className = 'mission-modal-backdrop';
    this.root.style.display = 'none';

    const card = document.createElement('div');
    card.className = 'mission-modal-card';
    card.dir = 'rtl';

    const header = document.createElement('div');
    header.className = 'mission-modal-header';

    const title = document.createElement('h2');
    title.className = 'mission-modal-title';
    title.textContent = 'فهرست مأموریت‌ها (۲۰۰ شب حماسه)';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'mission-close-btn';
    closeBtn.textContent = '✕';
    closeBtn.title = 'بستن (M یا Esc)';
    closeBtn.addEventListener('click', () => this.hide());

    header.append(title, closeBtn);

    this.tabsEl = document.createElement('div');
    this.tabsEl.className = 'mission-tabs';
    for (const type of TAB_ORDER) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mission-tab-btn';
      btn.dataset.type = type;
      btn.textContent = MISSION_CONFIG.TYPES[type].name;
      btn.addEventListener('click', () => {
        this.activeTab = type;
        this.selectedMissionId = null;
        this.render();
      });
      this.tabsEl.appendChild(btn);
    }

    const layout = document.createElement('div');
    layout.className = 'mission-list-layout';

    this.listPane = document.createElement('div');
    this.listPane.className = 'mission-list-pane';

    const detailPane = document.createElement('div');
    detailPane.className = 'mission-detail-pane';
    this.detailUI = new MissionDetailUI(detailPane, {
      ...detailCallbacks,
      onStart: (id) => {
        detailCallbacks.onStart(id);
        this.render();
      },
      onAbandon: (id) => {
        detailCallbacks.onAbandon(id);
        this.render();
      },
    });

    layout.append(this.listPane, detailPane);
    card.append(header, this.tabsEl, layout);
    this.root.appendChild(card);

    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.hide();
    });

    parent.appendChild(this.root);
  }

  public show(focusMission?: Mission | null): void {
    if (focusMission) {
      this.activeTab = focusMission.type;
      this.selectedMissionId = focusMission.id;
    }
    this.visible = true;
    this.root.style.display = 'flex';
    this.render();
  }

  public hide(): void {
    this.visible = false;
    this.root.style.display = 'none';
  }

  public toggle(): void {
    if (this.visible) this.hide();
    else this.show();
  }

  public isVisible(): boolean {
    return this.visible;
  }

  public render(): void {
    if (!this.visible) return;

    this.tabsEl.querySelectorAll<HTMLButtonElement>('.mission-tab-btn').forEach((btn) => {
      const t = btn.dataset.type as MissionType;
      const list = this.getVisibleMissions(t);
      btn.textContent = `${MISSION_CONFIG.TYPES[t].name} (${toPersianDigits(list.length)})`;
      btn.classList.toggle('is-active', t === this.activeTab);
    });

    const missions = this.getVisibleMissions(this.activeTab);
    this.listPane.replaceChildren();

    if (missions.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'mission-empty-state';
      empty.textContent =
        this.activeTab === 'HIDDEN'
          ? 'هنوز مأموریت مخفی‌ای کشف نشده است؛ رازهای نیمه‌شب و باران را جستجو کنید.'
          : 'مأموریتی در این بخش یافت نشد.';
      this.listPane.appendChild(empty);
      this.detailUI.showMission(null);
      return;
    }

    let selected = missions.find((m) => m.id === this.selectedMissionId) ?? missions[0];
    this.selectedMissionId = selected.id;

    for (const mission of missions) {
      const item = document.createElement('div');
      item.className = `mission-card-item${mission.id === selected.id ? ' is-selected' : ''}`;

      const top = document.createElement('div');
      top.className = 'mission-card-top';

      const title = document.createElement('span');
      title.className = 'mission-card-title';
      title.style.color = MISSION_CONFIG.TYPES[mission.type].color;
      title.textContent = mission.title;

      const status = document.createElement('span');
      status.className = 'mission-status-badge';
      status.style.color = mission.state.getColor();
      status.textContent = mission.state.getLabel();

      top.append(title, status);

      const desc = document.createElement('div');
      desc.className = 'mission-card-desc';
      desc.textContent = mission.description;

      const rw = document.createElement('div');
      rw.className = 'mission-card-reward';
      rw.textContent = `جایزه: ${mission.getRewardSummary()} • پیشرفت: ${toPersianDigits(Math.round(mission.getProgress() * 100))}٪`;

      item.append(top, desc, rw);
      item.addEventListener('click', () => {
        this.selectedMissionId = mission.id;
        selected = mission;
        this.render();
      });

      this.listPane.appendChild(item);
    }

    this.detailUI.showMission(selected);
  }

  private getVisibleMissions(type: MissionType): Mission[] {
    const raw = this.getMissionsByType(type);
    const filtered =
      type === 'HIDDEN' ? raw.filter((m) => !m.state.isLocked()) : raw;

    // مرتب‌سازی هوشمند: فعال -> در دسترس -> قفل -> شکست -> تکمیل
    const rank = (m: Mission): number => {
      if (m.state.isActive()) return 0;
      if (m.state.isAvailable()) return 1;
      if (m.state.isFailed() || m.state.isAbandoned()) return 2;
      if (m.state.isLocked()) return 3;
      return 4;
    };

    return filtered.sort((a, b) => rank(a) - rank(b) || a.episode - b.episode);
  }

  public dispose(): void {
    this.root.remove();
  }
}
