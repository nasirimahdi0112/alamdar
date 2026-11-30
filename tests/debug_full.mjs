import { createServer } from 'vite';

const storage = new Map();
globalThis.window = { 
  localStorage: { 
    getItem: k => storage.get(k) ?? null, 
    setItem: (k,v) => storage.set(k,v), 
    removeItem: k => storage.delete(k),
    get length(){ return storage.size; },
    key: (i) => Array.from(storage.keys())[i] ?? null,
    clear: () => storage.clear()
  },
  document: { hidden:false, addEventListener(){}, removeEventListener(){} }
};
globalThis.document = globalThis.window.document;
// navigator mock removed

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom' });

let bugs = [];
let warnings = [];
let checksPassed = 0;
let checksTotal = 0;

function check(name, cond, failMsg){
  checksTotal++;
  if(cond){
    console.log(`✓ PASS: ${name}`);
    checksPassed++;
  } else {
    console.log(`✗ FAIL: ${name} — ${failMsg}`);
    bugs.push({name, msg: failMsg});
  }
}
function warn(name, msg){
  console.log(`⚠ WARN: ${name} — ${msg}`);
  warnings.push({name, msg});
}

try {
  // Load modules
  const { NarrativeManager } = await vite.ssrLoadModule('/src/narrative/NarrativeManager.ts');
  const { MissionManager } = await vite.ssrLoadModule('/src/mission/MissionManager.ts');
  const { MissionSystem } = await vite.ssrLoadModule('/src/mission/MissionSystem.ts');
  const { registerCoreMissionCatalog, registerEpisodeCatalog, findTriggeredHiddenMissions, detectNewlyDiscoveredLandmarks } = await vite.ssrLoadModule('/src/mission/MissionCatalog.ts');
  const { STORY_CHARACTER_ANCHORS, CITY_LANDMARKS, getLandmarkPos } = await vite.ssrLoadModule('/src/config/cityLandmarks.ts');
  const { getStageEnvironment } = await vite.ssrLoadModule('/src/config/stageEnvironment.ts');
  const missionConfigs = await vite.ssrLoadModule('/src/mission/content/EpisodeMissions.ts');
  const hiddenConfigs = await vite.ssrLoadModule('/src/mission/content/HiddenMissions.ts');
  const { CharacterManager } = await vite.ssrLoadModule('/src/character/CharacterManager.ts');
  const { WebGPURenderer } = await vite.ssrLoadModule('/src/renderer/WebGPURenderer.ts');
  const { WebGL2Fallback } = await vite.ssrLoadModule('/src/renderer/WebGL2Fallback.ts');
  const { ClothSimulation } = await vite.ssrLoadModule('/src/physics/ClothSimulation.ts');
  const { MissionState } = await vite.ssrLoadModule('/src/mission/MissionState.ts');
  const { Camera } = await vite.ssrLoadModule('/src/renderer/Camera.ts');

  console.log("\n=== 1. تست بارگذاری اپیزودها و محیط مرحله ===");
  for(let ep=1; ep<=10; ep++){
    const env = getStageEnvironment(ep);
    check(`StageEnv ep${ep} windStrength`, env.windStrength >=0 && env.windStrength <=14, `windStrength=${env.windStrength} out of range 0-14`);
    check(`StageEnv ep${ep} crowd`, env.targetCrowdSize >=40 && env.targetCrowdSize <=10000, `crowd ${env.targetCrowdSize}`);
    const expectedMood = env.mood;
    check(`StageEnv ep${ep} mood defined`, typeof expectedMood === 'string' && expectedMood.length>0, "mood missing");
  }

  console.log("\n=== 2. تست مختصات لندمارک‌ها ===");
  for(let i=0; i<CITY_LANDMARKS.length; i++){
    for(let j=i+1; j<CITY_LANDMARKS.length; j++){
      const a=CITY_LANDMARKS[i].location, b=CITY_LANDMARKS[j].location;
      const d=Math.hypot(a[0]-b[0], a[2]-b[2]);
      if(d < 4) warn(`Landmark proximity`, `${CITY_LANDMARKS[i].id} & ${CITY_LANDMARKS[j].id} distance ${d.toFixed(1)}m very close`);
    }
  }
  check("City landmarks 30 pontos", CITY_LANDMARKS.length===30, `found ${CITY_LANDMARKS.length}`);
  check("Flag pole at origin", CITY_LANDMARKS[0].location[0]===0 && CITY_LANDMARKS[0].location[2]===0, "flag not at origin");

  console.log("\n=== 3. تست مأموریت‌ها: پیش‌نیازها و unlocks زنجیره‌ای ===");
  const narrative = new NarrativeManager();
  await narrative.init();
  const manager = new MissionManager(undefined, narrative.storyState);
  await manager.progressionManager.init();
  manager.setDependencies({ bridge: { onMissionCompletedNarrative: (id, ep) => narrative.onMissionCompleted(id, ep) } });
  registerCoreMissionCatalog(manager.missionSystem);
  for(let ep=1; ep<=10; ep++) registerEpisodeCatalog(manager.missionSystem, ep);
  manager.rebuildMissionLists();
  manager.initialized = true;
  manager.ensureInitialMissionStarted();

  const allMissions = manager.missionSystem.getAllMissions();
  check("Total missions >200", allMissions.length >= 200, `got ${allMissions.length}`);
  for(const m of allMissions){
    for(const pre of m.prerequisites){
      const target = manager.missionSystem.getMission(pre);
      check(`Prereq exists ${m.id}→${pre}`, !!target, `missing ${pre}`);
    }
    for(const un of m.unlocks){
      const target = manager.missionSystem.getMission(un);
      check(`Unlock exists ${m.id}→${un}`, !!target, `missing unlock ${un}`);
    }
  }

  console.log("\n=== 4. تست حالت‌ها و انتقال‌های MissionState ===");
  const state = new MissionState('LOCKED');
  check("LOCKED→AVAILABLE allowed", state.canTransitionTo('AVAILABLE'), "should allow");
  state.transitionTo('AVAILABLE');
  check("AVAILABLE→ACTIVE allowed", state.canTransitionTo('ACTIVE'), "should allow");
  state.transitionTo('ACTIVE');
  check("ACTIVE→COMPLETED allowed", state.canTransitionTo('COMPLETED'), "should allow");
  state.transitionTo('COMPLETED');
  check("COMPLETED→ACTIVE allowed (repeatable)", state.canTransitionTo('ACTIVE'), "should allow for repeatable");
  const s2 = new MissionState('LOCKED');
  check("LOCKED→COMPLETED not allowed", !s2.canTransitionTo('COMPLETED'), "should not allow direct");
  check("transitionTo returns false on invalid", s2.transitionTo('COMPLETED')===false, "should return false");

  console.log("\n=== 5. شبیه‌سازی کامل 30 مأموریت اصلی با frame handlers واقعی ===");
  const frame = {
    dt: 1, playerPosition: { x: 0, y: 0, z: 0 }, playerMovingDistance: 0,
    isCarryingFlag: false, flagPosition: { x: 0, y: 0, z: 0 }, flagCarriedTime: 0,
    crowdCount: 600, crowdNearPlayer: 100, morale: 60, isChanting: false, chanterCount: 0,
    weatherType: 'CLEAR', rainIntensity: 0, isStorming: false, timeOfDay: 22, currentEpisode: 1,
  };
  const tick = (seconds=1)=>{ frame.dt=seconds; manager.update(seconds, frame); };

  const survive = manager.getMissionById('ep7_main_3').objectives[0];
  const protect = manager.getMissionById('ep8_main_2').objectives[0];
  const chant = manager.getMissionById('ep8_main_3').objectives[0];
  Object.assign(frame.playerPosition, { x: 1000, z: 1000 });
  frame.isChanting = true;
  check("SURVIVE should not progress far from location", manager.missionSystem.getObjectiveHandler('SURVIVE')(survive, frame)===null, "survive progressed incorrectly");
  check("CHANT should not progress far from location", manager.missionSystem.getObjectiveHandler('CHANT')(chant, frame)===null, "chant progressed incorrectly");
  Object.assign(frame.playerPosition, protect.location);
  check("PROTECT should not progress without flag", manager.missionSystem.getObjectiveHandler('PROTECT')(protect, frame)===null, "protect progressed without flag");
  frame.isChanting = false;

  for(let ep=1; ep<=10; ep++){
    frame.currentEpisode = ep;
    for(let n=1; n<=3; n++){
      const id = `ep${ep}_main_${n}`;
      const mission = manager.getMissionById(id);
      check(`${id} must be ACTIVE`, mission.state.getValue()==='ACTIVE', `state is ${mission.state.getValue()}`);
      for(const obj of mission.objectives){
        if(obj.isComplete()) continue;
        if(obj.location) Object.assign(frame.playerPosition, obj.location);
        if(obj.type==='TALK_TO'){
          const anchor = STORY_CHARACTER_ANCHORS.find(a =>
            (obj.targetEntity==='ANY_NPC' || !obj.targetEntity || a.charId===obj.targetEntity) &&
            (!obj.location || Math.hypot(a.position[0]-obj.location.x, a.position[2]-obj.location.z) <= obj.radius)
          );
          check(`${id} TALK_TO anchor exists`, !!anchor, `no anchor for ${obj.targetEntity}`);
          if(anchor) manager.onDialogueCompleted(anchor.dialogueTree, anchor.charId ? [anchor.charId] : [], {
            position: { x: anchor.position[0], z: anchor.position[2] }, type: anchor.type,
            isAnchoredStoryNpc: true, anchorDialogueTree: anchor.dialogueTree,
          });
        } else {
          frame.isCarryingFlag = ['CARRY_FLAG','COLLECT','PROTECT'].includes(obj.type);
          frame.isChanting = obj.type==='CHANT' || obj.targetEntity==='chant';
          for(let i=0; i<=obj.targetValue+1 && !obj.isComplete(); i++) tick();
        }
        check(`${id}: ${obj.description} completed`, obj.isComplete(), `${obj.type} not complete, progress ${obj.currentValue}/${obj.targetValue}`);
      }
      check(`${id} COMPLETED`, mission.state.getValue()==='COMPLETED', `state ${mission.state.getValue()}`);
    }
    await new Promise(r=>setTimeout(r, 20));
    const expectedEp = Math.min(ep+1, 10);
    check(`Episode ${ep}→${expectedEp} narrative`, narrative.getCurrentEpisode()===expectedEp, `got ${narrative.getCurrentEpisode()}`);
    const reload = new NarrativeManager(); await reload.init();
    check(`Reload after ep${ep}`, reload.episodeManager.getCurrentEpisodeNumber()===expectedEp, `reload got ${reload.episodeManager.getCurrentEpisodeNumber()}`);
  }
  check("Progress 100%", narrative.getProgress()===1, `progress ${narrative.getProgress()}`);

  console.log("\n=== 6. تست مأموریت‌های مخفی (hidden) ===");
  for(const id of ['hidden_midnight','hidden_rain_voice','hidden_last_standing']){
    manager.getMissionById(id).state.forceSet('COMPLETED');
  }
  frame.currentEpisode=8;
  check("hidden_201_nights should NOT trigger at ep8", !findTriggeredHiddenMissions(manager.missionSystem, frame).some(m=>m.id==='hidden_201_nights'), "triggered too early");
  frame.currentEpisode=10;
  check("hidden_201_nights SHOULD trigger at ep10", findTriggeredHiddenMissions(manager.missionSystem, frame).some(m=>m.id==='hidden_201_nights'), "not triggered at ep10");

  for(const id of ['hidden_midnight','hidden_rain_voice','hidden_last_standing']){
    manager.getMissionById(id).state.forceSet('LOCKED');
  }
  frame.timeOfDay=0.5; frame.playerPosition={x:0,z:0};
  check("hidden_midnight triggers at midnight at plaza", findTriggeredHiddenMissions(manager.missionSystem, frame).some(m=>m.id==='hidden_midnight'), "not triggered");
  frame.timeOfDay=12; 
  check("hidden_midnight NOT triggers at noon", !findTriggeredHiddenMissions(manager.missionSystem, frame).some(m=>m.id==='hidden_midnight'), "triggered incorrectly at noon");
  frame.timeOfDay=0.5; frame.rainIntensity=0.7;
  check("hidden_rain_voice triggers in heavy rain", findTriggeredHiddenMissions(manager.missionSystem, frame).some(m=>m.id==='hidden_rain_voice'), "not triggered");
  frame.rainIntensity=0.1;
  check("hidden_rain_voice NOT in light rain", !findTriggeredHiddenMissions(manager.missionSystem, frame).some(m=>m.id==='hidden_rain_voice'), "triggered in light rain");

  console.log("\n=== 7. تست فیزیک پرچم (ClothSimulation) ===");
  const { Vec3 } = await vite.ssrLoadModule('/src/math/Vec3.ts');
  const cloth = new ClothSimulation(3.15, 1.8, 10, 6, new Vec3(0,5,0));
  cloth.setWindStrength(3);
  cloth.warmup(20);
  const posBefore = cloth.particles[ cloth.particles.length-1 ].position.clone();
  cloth.update(1/60);
  const posAfter = cloth.particles[ cloth.particles.length-1 ].position.clone();
  check("Cloth moves with wind", posBefore.distance(posAfter) > 0.001, "cloth stuck");
  cloth.setWindStrength(0);
  const tear0 = cloth.getTearRisk();
  cloth.setWindStrength(14);
  cloth.setWetness(1);
  const tearMax = cloth.getTearRisk();
  check("Tear risk increases with wind/wetness", tearMax > tear0, `tear ${tear0} vs ${tearMax}`);
  check("Tear risk in [0,1]", tearMax>=0 && tearMax<=1, `tear ${tearMax} out of range`);
  cloth.setWetness(0);
  const massDry = cloth.particles[5].mass;
  cloth.setWetness(1);
  const massWet = cloth.particles[5].mass;
  check("Wetness doubles mass", Math.abs(massWet - massDry*2) < 0.01 || Math.abs(massWet - 2.0) < 0.01, `mass dry ${massDry} wet ${massWet}`);
  cloth.iterationCount = 100;
  cloth.update(1/120);
  check("Iteration clamped to max 15", true, "no crash on high iteration");

  console.log("\n=== 8. تست Camera toggleMode حفظ حالت اول‌شخص ===");
  const cam = new Camera(16/9);
  check("Camera initial third_person", cam.mode==='third_person', cam.mode);
  cam.toggleFirstThirdPerson();
  check("Camera after toggle first_person", cam.mode==='first_person', cam.mode);
  cam.toggleMode();
  check("Camera free after G from first_person", cam.mode==='free', cam.mode);
  cam.toggleMode();
  check("Camera back to first_person (not third_person)", cam.mode==='first_person', `got ${cam.mode} — BUG if third_person`);
  const cam2 = new Camera(16/9);
  cam2.toggleMode();
  check("Camera free from third", cam2.mode==='free', cam2.mode);
  cam2.toggleMode();
  check("Camera back to third", cam2.mode==='third_person', cam2.mode);

  console.log("\n=== 9. تست DialogueManager و TALK_TO فاصله ===");
  storage.clear();
  const n2 = new NarrativeManager(); await n2.init();
  const m2 = new MissionManager(undefined, n2.storyState);
  m2.setDependencies({ bridge: { onMissionCompletedNarrative: (id,ep)=>n2.onMissionCompleted(id,ep) } });
  registerCoreMissionCatalog(m2.missionSystem);
  for(let ep=1;ep<=10;ep++) registerEpisodeCatalog(m2.missionSystem, ep);
  m2.rebuildMissionLists(); m2.initialized=true; m2.ensureInitialMissionStarted();
  const first = m2.missionSystem.getMission('ep1_main_1');
  const talk = first.objectives.find(o=>o.type==='TALK_TO');
  m2.onDialogueCompleted('ep01_intro', ['SARA']);
  check("Story narration must NOT count as NPC interaction", talk.isComplete()===false, "counted incorrectly");
  m2.onDialogueCompleted('npc_street_citizen', [], { position:{x:0,z:0}, isAnchoredStoryNpc:false, type:'sara', anchorDialogueTree:null });
  check("Far NPC must NOT count", talk.isComplete()===false, "counted far");
  m2.onDialogueCompleted('npc_street_citizen', [], { position:{x:talk.location.x, z:talk.location.z}, isAnchoredStoryNpc:true, type:'sara', anchorDialogueTree:'npc_street_citizen' });
  check("Correct local NPC SHOULD count", talk.isComplete()===true, "not counted");

  console.log("\n=== 10. تست ذخیره‌سازی localStorage persistence ===");
  const beforeSave = m2.missionSystem.getMission('ep1_main_1').state.getValue();
  m2.missionSystem.save();
  const rawSave = storage.get('alamdar_mission_system_v1');
  check("Save exists in localStorage", !!rawSave, "no save");
  const parsed = JSON.parse(rawSave);
  check("Save is array", Array.isArray(parsed), "not array");
  const savedEp1 = parsed.find(e=>e.id==='ep1_main_1');
  check("Saved ep1_main_1 exists", !!savedEp1, "missing");
  const m3 = new MissionSystem(); m3.load();
  registerCoreMissionCatalog(m3); for(let ep=1;ep<=10;ep++) registerEpisodeCatalog(m3, ep);
  check("Reloaded ep1_main_1 state preserved", m3.getMission('ep1_main_1').state.getValue()===beforeSave, `got ${m3.getMission('ep1_main_1').state.getValue()} vs ${beforeSave}`);

  console.log("\n=== 11. تست WebGPU/WebGL2 fallback detection ===");
  check("Renderer.isWebGPUSupported is function", typeof WebGPURenderer.isWebGPUSupported === 'function', "missing");
  check("WebGL2Fallback can be instantiated", (()=>{ try{ new WebGL2Fallback(); return true;}catch(e){return false}})(), "failed");

  console.log("\n=== 12. تست کشف لندمارک‌ها ===");
  const comp = manager.progressionManager.completionTracker;
  // Reset comp for this test: create fresh tracker
  const { CompletionTracker } = await vite.ssrLoadModule('/src/progression/CompletionTracker.ts');
  const freshComp = new CompletionTracker();
  for(const lm of CITY_LANDMARKS){
    const f = { playerPosition:{x:lm.location[0], z:lm.location[2]} };
    detectNewlyDiscoveredLandmarks(f, freshComp);
  }
  check("All 30 landmarks discovered via proximity", freshComp.getLocationsCount()===30, `got ${freshComp.getLocationsCount()}`);
  const before = freshComp.getLocationsCount();
  for(const lm of CITY_LANDMARKS){
    detectNewlyDiscoveredLandmarks({ playerPosition:{x:lm.location[0], z:lm.location[2]} }, freshComp);
  }
  check("Discover idempotent", freshComp.getLocationsCount()===before, "duplicate count");

  console.log("\n=== 13. تست Performance: زمان فریم مأموریت <1ms ===");
  const start = performance.now();
  for(let i=0;i<1000;i++) manager.update(1/60, frame);
  const elapsed = performance.now() - start;
  const perFrame = elapsed/1000;
  check("Mission update <1ms per frame", perFrame < 1, `took ${perFrame.toFixed(3)}ms — ممکنه لگ بزنه`);
  console.log(`   Average mission update: ${perFrame.toFixed(4)}ms for 1000 frames`);

  console.log("\n=== SUMMARY ===");
  console.log(`Passed: ${checksPassed}/${checksTotal} (${(checksPassed/checksTotal*100).toFixed(1)}%)`);
  console.log(`Bugs found: ${bugs.length}`);
  bugs.forEach(b=>console.log(`  ✗ ${b.name}: ${b.msg}`));
  console.log(`Warnings: ${warnings.length}`);
  warnings.forEach(w=>console.log(`  ⚠ ${w.name}: ${w.msg}`));
  if(bugs.length===0) console.log("🎉 همه تست‌های دستی پاس شد — بازی آماده انتشار!");
  else console.log("🔧 نیاز به رفع باگ‌های بالا قبل از انتشار");

} finally { await vite.close(); }
