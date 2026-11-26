import type { AudioStatusSnapshot } from '@/audio/types';
import type { CharacterHudSnapshot } from '@/character/types';
import type { GameSettings } from '@/config/settings';
import type { GraphicsBackend } from '@/config/types';
import type { CrowdHudSnapshot, DensityMap } from '@/crowd/types';
import { AudioVisualizer } from './AudioVisualizer';
import { CharacterHUD } from './CharacterHUD';
import { CrowdCounter } from './CrowdCounter';
import { HelpGuideMenu } from './HelpGuideMenu';
import { HUD } from './HUD';
import { LoadingScreen } from './LoadingScreen';
import { MoraleMeter } from './MoraleMeter';
import { SettingsMenu } from './SettingsMenu';

/**
 * مدیر لایه‌های رابط کاربری شامل صفحه بارگذاری، HUD، بنر فعال‌سازی صدا و ویژوالایزر
 */
export class UIManager {
  public readonly loadingScreen: LoadingScreen;
  public readonly hud: HUD;
  public readonly characterHud: CharacterHUD;
  public readonly crowdCounter: CrowdCounter;
  public readonly moraleMeter: MoraleMeter;
  public readonly audioVisualizer: AudioVisualizer;
  public readonly settingsMenu: SettingsMenu;
  public readonly helpGuideMenu: HelpGuideMenu;

  private readonly overlayRoot: HTMLElement;
  private audioPromptButton: HTMLButtonElement | null = null;
  private errorElement: HTMLDivElement | null = null;
  private hudVisible = false;
  private visualizerEnabled = true;

  public constructor() {
    const overlay = document.getElementById('ui-overlay');
    if (!overlay) {
      throw new Error('عنصر #ui-overlay در صفحه یافت نشد.');
    }

    this.overlayRoot = overlay;
    this.loadingScreen = new LoadingScreen();
    this.hud = new HUD(this.overlayRoot);
    this.characterHud = new CharacterHUD(this.overlayRoot);
    this.crowdCounter = new CrowdCounter(this.overlayRoot);
    this.moraleMeter = new MoraleMeter(this.overlayRoot);
    this.audioVisualizer = new AudioVisualizer(this.overlayRoot);
    this.settingsMenu = new SettingsMenu(document.body);
    this.helpGuideMenu = new HelpGuideMenu(document.body);

    this.hud.setVisible(false);
    this.characterHud.setVisible(false);
    this.crowdCounter.setVisible(false);
    this.moraleMeter.setVisible(false);
    this.audioVisualizer.setVisible(false);
  }

  /** نمایش لایه HUD هنگام شروع صحنه اصلی */
  public showHUD(): void {
    this.hudVisible = true;
    this.hud.setVisible(true);
    this.characterHud.setVisible(true);
    this.crowdCounter.setVisible(true);
    this.moraleMeter.setVisible(true);
    this.audioVisualizer.setVisible(this.visualizerEnabled);
  }

  /** پنهان کردن لایه HUD */
  public hideHUD(): void {
    this.hudVisible = false;
    this.hud.setVisible(false);
    this.characterHud.setVisible(false);
    this.crowdCounter.setVisible(false);
    this.moraleMeter.setVisible(false);
    this.audioVisualizer.setVisible(false);
  }

  /** نمایش پیام «برای فعال‌سازی صدا کلیک کنید» پیش از اولین تعامل کاربر */
  public showAudioUnlockPrompt(onClick: () => void): void {
    if (this.audioPromptButton) {
      this.audioPromptButton.classList.remove('hidden');
      return;
    }

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'audio-unlock-prompt';
    btn.textContent = 'برای فعال‌سازی صدا کلیک کنید';
    btn.addEventListener('click', () => {
      onClick();
    });

    document.body.appendChild(btn);
    this.audioPromptButton = btn;
  }

  /** پنهان کردن پیام فعال‌سازی صدا پس از باز شدن قفل صوتی */
  public hideAudioUnlockPrompt(): void {
    if (!this.audioPromptButton) {
      return;
    }
    this.audioPromptButton.classList.add('hidden');
  }

  /** به‌روزرسانی وضعیت صوتی در HUD و مدیریت نمایش بنر فعال‌سازی */
  public updateAudioStatus(status: AudioStatusSnapshot): void {
    this.hud.setAudioStatus(status);
    if (status.unlocked || !status.supported) {
      this.hideAudioUnlockPrompt();
    }
  }

  /** ترسیم فریم جدید ویژوالایزر دایره‌ای صدا */
  public drawAudioVisualizer(analyserData: Uint8Array): void {
    this.audioVisualizer.draw(analyserData);
  }

  /** به‌روزرسانی نرخ فریم */
  public updateFps(fps: number, elapsedTime: number): void {
    this.hud.updateFps(fps, elapsedTime);
  }

  /** به‌روزرسانی نمایش شدت باد در HUD */
  public updateWindDisplay(strength: number): void {
    this.hud.setWindStrength(strength);
  }

  /** به‌روزرسانی نمایش وضعیت آب‌وهوا، دما و باد در HUD */
  public updateWeatherHUD(snapshot: import('@/weather/types').WeatherHudSnapshot): void {
    this.hud.setWeatherStatus(snapshot);
  }

