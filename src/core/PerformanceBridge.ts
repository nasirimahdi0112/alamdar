import { GameState } from '@/config/types';
import { DebugUI } from '@/debug/DebugUI';
import type { DebugConsoleCallbacks } from '@/debug/types';
import type { InputManager } from '@/input/InputManager';
import { PerformanceManager } from '@/performance/PerformanceManager';
import type { EnginePerformanceBridge } from '@/performance/types';
import { BenchmarkUI } from '@/ui/BenchmarkUI';
import { PerformanceHUD } from '@/ui/PerformanceHUD';
import { QualitySettingsUI } from '@/ui/QualitySettingsUI';
import type { Engine } from './Engine';

/**
 * پل یکپارچه‌سازی سیستم عملکرد (فاز ۱۱) با موتور، رندرر، جمعیت، صدا، جهان شهری و رابط دیباگ
 */
export interface PerformanceSuite {
  readonly manager: PerformanceManager;
  readonly hud: PerformanceHUD;
  readonly qualityUI: QualitySettingsUI;
  readonly benchmarkUI: BenchmarkUI;
  readonly debugUI: DebugUI;
}

export function createEnginePerformanceBridge(
  engine: Engine,
  getCanvas: () => HTMLCanvasElement | null,
  hud: PerformanceHUD
): EnginePerformanceBridge {
  return {
    getCameraPosition: () => engine.camera.position,
    getCanvas,
    getBackendName: () => {
      try {
        return engine.getRenderer().getBackendName();
      } catch {
        return 'WebGL2';
      }
    },
    getEntityCounts: () => {
      const worldBuildings = engine.worldManager?.getBuildingCount() ?? 0;
      const visibleBuildings = engine.worldManager?.lodManager.getVisibleCount() ?? 0;
      const crowdTotal = engine.crowdManager?.getCrowdCount() ?? 0;
      const crowdVis = engine.crowdManager?.getHudSnapshot().visibleCount ?? 0;
      return { active: worldBuildings + crowdTotal + 26, visible: visibleBuildings + crowdVis + 26 };
    },
    getCrowdCount: () => engine.crowdManager?.getCrowdCount() ?? 0,
    getParticleCount: () => {
      const wb = engine.weatherManager?.getRenderBatch();
      const weatherCount = wb ? wb.rainCount + wb.snowCount + wb.splashCount : 0;
      const worldDust = engine.worldManager?.particleSystem.getActiveCount() ?? 0;
      return worldDust + weatherCount;
    },
    getLightCount: () => engine.worldManager?.lightingSystem.getLightData().count ?? 0,
    getAudioChannels: () => engine.audioManager.optimizer.getActiveChannels(),
    getRenderMetrics: () => {
      const worldBatch = engine.worldManager?.getRenderBatch();
      const crowd = engine.crowdManager?.getHudSnapshot();
      const visibleBld = worldBatch?.visibleBuildings ?? 0;
      const crowdVis = crowd?.visibleCount ?? 0;
      const items: import('@/optimization/types').RenderItem[] = [
        { id: 'sky', materialKey: 'sky', geometryKey: 'sphere', vertexCount: 640, indexCount: 3600, distanceSq: 100000, instanced: false },
        { id: 'ground', materialKey: 'ground', geometryKey: 'plane', vertexCount: 16, indexCount: 24, distanceSq: 10, instanced: false },
        { id: 'flag', materialKey: 'flag', geometryKey: 'cloth', vertexCount: 1200, indexCount: 6840, distanceSq: 25, instanced: false },
      ];
      if (worldBatch) {
        const meshes = [
          ['brick', worldBatch.brickBuildingsMesh], ['plaster', worldBatch.plasterBuildingsMesh],
          ['concrete', worldBatch.concreteBuildingsMesh], ['window', worldBatch.buildingWindowsMesh],
        ] as const;
        for (const [key, m] of meshes) {
          if (m.indexCount > 0) {
            items.push({ id: key, materialKey: key, geometryKey: key, vertexCount: m.vertexCount, indexCount: m.indexCount, distanceSq: 400, instanced: false });
          }
        }
        for (let i = 0; i < worldBatch.furnitureBatches.length; i++) {
          const f = worldBatch.furnitureBatches[i];
          const groups = Math.min(4, Math.max(1, Math.ceil(f.count / 12)));
          for (let g = 0; g < groups; g++) {
            items.push({
              id: `f_${f.type}_${g}`, materialKey: `f_${f.textureKey}`, geometryKey: f.type,
              vertexCount: Math.round((f.mesh.vertexCount * f.count) / groups),
              indexCount: Math.round((f.mesh.indexCount * f.count) / groups),
              distanceSq: 900, instanced: true,
            });
          }
        }
      }
      if (crowdVis > 0) {
        const chunks = Math.min(8, Math.max(1, Math.ceil(crowdVis / 60)));
        for (let c = 0; c < chunks; c++) {
          items.push({
            id: `crowd_${c}`, materialKey: 'crowd_inst', geometryKey: 'crowd_lod',
            vertexCount: Math.round((crowdVis * 140) / chunks),
            indexCount: Math.round((crowdVis * 330) / chunks),
            distanceSq: 1600, instanced: true,
          });
        }
      }
      const perf = engine.performanceManager;
      perf?.drawCallOptimizer.optimize(items);
      const batchMetrics = perf?.drawCallOptimizer.batchRenderer.getLastMetrics();
      const geoMB = engine.worldManager?.geometryOptimizer.getEstimatedMemoryMB() ?? 0;
      perf?.memoryMonitor.setSubsystemAllocation('Geometry', geoMB);
      const drawCalls = Math.max(8, (batchMetrics?.drawCalls ?? 12) + 4);
      const triangles = Math.max(visibleBld * 240 + crowdVis * 110 + 4800, batchMetrics?.triangles ?? 0);
      return {
        drawCalls,
        triangles,
        vertices: Math.max(Math.round(triangles * 1.45), batchMetrics?.vertices ?? 0),
        textures: Math.max(10, perf?.textureOptimizer.getTextureCount() ?? 10),
        buffers: 24,
      };
    },
    onApplyQuality: (ev) => {
      const qm = engine.performanceManager?.qualityManager;
      hud.setPresetLabel(qm?.getPresetLabel() ?? ev.preset);
      engine.crowdManager?.optimizer.setLimits(ev.maxCrowd, Math.min(1200, Math.round(ev.maxCrowd * 0.25)));
      engine.worldManager?.setLODBias(ev.lodBias);
      engine.weatherManager?.setParticleBudget(ev.maxParticles);
      if (qm) {
        const s = qm.settings;
        engine.worldManager?.particleSystem.setDensityScale(s.particleDensity);
        const maxTexRes = [256, 512, 1024, 2048, 4096][s.textureQuality] ?? 2048;
        engine.performanceManager?.textureOptimizer.setMaxResolution(maxTexRes);
        const fx = engine.cinematicManager?.effectsManager;
        if (fx) {
          const toggle = (name: string, on: boolean): void => (on ? fx.enableEffect(name) : fx.disableEffect(name));
          toggle('filmGrain', s.postProcessing && s.filmGrain);
          toggle('vignette', s.postProcessing && s.vignette);
          toggle('lensFlare', s.postProcessing && s.bloom);
          toggle('dof', s.postProcessing && s.depthOfField);
          toggle('motionBlur', s.postProcessing && s.motionBlur);
        }
        try {
          const r = engine.getRenderer();
          r.setShadowQuality(s.shadowQuality);
          r.setPostProcessOptions({
            enabled: s.postProcessing,
            bloom: s.bloom,
            vignette: s.vignette,
            filmGrain: s.filmGrain,
          });
        } catch {
          // رندرر هنوز مقداردهی نشده است
        }
      }
      const canvas = getCanvas();
      if (canvas) {
        engine.camera.setAspect(canvas.width, canvas.height);
        try {
          engine.getRenderer().resize(canvas.width, canvas.height);
        } catch {
          // رندرر هنوز مقداردهی نشده است
        }
      }
    },
    onSetCrowdTarget: (count) => engine.crowdManager?.setStageCrowdTarget(count),
    onSetParticleLimit: (count) => {
      engine.performanceManager?.particleOptimizer.setMaxParticles(count);
      engine.weatherManager?.setParticleBudget(count);
      engine.worldManager?.particleSystem.setDensityScale(Math.max(0.1, Math.min(1, count / 50000)));
    },
    onSetLODBias: (bias) => engine.worldManager?.setLODBias(bias),
    onSetCullingEnabled: (enabled) => {
      engine.performanceManager?.cullingSystem.setEnabled(enabled);
      engine.worldManager?.setCullingEnabled(enabled);
      engine.crowdManager?.optimizer.setCullingEnabled(enabled);
      try { engine.getRenderer().setCullingEnabled(enabled); } catch { /* رندرر آماده نیست */ }
    },
    onNotify: (msg, severity) => {
      // Warnings remain available in the performance panel, but should not
      // obscure the character selection or cinematic shots.
      if (engine.getState() === GameState.PLAYING && !engine.cinematicManager?.isCutscenePlaying()) {
        hud.showToast(msg, severity);
      }
    },
  };
}

