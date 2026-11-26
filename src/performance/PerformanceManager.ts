import PERFORMANCE_CONFIG, { type QualityPresetName } from '@/config/performanceConfig';
import { LoadingManager } from '@/loading/LoadingManager';
import { Vec3 } from '@/math/Vec3';
import { CullingSystem } from '@/optimization/CullingSystem';
import { DrawCallOptimizer } from '@/optimization/DrawCallOptimizer';
import { LODManager } from '@/optimization/LODManager';
import { MemoryPool } from '@/optimization/MemoryPool';
import { ParticleOptimizer } from '@/optimization/ParticleOptimizer';
import { TextureOptimizer } from '@/optimization/TextureOptimizer';
import { QualityManager } from '@/quality/QualityManager';
import { BenchmarkSystem } from './BenchmarkSystem';
import { CPUMonitor } from './CPUMonitor';
import { FrameProfiler } from './FrameProfiler';
import { GPUMonitor } from './GPUMonitor';
import { MemoryMonitor } from './MemoryMonitor';
import { PerformanceOverlay } from './PerformanceOverlay';
import { PerformanceStats } from './PerformanceStats';
import { PerformanceWarning } from './PerformanceWarning';
import { Profiler } from './Profiler';
import type { EnginePerformanceBridge, PerformanceWarningEntry } from './types';

/**
 * مدیر جامع عملکرد فاز ۱۱ (PerformanceManager):
 * یکپارچه‌سازی پروفایلینگ، مانیتور GPU/CPU/حافظه، مدیریت کیفیت، LOD، Culling، استریمینگ و بهینه‌سازی خودکار
 */
export class PerformanceManager {
  public readonly profiler: Profiler;
  public readonly frameProfiler: FrameProfiler;
  public readonly gpuMonitor: GPUMonitor;
  public readonly memoryMonitor: MemoryMonitor;
  public readonly cpuMonitor: CPUMonitor;
  public readonly qualityManager: QualityManager;
  public readonly lodManager: LODManager;
  public readonly cullingSystem: CullingSystem;
  public readonly drawCallOptimizer: DrawCallOptimizer;
  public readonly textureOptimizer: TextureOptimizer;
  public readonly particleOptimizer: ParticleOptimizer;
  public readonly memoryPool: MemoryPool;
  public readonly loadingManager: LoadingManager;
  public readonly stats: PerformanceStats;
  public readonly warningSystem: PerformanceWarning;
  public readonly overlay: PerformanceOverlay;
  public readonly benchmarkSystem: BenchmarkSystem;

  private bridge: EnginePerformanceBridge | null = null;
  private debugMode = false;
  private initialized = false;
  private lastAutoOptimizeAt = 0;
  private lowFpsStreak = 0;
  private gcMaintenanceTimer = 0;

  public constructor(uiParent: HTMLElement = document.body) {
    this.profiler = new Profiler(PERFORMANCE_CONFIG.PROFILING.HISTORY_SIZE);
    this.frameProfiler = new FrameProfiler(PERFORMANCE_CONFIG.PROFILING.HISTORY_SIZE);
    this.gpuMonitor = new GPUMonitor();
    this.memoryMonitor = new MemoryMonitor();
    this.cpuMonitor = new CPUMonitor();
    this.qualityManager = new QualityManager();
    this.lodManager = new LODManager();
    this.cullingSystem = new CullingSystem();
    this.drawCallOptimizer = new DrawCallOptimizer();
    this.textureOptimizer = new TextureOptimizer();
    this.particleOptimizer = new ParticleOptimizer(50000);
    this.memoryPool = new MemoryPool(4096, PERFORMANCE_CONFIG.MEMORY.POOL_INITIAL_SIZE);
    this.loadingManager = new LoadingManager(uiParent);
    this.stats = new PerformanceStats();
    this.warningSystem = new PerformanceWarning();
    this.overlay = new PerformanceOverlay(uiParent);
    this.benchmarkSystem = new BenchmarkSystem(this.stats, this.qualityManager);
  }

  public setBridge(bridge: EnginePerformanceBridge): void {
    this.bridge = bridge;
    this.qualityManager.setOnApplyCallback((ev) => {
      this.lodManager.setLODBias(ev.lodBias);
      this.particleOptimizer.setMaxParticles(ev.maxParticles);
      this.stats.maxParticles = ev.maxParticles;
      this.qualityManager.resolutionScaler.applyToCanvas(bridge.getCanvas());
      bridge.onSetLODBias?.(ev.lodBias);
      bridge.onSetParticleLimit?.(ev.maxParticles);
      bridge.onApplyQuality?.(ev);
    });
  }