  /** ثبت رندرر فعال در HUD */
  public setBackend(backend: GraphicsBackend): void {
    this.hud.setGraphicsBackend(backend);
  }

  /** به‌روزرسانی آمار ساختمان‌های شهر */
  public updateCityStats(total: number, visible: number): void {
    this.hud.setBuildingStats(total, visible);
  }

  /** به‌روزرسانی نمایش حالت دوربین */
  public updateCameraMode(mode: import('@/renderer/Camera').CameraMode): void {
    this.hud.setCameraMode(mode);
  }

  /** به‌روزرسانی قطب‌نما و مینی‌مپ زنده شهر (همراه با نقشه حرارتی جمعیت و نشانگرهای مأموریت) */
  public updateNavigation(
    playerPos: import('@/math/Vec3').Vec3,
    headingRad: number,
    cityData: import('@/world/types').CityData | null,
    elapsedTime: number,
    densityMap?: DensityMap | null,
    missionMarkers?: readonly import('@/mission/MissionManager').ActiveMapMarker[]
  ): void {
    this.hud.updateNavigation(playerPos, headingRad, cityData, elapsedTime, densityMap, missionMarkers);
  }

  /** نمایش پیام خطای کامل به زبان فارسی در صورت بروز مشکل گرافیکی یا راه‌اندازی */
  public showError(title: string, message: string, hint?: string): void {
    this.loadingScreen.hide();
    this.hideHUD();
    this.hideAudioUnlockPrompt();

    if (this.errorElement) {
      this.errorElement.remove();
    }

    const wrapper = document.createElement('div');
    wrapper.className = 'error-overlay';
    wrapper.setAttribute('role', 'alert');

    const card = document.createElement('div');
    card.className = 'error-card';

    const titleEl = document.createElement('h2');
    titleEl.className = 'error-title';
    titleEl.textContent = title;

    const msgEl = document.createElement('p');
    msgEl.className = 'error-message';
    msgEl.textContent = message;

    card.appendChild(titleEl);
    card.appendChild(msgEl);

    if (hint) {
      const hintEl = document.createElement('p');
      hintEl.className = 'error-hint';
      hintEl.textContent = hint;
      card.appendChild(hintEl);
    }

    wrapper.appendChild(card);
    document.body.appendChild(wrapper);
    this.errorElement = wrapper;
  }

  /** به‌روزرسانی نمایشگر کاراکتر، استامینا، پرچم و دیالوگ */
  public updateCharacterHUD(snapshot: CharacterHudSnapshot): void {
    this.characterHud.update(snapshot);
  }

  /** اتصال دکمه‌های ژورنال (J)، روابط (R) و اپیزود روی HUD */
  public bindNarrativeButtons(
    onJournal: () => void,
    onRelationships: () => void,
    onEpisodeClick: () => void
  ): void {
    this.hud.bindNarrativeButtons(onJournal, onRelationships, onEpisodeClick);
  }

  public bindMissionButtons(onMissions: () => void, onMissionMap: () => void): void {
    this.hud.bindMissionButtons(onMissions, onMissionMap);
  }

  public bindPhase10Buttons(onCalendar: () => void, onCityMap: () => void): void {
    this.hud.bindPhase10Buttons(onCalendar, onCityMap);
  }

  public bindSettingsButton(onSettings: () => void): void {
    this.hud.bindSettingsButton(onSettings);
  }

  public bindHelpButton(onHelp: () => void): void {
    this.hud.bindHelpButton(onHelp);
  }

  /** اعمال تنظیمات نمایش عناصر HUD و موج‌نگار صدا */
  public applyDisplaySettings(settings: GameSettings): void {
    this.visualizerEnabled = settings.showAudioVisualizer;
    this.hud.applyDisplaySettings(settings.showFps, settings.showMinimap, settings.showControlHints);
    this.audioVisualizer.setVisible(this.hudVisible && this.visualizerEnabled);
  }

  /** به‌روزرسانی نشان اپیزود فعال در HUD */
  public updateEpisodeBadge(episodeNum: number, title: string): void {
    this.hud.setEpisodeBadge(episodeNum, title);
  }

  /** به‌روزرسانی شمارنده جمعیت، نوار روحیه ملی، شعار فعال و رویدادها */
  public updateCrowdHUD(snapshot: CrowdHudSnapshot): void {
    this.crowdCounter.update(snapshot.totalCount, snapshot.visibleCount, snapshot.showHeatmap);
    this.moraleMeter.update(
      snapshot.morale,
      snapshot.moraleLevel,
      snapshot.isChanting,
      snapshot.chantText,
      snapshot.chanterCount,
      snapshot.activeEventLabel
    );
  }

  /** آزادسازی کامل عناصر UI */
  public dispose(): void {
    this.loadingScreen.dispose();
    this.hud.dispose();
    this.characterHud.dispose();
    this.crowdCounter.dispose();
    this.moraleMeter.dispose();
    this.audioVisualizer.dispose();
    this.settingsMenu.dispose();
    this.helpGuideMenu.dispose();
    if (this.audioPromptButton) {
      this.audioPromptButton.remove();
      this.audioPromptButton = null;
    }
    if (this.errorElement) {
      this.errorElement.remove();
      this.errorElement = null;
    }
  }
}