/** ساخت کال‌بک‌های اجرایی تمام ۱۵ دستور کنسول دیباگ (`) */
export function createDebugConsoleCallbacks(engine: Engine, suite: PerformanceSuite): DebugConsoleCallbacks {
  const { manager, hud, benchmarkUI, debugUI } = suite;
  return {
    getFPS: () => `FPS: ${Math.round(manager.getFPS())} (${manager.getFrameTime().toFixed(2)}ms) | 1% Low: ${Math.round(1000 / Math.max(1, manager.frameProfiler.getPercentileFrameTime(99)))} FPS`,
    getMemory: () => `Memory: ${manager.memoryMonitor.getUsedMemory().toFixed(1)}MB / ${manager.memoryMonitor.getTotalMemory().toFixed(0)}MB (${Math.round(manager.memoryMonitor.getMemoryUsagePercent())}٪)`,
    getDrawCalls: () => `Draw Calls: ${manager.getDrawCalls()} | کاهش ادغام: ${manager.drawCallOptimizer.getDrawCallReduction().toFixed(1)}٪`,
    getTriangles: () => `Triangles: ${manager.getTriangleCount().toLocaleString('en-US')} | Vertices: ${manager.stats.vertices.toLocaleString('en-US')}`,
    setQuality: (preset) => {
      if (!manager.qualityManager.presetRegistry.isValidPreset(preset)) {
        return `پریست نامعتبر «${preset}». مقادیر مجاز: ultra | high | medium | low | minimum`;
      }
      manager.setQualityPreset(preset);
      const label = manager.qualityManager.getPresetLabel();
      hud.showToast(`پریست کیفیت تغییر کرد: ${label}`, 'info');
      return `پریست کیفیت به ${label} تغییر یافت.`;
    },
    setLODBias: (bias) => {
      manager.lodManager.setLODBias(bias);
      engine.worldManager?.setLODBias(bias);
      return `LOD Bias روی ${manager.lodManager.getLODBias().toFixed(2)} تنظیم شد.`;
    },
    setCulling: (enabled) => {
      manager.cullingSystem.setEnabled(enabled);
      engine.worldManager?.setCullingEnabled(enabled);
      engine.crowdManager?.optimizer.setCullingEnabled(enabled);
      try { engine.getRenderer().setCullingEnabled(enabled); } catch { /* رندرر آماده نیست */ }
      return `سیستم Culling ${enabled ? 'فعال' : 'غیرفعال'} شد.`;
    },
    setCrowdCount: (count) => {
      const clamped = Math.max(40, Math.min(10000, Math.round(count)));
      engine.crowdManager?.setStageCrowdTarget(clamped);
      return `جمعیت هدف روی ${clamped} نفر تنظیم شد.`;
    },
    setParticleCount: (count) => {
      const clamped = Math.max(500, Math.min(100000, Math.round(count)));
      manager.particleOptimizer.setMaxParticles(clamped);
      manager.stats.maxParticles = clamped;
      engine.weatherManager?.setParticleBudget(clamped);
      engine.worldManager?.particleSystem.setDensityScale(Math.max(0.1, Math.min(1, clamped / 50000)));
      return `سقف ذرات روی ${clamped} تنظیم شد.`;
    },
    profileSection: (section) => {
      manager.setDebugMode(true);
      if (section) {
        const s = manager.profiler.getSection(section);
        return s
          ? `[${s.name}] فعلی: ${s.duration.toFixed(2)}ms | میانگین: ${s.avgDuration.toFixed(2)}ms | بیشینه: ${s.maxDuration.toFixed(2)}ms`
          : `بخش «${section}» هنوز ثبت نشده. بخش‌های فعال: ${Array.from(manager.profiler.sections.keys()).join(', ') || 'update, render, physics, ai'}`;
      }
      const lines: string[] = [];
      manager.profiler.sections.forEach((s) => {
        lines.push(`${s.name}: ${s.duration.toFixed(2)}ms (avg ${s.avgDuration.toFixed(2)}ms)`);
      });
      return lines.length > 0 ? lines.join('\n') : 'پروفایلینگ فعال شد؛ یک ثانیه صبر کرده و دوباره اجرا کنید.';
    },
    runBenchmark: () => {
      debugUI.console.hide();
      benchmarkUI.show(true);
      return 'آزمون بنچمارک آغاز شد...';
    },
    setStatsVisible: (visible) => {
      manager.setDebugMode(visible);
      hud.setVisible(visible);
      debugUI.setDebugVisible(visible);
      return `نمایش آمار عملکرد و پروفایلینگ ${visible ? 'روشن' : 'خاموش'} شد.`;
    },
    setWarningsVisible: (visible) => {
      manager.warningSystem.setEnabled(visible);
      return `هشدارهای عملکرد ${visible ? 'روشن' : 'خاموش'} شد.`;
    },
  };
}

