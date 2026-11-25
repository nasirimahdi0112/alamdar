import MISSION_CONFIG from '@/config/missionConfig';
import type { MissionHistoryEntry, MissionType } from '@/mission/types';
import type { Achievement } from '@/progression/AchievementSystem';
import type { CompletionBreakdown } from '@/progression/CompletionTracker';
import { toPersianDigits } from '@/progression/StatTracker';
import type { PlayerStats } from '@/progression/types';

export interface MissionLogDataSource {
  getHistory: () => MissionHistoryEntry[];
  getAchievements: () => Achievement[];
  getStats: () => PlayerStats;
  getFormattedStat: (key: string) => string;
  getCompletionBreakdown: () => CompletionBreakdown;
}

type LogTab = 'history' | 'achievements' | 'stats';

/**
 * ژورنال مأموریت‌ها، دستاوردها و آمار جامع بازیکن (کلید L)
 */
export class MissionLog {
  private readonly root: HTMLDivElement;
  private readonly bodyEl: HTMLDivElement;
  private readonly tabsEl: HTMLDivElement;
  private readonly dataSource: MissionLogDataSource;
  private visible = false;
  private activeTab: LogTab = 'history';
  private filterType: MissionType | 'ALL' = 'ALL';

  public constructor(parent: HTMLElement, dataSource: MissionLogDataSource) {
    this.dataSource = dataSource;

    this.root = document.createElement('div');
    this.root.className = 'mission-modal-backdrop mission-log-modal';
    this.root.style.display = 'none';

    const card = document.createElement('div');
    card.className = 'mission-modal-card mission-log-card';
    card.dir = 'rtl';

    const header = document.createElement('div');
    header.className = 'mission-modal-header';

    const title = document.createElement('h2');
    title.className = 'mission-modal-title';
    title.textContent = 'ژورنال مأموریت‌ها و دستاوردها';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'mission-close-btn';
    closeBtn.textContent = '✕';
    closeBtn.title = 'بستن (L یا Esc)';
    closeBtn.addEventListener('click', () => this.hide());

    header.append(title, closeBtn);

    this.tabsEl = document.createElement('div');
    this.tabsEl.className = 'mission-tabs';

    const tabDefs: Array<{ id: LogTab; label: string }> = [
      { id: 'history', label: 'تاریخچه مأموریت‌ها' },
      { id: 'achievements', label: 'دستاوردها' },
      { id: 'stats', label: 'آمار و تکمیل کل' },
    ];

    for (const tab of tabDefs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mission-tab-btn';
      btn.dataset.tab = tab.id;
      btn.textContent = tab.label;
      btn.addEventListener('click', () => {
        this.activeTab = tab.id;
        this.render();
      });
      this.tabsEl.appendChild(btn);
    }

    this.bodyEl = document.createElement('div');
    this.bodyEl.className = 'mission-log-body';

    card.append(header, this.tabsEl, this.bodyEl);
    this.root.appendChild(card);
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.hide();
    });

    parent.appendChild(this.root);
  }

  public show(): void {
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
      btn.classList.toggle('is-active', btn.dataset.tab === this.activeTab);
    });

    this.bodyEl.replaceChildren();

    if (this.activeTab === 'history') {
      this.renderHistoryTab();
    } else if (this.activeTab === 'achievements') {
      this.renderAchievementsTab();
    } else {
      this.renderStatsTab();
    }
  }

  private renderHistoryTab(): void {
    const filterRow = document.createElement('div');
    filterRow.className = 'mission-filter-row';

    const filters: Array<{ key: MissionType | 'ALL'; label: string }> = [
      { key: 'ALL', label: 'همه' },
      { key: 'MAIN', label: 'اصلی' },
      { key: 'SIDE', label: 'فرعی' },
      { key: 'DYNAMIC', label: 'پویا' },
      { key: 'CHALLENGE', label: 'چالشی' },
      { key: 'COLLECTION', label: 'جمع‌آوری' },
      { key: 'HIDDEN', label: 'مخفی' },
    ];

    for (const f of filters) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mission-filter-btn${this.filterType === f.key ? ' is-active' : ''}`;
      btn.textContent = f.label;
      btn.addEventListener('click', () => {
        this.filterType = f.key;
        this.render();
      });
      filterRow.appendChild(btn);
    }

    this.bodyEl.appendChild(filterRow);

    const history = this.dataSource
      .getHistory()
      .filter((entry) => this.filterType === 'ALL' || entry.type === this.filterType);

    if (history.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'mission-empty-state';
      empty.textContent = 'هنوز هیچ مأموریتی در این دسته ثبت نشده است.';
      this.bodyEl.appendChild(empty);
      return;
    }

    const list = document.createElement('div');
    list.className = 'mission-log-list';
    for (const item of history) {
      const row = document.createElement('div');
      row.className = 'mission-log-item';

      const typeCfg = MISSION_CONFIG.TYPES[item.type];
      const statusText =
        item.status === 'COMPLETED' ? 'تکمیل‌شده' : item.status === 'FAILED' ? 'شکست‌خورده' : 'رهاشده';
      const statusClass =
        item.status === 'COMPLETED' ? 'status-done' : item.status === 'FAILED' ? 'status-fail' : 'status-abandoned';

      const dateStr = toPersianDigits(
        new Date(item.timestamp).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })
      );

      const top = document.createElement('div');
      top.className = 'mission-log-item-top';

      const titleEl = document.createElement('span');
      titleEl.className = 'mission-log-item-title';
      titleEl.style.color = typeCfg.color;
      titleEl.textContent = `${item.title} (${typeCfg.name})`;

      const statusEl = document.createElement('span');
      statusEl.className = `mission-status-badge ${statusClass}`;
      statusEl.textContent = statusText;

      top.append(titleEl, statusEl);

      const meta = document.createElement('div');
      meta.className = 'mission-log-item-meta';
      meta.textContent = `زمان: ${dateStr} | تجربه کسب‌شده: ${toPersianDigits(item.xpEarned)} XP${item.note ? ` | ${item.note}` : ''}`;

      row.append(top, meta);
      list.appendChild(row);
    }

    this.bodyEl.appendChild(list);
  }

  private renderAchievementsTab(): void {
    const achievements = this.dataSource.getAchievements();
    const unlockedCount = achievements.filter((a) => a.isUnlocked).length;

    const summary = document.createElement('div');
    summary.className = 'mission-log-summary';
    summary.textContent = `دستاوردهای بازشده: ${toPersianDigits(unlockedCount)} از ${toPersianDigits(achievements.length)}`;
    this.bodyEl.appendChild(summary);

    const grid = document.createElement('div');
    grid.className = 'mission-achievements-grid';

    for (const ach of achievements) {
      const card = document.createElement('div');
      card.className = `mission-ach-card${ach.isUnlocked ? ' is-unlocked' : ' is-locked'}`;

      const icon = document.createElement('div');
      icon.className = 'mission-ach-icon';
      icon.textContent = ach.isSecret && !ach.isUnlocked ? '❓' : ach.icon;

      const info = document.createElement('div');
      info.className = 'mission-ach-info';

      const name = document.createElement('div');
      name.className = 'mission-ach-name';
      name.textContent = ach.isSecret && !ach.isUnlocked ? 'دستاورد مخفی' : ach.name;

      const desc = document.createElement('div');
      desc.className = 'mission-ach-desc';
      desc.textContent = ach.isSecret && !ach.isUnlocked ? 'با کشف رازهای شب باز می‌شود' : ach.description;

      const prog = document.createElement('div');
      prog.className = 'mission-ach-prog';
      prog.textContent = ach.isUnlocked
        ? `باز شده ✓ (${ach.reward.description})`
        : `${toPersianDigits(Math.floor(ach.progress))} از ${toPersianDigits(ach.targetProgress)}`;

      info.append(name, desc, prog);
      card.append(icon, info);
      grid.appendChild(card);
    }

    this.bodyEl.appendChild(grid);
  }

  private renderStatsTab(): void {
    const br = this.dataSource.getCompletionBreakdown();
    const completionBox = document.createElement('div');
    completionBox.className = 'mission-completion-box';
    completionBox.innerHTML = `
      <div class="mission-completion-header">
        <span>درصد تکمیل کل بازی</span>
        <strong>${toPersianDigits(br.overallPercent.toFixed(1))}٪</strong>
      </div>
      <div class="mission-progress-track">
        <div class="mission-progress-fill" style="width:${Math.min(100, br.overallPercent)}%"></div>
      </div>
      <div class="mission-completion-chips">
        <span>مأموریت‌ها: ${toPersianDigits(br.missionsCompleted)}/${toPersianDigits(br.missionsTotal)}</span>
        <span>پرچم‌ها: ${toPersianDigits(br.flags)}/${toPersianDigits(br.flagsTotal)}</span>
        <span>داستان‌ها: ${toPersianDigits(br.stories)}/${toPersianDigits(br.storiesTotal)}</span>
        <span>مکان‌ها: ${toPersianDigits(br.locations)}/${toPersianDigits(br.locationsTotal)}</span>
        <span>شخصیت‌ها: ${toPersianDigits(br.npcs)}/${toPersianDigits(br.npcsTotal)}</span>
        <span>عکس‌ها: ${toPersianDigits(br.photos)}/${toPersianDigits(br.photosTotal)}</span>
      </div>
    `;
    this.bodyEl.appendChild(completionBox);

    const statRows: Array<{ key: string; label: string }> = [
      { key: 'nightsPlayed', label: 'تعداد شب‌های بازی' },
      { key: 'distanceWalked', label: 'مسافت طی‌شده' },
      { key: 'flagsCarried', label: 'دفعات حمل پرچم' },
      { key: 'crowdGathered', label: 'بیشترین جمعیت جمع‌شده' },
      { key: 'chantsStarted', label: 'تعداد شعارهای آغازشده' },
      { key: 'dialoguesCompleted', label: 'گفتگوهای تکمیل‌شده' },
      { key: 'choicesMade', label: 'انتخاب‌های ثبت‌شده' },
      { key: 'missionsCompleted', label: 'مأموریت‌های تکمیل‌شده' },
      { key: 'missionsFailed', label: 'مأموریت‌های شکست‌خورده' },
      { key: 'achievementsUnlocked', label: 'دستاوردهای بازشده' },
      { key: 'playTimeSeconds', label: 'کل زمان بازی' },
      { key: 'rainCount', label: 'تعداد بارندگی‌ها' },
      { key: 'stormCount', label: 'تعداد طوفان‌ها' },
      { key: 'lightningCount', label: 'تعداد رعد و برق‌ها' },
    ];

    const grid = document.createElement('div');
    grid.className = 'mission-stats-grid';
    for (const row of statRows) {
      const el = document.createElement('div');
      el.className = 'mission-stat-row';
      const lbl = document.createElement('span');
      lbl.textContent = row.label;
      const val = document.createElement('strong');
      val.textContent = this.dataSource.getFormattedStat(row.key);
      el.append(lbl, val);
      grid.appendChild(el);
    }

    this.bodyEl.appendChild(grid);
  }

  public dispose(): void {
    this.root.remove();
  }
}