  /** مقداردهی اولیه تمام زیرسیستم‌های بهینه‌سازی، شناسایی سخت‌افزار و انتخاب بهترین پریست */
  public async init(): Promise<void> {
    if (this.initialized) return;

    await this.gpuMonitor.init(this.bridge?.getBackendName() ?? 'WebGL2');
    this.memoryMonitor.init();
    this.cpuMonitor.init();
    this.lodManager.init();
    this.cullingSystem.init();
    this.drawCallOptimizer.init();
    this.particleOptimizer.init();
    this.memoryPool.init();
    this.loadingManager.init();
    this.warningSystem.init();
    await this.qualityManager.init();

    this.warningSystem.setOnWarning((w) => {
      this.bridge?.onNotify?.(`⚠ ${w.message}`, w.severity);
    });

    this.setDebugMode(false);
    this.initialized = true;
  }

  public setDebugMode(enabled: boolean): void {
    this.debugMode = enabled;
    this.profiler.setEnabled(enabled);
    this.overlay.setVisible(enabled);
  }

  public isDebugMode(): boolean {
    return this.debugMode;
  }

  public beginFrame(): void {
    this.profiler.beginFrame();
    if (this.debugMode) this.frameProfiler.beginFrame();
  }

  public beginSection(name: string): void {
    this.profiler.beginSection(name);
  }

  public endSection(name: string): void {
    this.profiler.endSection(name);
    if (this.debugMode) {
      const sec = this.profiler.getSection(name);
      if (sec) this.frameProfiler.addSectionTime(name, sec.duration);
    }
  }

  public endFrame(): void {
    this.profiler.endFrame();
    if (this.debugMode) {
      this.frameProfiler.endFrame(
        this.stats.drawCalls,
        this.stats.triangles,
        this.stats.memoryUsed,
        this.gpuMonitor.getFrameTime(),
        this.cpuMonitor.getAverageTaskTime()
      );
    }
  }

  /** به‌روزرسانی چرخه عملکرد، استریمینگ، LOD، پایش هشدارها و بهینه‌سازی خودکار (< ۱ میلی‌ثانیه) */
  public update(dt: number): void {
    if (!this.initialized) return;
    const camPos = this.bridge?.getCameraPosition() ?? new Vec3(0, 0, 0);

    this.lodManager.update(camPos);
    this.loadingManager.update(camPos);
    this.particleOptimizer.update(camPos, dt);

    const rm = this.bridge?.getRenderMetrics() ?? { drawCalls: 0, triangles: 0, vertices: 0, textures: 0, buffers: 0 };
    const ent = this.bridge?.getEntityCounts() ?? { active: 0, visible: 0 };
    const workMs = this.profiler.getWorkTime();
    const renderMs = this.profiler.getSection('render')?.duration ?? workMs * 0.6;
    const cpuMs =
      (this.profiler.getSection('update')?.duration ?? workMs * 0.4) +
      (this.profiler.getSection('physics')?.duration ?? 0) +
      (this.profiler.getSection('ai')?.duration ?? 0);

    const texMB = this.textureOptimizer.getEstimatedMemoryMB() + rm.textures * 1.4;
    const bufMB = (this.memoryPool.getTotalBytes() + this.loadingManager.streamingSystem.getEstimatedMemoryBytes()) / (1024 * 1024);

    this.gpuMonitor.update(renderMs, rm.drawCalls, rm.triangles, texMB, bufMB);
    this.cpuMonitor.update(cpuMs, PERFORMANCE_CONFIG.FRAME_RATE.FRAME_BUDGET_MS);
    this.memoryMonitor.setSubsystemAllocation('Textures', texMB);
    this.memoryMonitor.setSubsystemAllocation('Buffers/Chunks', bufMB);
    this.memoryMonitor.update();

    this.stats.update({
      fps: this.profiler.getFPS(),
      frameTime: this.profiler.getFrameTime(),
      drawCalls: rm.drawCalls,
      triangles: rm.triangles,
      vertices: rm.vertices,
      textures: rm.textures,
      buffers: rm.buffers,
      memoryUsed: this.memoryMonitor.getUsedMemory(),
      memoryTotal: this.memoryMonitor.getTotalMemory(),
      textureMemoryMB: texMB,
      cpuUsage: this.cpuMonitor.getCPUUsage(),
      gpuUsage: this.gpuMonitor.getGPUUsage(),
      activeEntities: ent.active,
      visibleEntities: ent.visible,
      activeParticles: this.bridge?.getParticleCount() ?? this.particleOptimizer.getActiveCount(),
      activeLights: this.bridge?.getLightCount() ?? 0,
      audioChannels: this.bridge?.getAudioChannels() ?? 0,
    });

    this.qualityManager.update(dt, this.stats);
    this.warningSystem.update(this.stats);

    // پاک‌سازی دوره‌ای کش و تشخیص نشت هر ۵ ثانیه
    this.gcMaintenanceTimer += dt * 1000;
    if (this.gcMaintenanceTimer >= PERFORMANCE_CONFIG.MEMORY.GC_INTERVAL_MS) {
      this.gcMaintenanceTimer = 0;
      this.memoryMonitor.detectLeaks();
    }

    // بهینه‌سازی خودکار در صورت افت مداوم فریم زیر ۲۸ FPS برای ۳ ثانیه
    if (this.stats.fps > 1 && this.stats.fps < 28) {
      this.lowFpsStreak += dt;
      if (this.lowFpsStreak >= 3.0 && performance.now() - this.lastAutoOptimizeAt > 12000) {
        this.lowFpsStreak = 0;
        this.autoOptimize();
      }
    } else {
      this.lowFpsStreak = Math.max(0, this.lowFpsStreak - dt * 0.5);
    }
  }

