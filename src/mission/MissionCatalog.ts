import { CHALLENGE_MISSIONS } from '@/mission/content/ChallengeMissions';
import { CHARACTER_CHAINS, CHARACTER_MISSIONS } from '@/mission/content/CharacterMissions';
import { COLLECTION_MISSIONS } from '@/mission/content/CollectionMissions';
import { CROWD_MISSIONS } from '@/mission/content/CrowdMissions';
import { EPISODE_MISSIONS } from '@/mission/content/EpisodeMissions';
import { CITY_LANDMARKS, EXPLORATION_MISSIONS } from '@/mission/content/ExplorationMissions';
import { HIDDEN_MISSIONS } from '@/mission/content/HiddenMissions';
import { CORE_CHAIN_MISSIONS, MAIN_CHAINS } from '@/mission/content/MainMissions';
import { SIDE_MISSIONS } from '@/mission/content/SideMissions';
import { Mission } from '@/mission/Mission';
import { MissionChain } from '@/mission/MissionChain';
import type { MissionSystem } from '@/mission/MissionSystem';
import { SideMission } from '@/mission/SideMission';
import type { MissionWorldFrame } from '@/mission/types';
import type { CompletionTracker } from '@/progression/CompletionTracker';

/** ثبت کاتالوگ کامل ۲۲۹+ مأموریت بازی و ۸ زنجیره اصلی/شخصیتی */
export function registerCoreMissionCatalog(system: MissionSystem): void {
  for (const cfg of CORE_CHAIN_MISSIONS) system.registerMission(new Mission(cfg));
  for (const cfg of SIDE_MISSIONS) system.registerMission(new SideMission(cfg));
  for (const cfg of CHARACTER_MISSIONS) system.registerMission(new SideMission(cfg));
  for (const cfg of CROWD_MISSIONS) system.registerMission(new Mission(cfg));
  for (const cfg of EXPLORATION_MISSIONS) system.registerMission(new Mission(cfg));
  for (const cfg of COLLECTION_MISSIONS) system.registerMission(new Mission(cfg));
  for (const cfg of CHALLENGE_MISSIONS) system.registerMission(new Mission(cfg));
  for (const cfg of HIDDEN_MISSIONS) system.registerMission(new Mission(cfg));
}

/** بارگذاری تدریجی مأموریت‌های یک اپیزود خاص */
export function registerEpisodeCatalog(system: MissionSystem, episode: number): void {
  for (const cfg of EPISODE_MISSIONS) {
    if (cfg.episode === episode && !system.getMission(cfg.id)) {
      system.registerMission(new Mission(cfg));
    }
  }
}

/** ساخت زنجیره‌های پرچم، جمعیت و شش شخصیت اصلی */
export function createMissionChains(completedMissions: ReadonlySet<string>): Map<string, MissionChain> {
  const chains = new Map<string, MissionChain>();
  for (const cfg of [...MAIN_CHAINS, ...CHARACTER_CHAINS]) {
    const chain = new MissionChain(cfg);
    chain.syncWithCompleted(completedMissions);
    chains.set(chain.id, chain);
  }
  return chains;
}

/** نگاشت اهداف کلکسیونی سراسری به شمارش زنده CompletionTracker */
export function resolveMasterCollectionProgress(targetEntity: string | null, comp: CompletionTracker): number | null {
  switch (targetEntity) {
    case 'MASTER_FLAGS': return comp.getFlagsCount();
    case 'MASTER_STORIES': return comp.getStoriesCount();
    case 'MASTER_LOCATIONS': return comp.getLocationsCount();
    case 'MASTER_NPCS': return comp.getNpcsCount();
    case 'MASTER_PHOTOS': return comp.getPhotosCount();
    default: return null;
  }
}

/** بررسی کشف مکان‌های جدید از ۳۰ نقطه مهم شهر هنگام حرکت بازیکن */
export function detectNewlyDiscoveredLandmarks(
  frame: MissionWorldFrame,
  comp: CompletionTracker
): Array<{ id: string; name: string; description: string }> {
  const found: Array<{ id: string; name: string; description: string }> = [];
  for (const lm of CITY_LANDMARKS) {
    if (comp.hasLocation(lm.id)) continue;
    if (Math.hypot(frame.playerPosition.x - lm.location[0], frame.playerPosition.z - lm.location[2]) <= 10) {
      comp.discoverLocation(lm.id);
      found.push({ id: lm.id, name: lm.name, description: lm.description });
    }
  }
  return found;
}

/** شناسایی مأموریت‌های مخفی واجد شرایط فعال‌سازی در لحظه */
export function findTriggeredHiddenMissions(system: MissionSystem, frame: MissionWorldFrame): Mission[] {
  const triggered: Mission[] = [];
  const distToPlaza = Math.hypot(frame.playerPosition.x, frame.playerPosition.z);

  const midnight = system.getMission('hidden_midnight');
  if (midnight && midnight.state.isLocked() && (frame.timeOfDay >= 23.2 || frame.timeOfDay <= 1.2) && distToPlaza <= 15) {
    triggered.push(midnight);
  }
  const rainVoice = system.getMission('hidden_rain_voice');
  if (rainVoice && rainVoice.state.isLocked() && frame.rainIntensity >= 0.6) {
    triggered.push(rainVoice);
  }
  const lastStanding = system.getMission('hidden_last_standing');
  if (
    lastStanding &&
    lastStanding.state.isLocked() &&
    frame.currentEpisode >= 8 &&
    frame.timeOfDay >= 2.0 &&
    frame.timeOfDay <= 5.5 &&
    distToPlaza <= 20
  ) {
    triggered.push(lastStanding);
  }
  const night201 = system.getMission('hidden_201_nights');
  if (
    night201 &&
    night201.state.isLocked() &&
    frame.currentEpisode >= 10 &&
    system.getMission('hidden_midnight')?.state.isCompleted() &&
    system.getMission('hidden_rain_voice')?.state.isCompleted() &&
    system.getMission('hidden_last_standing')?.state.isCompleted()
  ) {
    triggered.push(night201);
  }
  return triggered;
}
