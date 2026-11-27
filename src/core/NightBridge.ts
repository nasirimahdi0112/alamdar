import type { Flag } from '@/entities/Flag';
import { Vec3 } from '@/math/Vec3';
import type { FlagStatus, NightWorldBridge } from '@/night/types';
import type { Engine } from './Engine';

/**
 * پل یکپارچه‌سازی سیستم ۲۰۰ شب (NightManager) با جهان شهری، جمعیت، آب‌وهوا، پرچم و شخصیت فعال
 */
export function createNightWorldBridge(engine: Engine, getActiveFlag: () => Flag | null): NightWorldBridge {
  return {
    getCrowdSize: () => engine.crowdManager?.getCrowdCount() ?? 140,
    getMorale: () => engine.crowdManager?.getAverageMorale() ?? 62,
    getFlagStatus: (): FlagStatus => {
      const flag = getActiveFlag();
      const player = engine.characterManager?.playerCharacter;
      if (flag?.isBeingCarried() || player?.isCarryingFlag) return 'CARRIED';
      if ((engine.crowdManager?.getCrowdNearPosition(flag?.getBasePosition() ?? new Vec3(0, 0, 0), 14) ?? 0) > 15) {
        return 'GUARDED';
      }
      return 'RAISED';
    },
    getPlayerPosition: () => engine.characterManager?.playerCharacter?.position.clone() ?? engine.camera.position.clone(),
    getPlayerState: () => {
      const player = engine.characterManager?.playerCharacter;
      if (!player) return 'idle';
      if (player.isCarryingFlag) return 'carrying_flag';
      return Math.hypot(player.velocity.x, player.velocity.z) > 1.2 ? 'moving' : 'standing';
    },
    getWeatherType: () => engine.weatherManager?.getCurrentWeather().type ?? 'CLEAR',
    onCrowdMoraleDelta: (delta: number, pos: Vec3) => {
      if (delta >= 0) engine.crowdManager?.morale.boostMorale(delta, 110, pos);
      else engine.crowdManager?.morale.reduceMorale(Math.abs(delta), 110, pos);
    },
    onCrowdEvent: (eventName: string) => {
      engine.crowdManager?.triggerCrowdEvent(eventName);
    },
    onNightStarted: (_nightNumber, atmosphere) => {
      engine.worldManager?.applyNightAtmosphere(atmosphere);
      engine.audioManager.playNightTransitionCue();
    },
    onAtmosphereUpdated: (atmosphere) => {
      engine.worldManager?.applyNightAtmosphere(atmosphere);
    },
    onDestructionAdded: (location: Vec3, level: number) => {
      engine.worldManager?.applyCityDestruction(location, level);
    },
  };
}

/**
 * به‌روزرسانی فریم مأموریت‌ها با جمع‌آوری وضعیت بازیکن، پرچم، جمعیت و آب‌وهوا
 */
export function updateEngineMissionFrame(
  engine: Engine,
  dt: number,
  activeFlag: Flag | null,
  lastPlayerPos: Vec3 | null
): Vec3 | null {
  if (!engine.missionManager) return lastPlayerPos;
  const player = engine.characterManager?.playerCharacter;
  const pos = player ? player.position : engine.camera.position;
  const moved = lastPlayerPos ? Math.hypot(pos.x - lastPlayerPos.x, pos.z - lastPlayerPos.z) : 0;
  const crowdHud = engine.crowdManager?.getHudSnapshot();
  const weather = engine.weatherManager?.getCurrentWeather();
  const liveHour = engine.nightManager?.cycle.getCurrentTime() ?? engine.narrativeManager?.getStoryState().timeOfDay ?? 22.5;
  if (engine.narrativeManager) engine.narrativeManager.getStoryState().timeOfDay = liveHour;
  engine.cinematicManager?.checkProximityTriggers(pos);

  engine.missionManager.update(dt, {
    dt,
    playerPosition: pos,
    playerMovingDistance: moved,
    isCarryingFlag: Boolean(activeFlag?.isBeingCarried() || player?.isCarryingFlag),
    flagPosition: activeFlag ? activeFlag.getBasePosition() : pos,
    flagCarriedTime: activeFlag?.getCarriedDuration() ?? 0,
    crowdCount: crowdHud?.totalCount ?? 0,
    crowdNearPlayer: engine.crowdManager ? engine.crowdManager.getCrowdNearPosition(pos, 26) : 0,
    morale: crowdHud?.morale ?? 50,
    isChanting: crowdHud?.isChanting ?? false,
    chanterCount: crowdHud?.chanterCount ?? 0,
    weatherType: weather?.type ?? 'CLEAR',
    rainIntensity: weather?.rainIntensity ?? 0,
    isStorming: engine.weatherManager?.isStorming() ?? false,
    timeOfDay: liveHour,
    currentEpisode: engine.narrativeManager?.getCurrentEpisode() ?? 1,
  });
  return pos.clone();
}

/**
 * اجرای کات‌سین پایان اپیزود یا انتخاب پویا و پخش پایان‌بندی واقعی + تیتراژ پایانی پس از اپیزود ۱۰
 */
export function handleEpisodeCompleteCutscene(engine: Engine, ep: number): void {
  if (ep === 10) {
    engine.narrativeManager?.syncWorldMetrics();
    const endingId = engine.narrativeManager?.endingSystem.selectEnding() ?? 'ending_a';
    engine.narrativeManager?.save();
    engine.cinematicManager?.queueCutscene(endingId);
    engine.cinematicManager?.queueCutscene('outro_credits');
    return;
  }
  engine.cinematicManager?.queueCutscene(`ep${String(ep).padStart(2, '0')}_c3`);
}

/**
 * پاک‌سازی امن پیشرفت ذخیره‌شده بازی (داستان، مأموریت‌ها، ۲۰۰ شب، حافظه شهر) با حفظ تنظیمات صدا و گرافیک بازیکن
 */
export function resetSavedGameProgress(beforeUnloadHandler?: () => void): void {
  if (beforeUnloadHandler) {
    window.removeEventListener('beforeunload', beforeUnloadHandler);
  }
  try {
    const keep = new Set(['alamdar_settings_v1', 'alamdar_graphics_settings_v11']);
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith('alamdar_') && !keep.has(k)) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      window.localStorage.removeItem(k);
    }
  } catch {
    // بدون خطا در محیط‌های محدود
  }
  window.location.reload();
}

/**
 * جایگزینی عنصر بوم گرافیکی با نمونه تازه پس از عدم موفقیت WebGPU تا قفل کانتکست مرورگر مانع راه‌اندازی WebGL2 نشود
 */
export function replaceCanvasElement(oldCanvas: HTMLCanvasElement): HTMLCanvasElement {
  const fresh = document.createElement('canvas');
  fresh.id = oldCanvas.id;
  fresh.className = oldCanvas.className;
  fresh.width = oldCanvas.width;
  fresh.height = oldCanvas.height;
  const label = oldCanvas.getAttribute('aria-label');
  if (label) fresh.setAttribute('aria-label', label);
  oldCanvas.replaceWith(fresh);
  return fresh;
}