  /** رندر لایه Overlay عملکرد (فقط در حالت دیباگ) */
  public render(_renderPass?: GPURenderPassEncoder): void {
    if (this.debugMode) {
      this.overlay.update(this.frameProfiler, this.stats, this.warningSystem);
    }
  }

  public getFPS(): number { return this.stats.fps; }
  public getFrameTime(): number { return this.stats.frameTime; }
  public getMemoryUsage(): number { return this.stats.memoryUsed; }
  public getGPUUsage(): number { return this.stats.gpuUsage; }
  public getCPUUsage(): number { return this.stats.cpuUsage; }
  public getDrawCalls(): number { return this.stats.drawCalls; }
  public getTriangleCount(): number { return this.stats.triangles; }
  public getQualityPreset(): QualityPresetName { return this.qualityManager.getPreset(); }
  public get warnings(): PerformanceWarningEntry[] { return this.warningSystem.getWarnings(); }

  public setQualityPreset(preset: string): void {
    this.qualityManager.setPreset(preset, true);
  }

  /** بهینه‌سازی خودکار هوشمند بر اساس سخت‌افزار و فشار لحظه‌ای فریم‌ریت (کلید F4) */
  public autoOptimize(): QualityPresetName {
    this.lastAutoOptimizeAt = performance.now();
    const order = PERFORMANCE_CONFIG.QUALITY.PRESETS;
    const currentIdx = order.indexOf(this.qualityManager.getPreset());
    let target: QualityPresetName;

    if (this.stats.fps > 1 && this.stats.fps < 42 && currentIdx < order.length - 1) {
      target = order[currentIdx + 1];
    } else if (this.stats.fps >= 58 && this.stats.gpuUsage < 65 && currentIdx > 0) {
      target = order[currentIdx - 1];
    } else {
      target = this.qualityManager.autoDetect();
    }

    this.qualityManager.setPreset(target, true);
    this.qualityManager.dynamicResolution.setEnabled(true);
    this.bridge?.onNotify?.(`بهینه‌سازی خودکار اعمال شد · پریست: ${this.qualityManager.getPresetLabel()}`, 'info');
    return target;
  }

  public dispose(): void {
    this.benchmarkSystem.dispose();
    this.overlay.dispose();
    this.warningSystem.dispose();
    this.stats.dispose();
    this.loadingManager.dispose();
    this.memoryPool.dispose();
    this.particleOptimizer.dispose();
    this.textureOptimizer.dispose();
    this.drawCallOptimizer.dispose();
    this.cullingSystem.dispose();
    this.lodManager.dispose();
    this.qualityManager.dispose();
    this.cpuMonitor.dispose();
    this.memoryMonitor.dispose();
    this.gpuMonitor.dispose();
    this.frameProfiler.dispose();
    this.profiler.dispose();
    this.bridge = null;
    this.initialized = false;
  }
}
