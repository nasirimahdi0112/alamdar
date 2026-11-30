import assert from 'node:assert/strict';
import { createServer } from 'vite';

const storage = new Map();
globalThis.window = { localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) } };
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
try {
  const { NarrativeManager } = await vite.ssrLoadModule('/src/narrative/NarrativeManager.ts');
  const { MissionManager } = await vite.ssrLoadModule('/src/mission/MissionManager.ts');
  const { registerCoreMissionCatalog, registerEpisodeCatalog } = await vite.ssrLoadModule('/src/mission/MissionCatalog.ts');
  const narrative = new NarrativeManager();
  await narrative.init();
  const manager = new MissionManager(undefined, narrative.storyState);
  manager.setDependencies({ bridge: { onMissionCompletedNarrative: (id, ep) => narrative.onMissionCompleted(id, ep) } });
  registerCoreMissionCatalog(manager.missionSystem);
  for (let ep = 1; ep <= 10; ep++) registerEpisodeCatalog(manager.missionSystem, ep);
  manager.rebuildMissionLists();
  manager.ensureInitialMissionStarted();
  const first = manager.missionSystem.getMission('ep1_main_1');
  const talk = first.objectives.find(obj => obj.type === 'TALK_TO');
  manager.onDialogueCompleted('ep01_intro', ['SARA']);
  assert.equal(talk.isComplete(), false, 'story narration must not count as an NPC interaction');
  manager.onDialogueCompleted('npc_street_citizen', [], {
    position: { x: 0, z: 0 }, isAnchoredStoryNpc: false, type: 'sara', anchorDialogueTree: null,
  });
  assert.equal(talk.isComplete(), false, 'a conversation far from the target must not count');
  manager.onDialogueCompleted('npc_street_citizen', [], {
    position: { x: talk.location.x, z: talk.location.z }, isAnchoredStoryNpc: true,
    type: 'sara', anchorDialogueTree: 'npc_street_citizen',
  });
  assert.equal(talk.isComplete(), true, 'the correct local NPC interaction should count');
  for (let ep = 1; ep <= 10; ep++) {
    for (let i = 1; i <= 3; i++) {
      const id = `ep${ep}_main_${i}`;
      const mission = manager.missionSystem.getMission(id);
      assert.equal(mission.state.getValue(), 'ACTIVE', `${id} should start automatically`);
      if (id === 'ep2_main_1') {
        const objective = mission.objectives[0];
        const wrongNpc = { position: { x: objective.location.x, z: objective.location.z }, isAnchoredStoryNpc: true, type: 'sara', anchorDialogueTree: 'story_sara_main' };
        manager.onDialogueCompleted('story_sara_main', ['HAJREZA'], wrongNpc);
        assert.equal(objective.isComplete(), false, 'mentioning a character is not a conversation with them');
      }
      // Drive every objective through the same progress API used by the live world.
      for (const obj of mission.objectives) manager.trackObjective(id, obj.id, obj.targetValue);
      assert.equal(mission.state.getValue(), 'COMPLETED', `${id} should complete`);
      assert.equal(manager.startMission(id), false, 'non-repeatable missions cannot be restarted');
    }
    // startEpisode loads content asynchronously.
    await new Promise(resolve => setTimeout(resolve, 20));
    assert.equal(narrative.getCurrentEpisode(), Math.min(ep + 1, 10));
  }
  assert.equal(narrative.getProgress(), 1);
  const restored = new NarrativeManager();
  await restored.init();
  assert.equal(restored.episodeManager.getCurrentEpisodeNumber(), 10);
  assert.equal(restored.episodeManager.getCurrentEpisode()?.number, 10);
  const exploration = manager.missionSystem.getAllMissions().find(m => m.id.startsWith('exp_') && m.state.isAvailable());
  assert.ok(exploration);
  manager.completeMission(exploration.id);
  assert.equal(exploration.state.getValue(), 'COMPLETED');
  console.log('All 30 main missions, episode transitions, reload and landmark completion passed.');
} finally { await vite.close(); }
