// Exercise the real frame handlers and dialogue events across every main mission.
// World positions, crowds and elapsed time are simulated; this is not a visual playthrough.
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const storage = new Map();
globalThis.window = { localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) } };
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
try {
  const { NarrativeManager } = await vite.ssrLoadModule('/src/narrative/NarrativeManager.ts');
  const { MissionManager } = await vite.ssrLoadModule('/src/mission/MissionManager.ts');
  const { MissionSystem } = await vite.ssrLoadModule('/src/mission/MissionSystem.ts');
  const { registerCoreMissionCatalog, registerEpisodeCatalog, findTriggeredHiddenMissions } = await vite.ssrLoadModule('/src/mission/MissionCatalog.ts');
  const { STORY_CHARACTER_ANCHORS } = await vite.ssrLoadModule('/src/config/cityLandmarks.ts');
  const narrative = new NarrativeManager();
  await narrative.init();
  const manager = new MissionManager(undefined, narrative.storyState);
  await manager.progressionManager.init();
  manager.setDependencies({ bridge: { onMissionCompletedNarrative: (id, ep) => narrative.onMissionCompleted(id, ep) } });
  registerCoreMissionCatalog(manager.missionSystem);
  for (let ep = 1; ep <= 10; ep++) registerEpisodeCatalog(manager.missionSystem, ep);
  manager.rebuildMissionLists();
  manager.initialized = true;
  manager.ensureInitialMissionStarted();
  const frame = {
    dt: 1, playerPosition: { x: 0, y: 0, z: 0 }, playerMovingDistance: 0,
    isCarryingFlag: false, flagPosition: { x: 0, y: 0, z: 0 }, flagCarriedTime: 0,
    crowdCount: 600, crowdNearPlayer: 100, morale: 60, isChanting: false, chanterCount: 0,
    weatherType: 'CLEAR', rainIntensity: 0, isStorming: false, timeOfDay: 22, currentEpisode: 1,
  };
  const tick = (seconds = 1) => { frame.dt = seconds; manager.update(seconds, frame); };
  // Conditions must not advance just because time passes in the wrong place.
  const survive = manager.getMissionById('ep7_main_3').objectives[0];
  const protect = manager.getMissionById('ep8_main_2').objectives[0];
  const chant = manager.getMissionById('ep8_main_3').objectives[0];
  Object.assign(frame.playerPosition, { x: 1000, z: 1000 });
  frame.isChanting = true;
  assert.equal(manager.missionSystem.getObjectiveHandler('SURVIVE')(survive, frame), null);
  assert.equal(manager.missionSystem.getObjectiveHandler('CHANT')(chant, frame), null);
  Object.assign(frame.playerPosition, protect.location);
  assert.equal(manager.missionSystem.getObjectiveHandler('PROTECT')(protect, frame), null);
  frame.isChanting = false;
  for (let ep = 1; ep <= 10; ep++) {
    frame.currentEpisode = ep;
    for (let number = 1; number <= 3; number++) {
      const id = `ep${ep}_main_${number}`;
      const mission = manager.getMissionById(id);
      assert.equal(mission.state.getValue(), 'ACTIVE', `${id} must be active`);
      for (const obj of mission.objectives) {
        if (obj.isComplete()) continue;
        if (obj.location) Object.assign(frame.playerPosition, obj.location);
        if (obj.type === 'TALK_TO') {
          const anchor = STORY_CHARACTER_ANCHORS.find(a =>
            (obj.targetEntity === 'ANY_NPC' || !obj.targetEntity || a.charId === obj.targetEntity) &&
            (!obj.location || Math.hypot(a.position[0] - obj.location.x, a.position[2] - obj.location.z) <= obj.radius));
          assert.ok(anchor, `${id} needs an NPC at the objective location`);
          manager.onDialogueCompleted(anchor.dialogueTree, anchor.charId ? [anchor.charId] : [], {
            position: { x: anchor.position[0], z: anchor.position[2] }, type: anchor.type,
            isAnchoredStoryNpc: true, anchorDialogueTree: anchor.dialogueTree,
          });
        } else {
          frame.isCarryingFlag = ['CARRY_FLAG', 'COLLECT', 'PROTECT'].includes(obj.type);
          frame.isChanting = obj.type === 'CHANT' || obj.targetEntity === 'chant';
          for (let i = 0; i <= obj.targetValue + 1 && !obj.isComplete(); i++) tick();
        }
        assert.ok(obj.isComplete(), `${id}: ${obj.description} (${obj.type}) did not complete`);
      }
      assert.equal(mission.state.getValue(), 'COMPLETED', `${id} must complete`);
    }
    await new Promise(resolve => setTimeout(resolve, 20));
    assert.equal(narrative.getCurrentEpisode(), Math.min(ep + 1, 10));
    // Every transition must survive a save and reload.
    const reload = new NarrativeManager();
    await reload.init();
    assert.equal(reload.episodeManager.getCurrentEpisodeNumber(), Math.min(ep + 1, 10));
    const restoredMissions = new MissionSystem();
    restoredMissions.load();
    registerCoreMissionCatalog(restoredMissions);
    for (let restoredEp = 1; restoredEp <= 10; restoredEp++) registerEpisodeCatalog(restoredMissions, restoredEp);
    assert.equal(restoredMissions.getMission(`ep${ep}_main_3`).state.getValue(), 'COMPLETED');
    if (ep < 10) assert.equal(restoredMissions.getMission(`ep${ep + 1}_main_1`).state.getValue(), 'ACTIVE');
    console.log(`Episode ${ep}: all main objectives passed`);
  }
  assert.equal(narrative.getProgress(), 1);
  // The secret must not become available in earlier episodes even when all
  // three hidden prerequisites have already been completed.
  for (const id of ['hidden_midnight', 'hidden_rain_voice', 'hidden_last_standing']) {
    manager.getMissionById(id).state.forceSet('COMPLETED');
  }
  frame.currentEpisode = 8;
  assert.ok(!findTriggeredHiddenMissions(manager.missionSystem, frame).some(m => m.id === 'hidden_201_nights'));
  frame.currentEpisode = 10;
  assert.ok(findTriggeredHiddenMissions(manager.missionSystem, frame).some(m => m.id === 'hidden_201_nights'));
} finally { await vite.close(); }
