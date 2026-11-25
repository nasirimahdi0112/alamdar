import type { Mission } from '@/mission/Mission';
import { MissionLog, type MissionLogDataSource } from '@/mission/MissionLog';
import type { MissionReward } from '@/mission/MissionReward';
import type { MissionType } from '@/mission/types';
import type { Achievement } from '@/progression/AchievementSystem';
import type { ProgressionSnapshot } from '@/progression/types';
import { AchievementPopup } from '@/ui/AchievementPopup';
import type { MissionDetailCallbacks } from '@/ui/MissionDetailUI';
import { MissionHUD } from '@/ui/MissionHUD';
import { MissionListUI } from '@/ui/MissionListUI';
import { MissionMap } from '@/ui/MissionMap';
import { ProgressionBar } from '@/ui/ProgressionBar';
import { RewardPopup } from '@/ui/RewardPopup';
import type { WorldManager } from '@/world/WorldManager';

export interface MissionUIBindings {
  readonly getMissionsByType: (type: MissionType) => Mission[];
  readonly getAllMissions: () => Mission[];
  readonly detailCallbacks: MissionDetailCallbacks;
  readonly logDataSource: MissionLogDataSource;
  readonly worldManager: WorldManager | null;
}

/**
 * هماهنگ‌کننده یکپارچه تمام اجزای رابط کاربری سیستم مأموریت و پیشرفت
 */
export class MissionUI {
  public readonly hud: MissionHUD;
  public readonly listUI: MissionListUI;
  public readonly rewardPopup: RewardPopup;
  public readonly achievementPopup: AchievementPopup;
  public readonly progressionBar: ProgressionBar;
  public readonly missionMap: MissionMap;
  public readonly missionLog: MissionLog;

  private readonly getAllMissions: () => Mission[];
  private gameplayVisible = false;

  public constructor(parent: HTMLElement, bindings: MissionUIBindings) {
    this.getAllMissions = bindings.getAllMissions;

    this.hud = new MissionHUD(
      parent,
      () => this.openMissionList(),
      () => this.openMissionMap()
    );

    this.progressionBar = new ProgressionBar(parent, () => this.openMissionLog());

    this.missionMap = new MissionMap(parent, bindings.worldManager, (mission) => {
      this.listUI.show(mission);
    });

    this.listUI = new MissionListUI(parent, bindings.getMissionsByType, {
      ...bindings.detailCallbacks,
      onShowOnMap: (missionId) => {
        this.listUI.hide();
        this.missionMap.syncMarkers(this.getAllMissions());
        this.missionMap.focusOnMission(missionId);
      },
    });

    this.missionLog = new MissionLog(parent, bindings.logDataSource);
    this.rewardPopup = new RewardPopup(parent);
    this.achievementPopup = new AchievementPopup(parent);

    // در صفحه لودینگ و منوی شروع مخفی است تا زمان ورود به گیم‌پلی
    this.setGameplayVisible(false);
  }

  public setGameplayVisible(visible: boolean): void {
    this.gameplayVisible = visible;
    this.hud.setVisible(visible);
    this.progressionBar.setVisible(visible);
    if (!visible) {
      this.closeAllModals();
    }
  }

  public update(
    dt: number,
    activeMissions: readonly Mission[],
    snapshot: ProgressionSnapshot,
    playerX: number,
    playerZ: number
  ): void {
    if (!this.gameplayVisible) return;
    this.hud.update(activeMissions);
    this.progressionBar.update(snapshot);
    this.missionMap.setPlayerPosition(playerX, playerZ);
    if (this.missionMap.isVisible()) {
      this.missionMap.update(dt);
    }
  }

  public openMissionList(focus?: Mission | null): void {
    this.missionLog.hide();
    this.missionMap.hide();
    this.listUI.show(focus ?? null);
  }

  public toggleMissionList(): void {
    if (this.listUI.isVisible()) {
      this.listUI.hide();
    } else {
      this.openMissionList();
    }
  }

  public openMissionLog(): void {
    this.listUI.hide();
    this.missionMap.hide();
    this.missionLog.show();
  }

  public toggleMissionLog(): void {
    if (this.missionLog.isVisible()) {
      this.missionLog.hide();
    } else {
      this.openMissionLog();
    }
  }

  public openMissionMap(): void {
    this.listUI.hide();
    this.missionLog.hide();
    this.missionMap.syncMarkers(this.getAllMissions());
    this.missionMap.show();
  }

  public toggleMissionMap(): void {
    if (this.missionMap.isVisible()) {
      this.missionMap.hide();
    } else {
      this.openMissionMap();
    }
  }

  public toggleObjectiveTracker(): boolean {
    return this.hud.objectiveTracker.toggle();
  }

  public isAnyModalOpen(): boolean {
    return (
      this.listUI.isVisible() ||
      this.missionLog.isVisible() ||
      this.missionMap.isVisible() ||
      this.rewardPopup.isVisible()
    );
  }

  public closeAllModals(): void {
    this.listUI.hide();
    this.missionLog.hide();
    this.missionMap.hide();
    this.rewardPopup.hide();
  }

  public showRewardPopup(missionTitle: string, rewards: readonly MissionReward[], subtitle?: string): void {
    this.rewardPopup.show(missionTitle, rewards, subtitle);
  }

  public showAchievement(achievement: Achievement): void {
    this.achievementPopup.showAchievement(achievement);
  }

  public showNotice(icon: string, heading: string, title: string, description: string): void {
    this.achievementPopup.showNotice(icon, heading, title, description);
  }

  public dispose(): void {
    this.hud.dispose();
    this.listUI.dispose();
    this.rewardPopup.dispose();
    this.achievementPopup.dispose();
    this.progressionBar.dispose();
    this.missionMap.dispose();
    this.missionLog.dispose();
  }
}
