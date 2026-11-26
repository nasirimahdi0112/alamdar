import type { AudioManager } from '@/audio/AudioManager';
import type { CinematicManager } from '@/cinematic/CinematicManager';
import { saveSettings, type GameSettings } from '@/config/settings';
import { GameState } from '@/config/types';
import type { CrowdManager } from '@/crowd/CrowdManager';
import type { Flag } from '@/entities/Flag';
import type { Camera } from '@/renderer/Camera';
import type { UIManager } from '@/ui/UIManager';

export interface SettingsTargetSubsystems {
  readonly state: GameState;
  readonly audioManager: AudioManager;
  readonly camera: Camera;
  readonly ui: UIManager;
  readonly activeFlag: Flag | null;
  readonly cinematicManager: CinematicManager | null;
  readonly crowdManager: CrowdManager | null;
}

/**
 * اعمال هم‌زمان و زنده تنظیمات شخصی بازیکن روی تمام زیرسیستم‌های موتور (صدا، دوربین، پارچه، سینمایی، جمعیت و HUD)
 */
export function applySettingsToSubsystems(
  settings: GameSettings,
  targets: SettingsTargetSubsystems,
  persist: boolean
): void {
  const { audioManager, camera, ui, activeFlag, cinematicManager, crowdManager, state } = targets;

  // کانال‌های صوتی
  audioManager.setChannelVolume('master', settings.masterVolume);
  audioManager.setChannelVolume('music', settings.musicVolume);
  audioManager.setChannelVolume('ambient', settings.ambientVolume);
  audioManager.setChannelVolume('wind', settings.ambientVolume);
  audioManager.setChannelVolume('sfx', settings.sfxVolume);
  audioManager.setChannelVolume('crowd', settings.crowdVolume);
  audioManager.setMuted(settings.muted);
  audioManager.setState(settings.audioState);
  ui.updateAudioStatus(audioManager.getStatus());

  // دوربین و کنترل
  if (state !== GameState.CUTSCENE) {
    camera.fov = settings.cameraFov;
  }
  camera.smoothFactor = settings.cameraSmoothness;

  // کیفیت فیزیک پارچه پرچم
  if (activeFlag) {
    activeFlag.cloth.iterationCount = settings.clothIterations;
  }

  // جلوه‌های سینمایی و اندازه زیرنویس
  const fx = cinematicManager?.effectsManager;
  if (fx) {
    const setFx = (name: string, on: boolean): void => (on ? fx.enableEffect(name) : fx.disableEffect(name));
    setFx('filmGrain', settings.enableFilmGrain);
    setFx('vignette', settings.enableVignette);
    setFx('lensFlare', settings.enableLensFlare);
    setFx('dof', settings.enableDof);
    setFx('motionBlur', settings.enableMotionBlur);
  }
  cinematicManager?.ui.setSubtitleSize(settings.subtitleSize);

  // نمایش HUD و نقشه حرارتی جمعیت
  crowdManager?.setHeatmapVisible(settings.showCrowdHeatmap);
  ui.applyDisplaySettings(settings);

  if (persist) {
    saveSettings(settings);
  }
}
