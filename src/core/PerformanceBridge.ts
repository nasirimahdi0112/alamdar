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
      const drawCalls = Math.max(8, 12 + (worldBatch?.furnitureBatches.length ?? 0) + (crowdVis > 0 ? 4 : 0));
      const triangles = visibleBld * 240 + crowdVis * 110 + 4800;
      return {
        drawCalls,
        triangles,
        vertices: Math.round(triangles * 1.45),
        textures: 14,
        buffers: 24,
      };
    },
    onApplyQuality: (ev) => {
      hud.setPresetLabel(engine.performanceManager?.qualityManager.getPresetLabel() ?? ev.preset);
      engine.crowdManager?.optimizer.setLimits(ev.maxCrowd, Math.min(1200, Math.round(ev.maxCrowd * 0.25)));
      engine.worldManager?.optimizationLOD.setLODBias(ev.lodBias);
      const fx = engine.cinematicManager?.effectsManager;
      if (fx) {
        const names = ['filmGrain', 'vignette', 'lensFlare', 'dof', 'motionBlur'];
        for (const n of names) {
          if (ev.postProcessing) fx.enableEffect(n);
          else fx.disableEffect(n);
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
    onSetParticleLimit: (count) => engine.performanceManager?.particleOptimizer.setMaxParticles(count),
    onSetLODBias: (bias) => engine.worldManager?.optimizationLOD.setLODBias(bias),
    onSetCullingEnabled: (enabled) => engine.performanceManager?.cullingSystem.setEnabled(enabled),
    onNotify: (msg, severity) => hud.showToast(msg, severity),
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
      engine.worldManager?.optimizationLOD.setLODBias(bias);
      return `LOD Bias روی ${manager.lodManager.getLODBias().toFixed(2)} تنظیم شد.`;
    },
    setCulling: (enabled) => {
      manager.cullingSystem.setEnabled(enabled);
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

  debugUI.camera.bind(engine.camera);
  debugUI.audio.bind(engine.audioManager.optimizer);
  if (engine.crowdManager) debugUI.crowd.bind(engine.crowdManager.optimizer);
  debugUI.console.init(createDebugConsoleCallbacks(engine, suite));

  qualityUI.setOpenAudioSettingsCallback(() => {
    qualityUI.hide();
    engine.ui.settingsMenu.show(engine.settings);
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
