import type { PerformanceManager } from '@/performance/PerformanceManager';
import { DebugAudio } from './DebugAudio';
import { DebugCamera } from './DebugCamera';
import { DebugConsole } from './DebugConsole';
import { DebugCrowd } from './DebugCrowd';
import { DebugOverlay } from './DebugOverlay';
import { DebugPhysics } from './DebugPhysics';
import { DebugRenderer } from './DebugRenderer';

/**
 * مدیر رابط دیباگ: تجمیع کنسول دیباگ، نمودارهای زنده و گزارشگرهای دوربین، رندر، فیزیک، صدا و جمعیت
 */
export class DebugUI {
  public readonly console: DebugConsole;
  public readonly overlay: DebugOverlay;
  public readonly camera: DebugCamera;
  public readonly renderer: DebugRenderer;
  public readonly physics: DebugPhysics;
  public readonly audio: DebugAudio;
  public readonly crowd: DebugCrowd;

  public constructor(parent: HTMLElement = document.body) {
    this.console = new DebugConsole(parent);
    this.overlay = new DebugOverlay(parent);
    this.camera = new DebugCamera();
    this.renderer = new DebugRenderer();
    this.physics = new DebugPhysics();
    this.audio = new DebugAudio();
    this.crowd = new DebugCrowd();
  }

  public setDebugVisible(visible: boolean): void {
    this.overlay.setVisible(visible);
  }

  public update(perf: PerformanceManager): void {
    if (!this.overlay.isVisible()) return;
    const physMs = perf.profiler.getSection('physics')?.duration ?? 0;
    this.overlay.update(perf.getFPS(), perf.getMemoryUsage(), [
      this.camera.getTelemetryLine(),
      this.renderer.getSummary(perf.stats),
      this.physics.getSummary(physMs),
      this.audio.getSummary(),
      this.crowd.getSummary(),
    ]);
  }

  public dispose(): void {
    this.console.dispose();
    this.overlay.dispose();
    this.camera.dispose();
    this.renderer.dispose();
    this.physics.dispose();
    this.audio.dispose();
    this.crowd.dispose();
  }
}