/** راه‌اندازی کامل مجموعه عملکرد، رابط کیفیت، بنچمارک و دیباگ فاز ۱۱ */
export async function initPerformanceSuite(
  engine: Engine,
  getCanvas: () => HTMLCanvasElement | null
): Promise<PerformanceSuite> {
  const manager = new PerformanceManager(document.body);
  const hud = new PerformanceHUD(manager.stats, document.body);
  const qualityUI = new QualitySettingsUI(manager.qualityManager, document.body);
  const benchmarkUI = new BenchmarkUI(manager.benchmarkSystem, document.body);
  const debugUI = new DebugUI(document.body);
  const suite: PerformanceSuite = { manager, hud, qualityUI, benchmarkUI, debugUI };

  manager.setBridge(createEnginePerformanceBridge(engine, getCanvas, hud));
  await manager.init();
  hud.init();
  hud.setPresetLabel(manager.qualityManager.getPresetLabel());

  // ثبت تکسچرهای واقعی شهر در TextureOptimizer برای پایش دقیق حافظه VRAM
  const worldTex = engine.worldManager?.getRenderBatch()?.textures;
  if (worldTex) {
    (Object.entries(worldTex) as Array<[string, HTMLCanvasElement]>).forEach(([name, c]) => {
      manager.textureOptimizer.registerTexture(name, c.width, c.height);
    });
  }

  debugUI.camera.bind(engine.camera);
  debugUI.audio.bind(engine.audioManager.optimizer);
  if (engine.crowdManager) debugUI.crowd.bind(engine.crowdManager.optimizer);
  debugUI.console.init(createDebugConsoleCallbacks(engine, suite));

  qualityUI.setOpenAudioSettingsCallback(() => {
    qualityUI.hide();
    engine.ui.settingsMenu.show(engine.settings);
  });
  engine.ui.settingsMenu.setOpenQualitySettingsCallback(() => {
    engine.ui.settingsMenu.hide();
    qualityUI.show();
  });
  benchmarkUI.setOnApplyRecommended((preset) => {
    manager.setQualityPreset(preset);
    hud.showToast(`پریست پیشنهادی اعمال شد: ${manager.qualityManager.getPresetLabel()}`, 'info');
  });
  return suite;
}

/** به‌روزرسانی سبک عملکرد، HUD و لایه دیباگ در پایان هر فریم */
export function updatePerformanceFrame(suite: PerformanceSuite | null, frameDt: number): void {
  if (!suite) return;
  suite.manager.update(frameDt);
  suite.manager.render();
  suite.hud.update();
  suite.debugUI.update(suite.manager);
}

/** کلیدهای میانبر فاز ۱۱: ` کنسول دیباگ، F1 آمار عملکرد، F2 چرخش کیفیت، F3 بنچمارک، F4 بهینه‌سازی خودکار، F5 تنظیمات کیفیت */
export function handlePerformanceHotkeys(input: InputManager, engine: Engine): void {
  const suite = engine.performanceSuite;
  if (!suite) return;
  const { manager, hud, qualityUI, benchmarkUI, debugUI } = suite;

  if (input.isKeyPressed('`') || input.isKeyPressed('backquote')) {
    debugUI.console.toggle();
  }
  if (input.isKeyPressed('f1')) {
    const next = !manager.isDebugMode();
    manager.setDebugMode(next);
    hud.setVisible(next);
    debugUI.setDebugVisible(next);
    hud.showToast(next ? 'حالت دیباگ و نمایش آمار عملکرد فعال شد' : 'آمار عملکرد پنهان شد', 'info');
  }
  if (input.isKeyPressed('f2')) {
    manager.qualityManager.cyclePreset();
    hud.showToast(`پریست کیفیت: ${manager.qualityManager.getPresetLabel()}`, 'info');
  }
  if (input.isKeyPressed('f3')) {
    if (benchmarkUI.isVisible()) benchmarkUI.hide();
    else benchmarkUI.show(true);
  }
  if (input.isKeyPressed('f4')) {
    manager.autoOptimize();
  }
  if (input.isKeyPressed('f5')) {
    qualityUI.toggle();
  }
}

export function isAnyPerformanceModalOpen(suite: PerformanceSuite | null): boolean {
  if (!suite) return false;
  return suite.qualityUI.isVisible() || suite.benchmarkUI.isVisible() || suite.debugUI.console.isVisible();
}

export function closePerformanceModals(suite: PerformanceSuite | null): void {
  if (!suite) return;
  suite.qualityUI.hide();
  if (!suite.manager.benchmarkSystem.isRunning()) suite.benchmarkUI.hide();
  suite.debugUI.console.hide();
}

export function disposePerformanceSuite(suite: PerformanceSuite | null): void {
  if (!suite) return;
  suite.debugUI.dispose();
  suite.benchmarkUI.dispose();
  suite.qualityUI.dispose();
  suite.hud.dispose();
  suite.manager.dispose();
}
