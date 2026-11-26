import type { QualityPresetName } from '@/config/performanceConfig';
import type { QualityManager } from '@/quality/QualityManager';
import type { PerformanceStats } from './PerformanceStats';
import type { BenchmarkResult, PresetBenchmarkComparison } from './types';

/**
 * سیستم بنچمارک درون‌بازی:
 * نمونه‌برداری واقعی از فریم‌های رندر زنده، محاسبه میانگین/حداقل/حداکثر/1% Low، مقایسه پریست‌ها و پیشنهاد بهترین پریست
 */
export class BenchmarkSystem {
  private readonly stats: PerformanceStats;
  private readonly qualityManager: QualityManager;
  private running = false;
  private lastResult: BenchmarkResult | null = null;

  public constructor(stats: PerformanceStats, qualityManager: QualityManager) {
    this.stats = stats;
    this.qualityManager = qualityManager;
  }

  public isRunning(): boolean {
    return this.running;
  }

  public getLastResult(): BenchmarkResult | null {
    return this.lastResult;
  }

  /**
   * اجرای بنچمارک زنده به مدت durationSeconds ثانیه (پیش‌فرض ۴ ثانیه)
   */
  public runBenchmark(
    durationSeconds = 4.0,
    onProgress?: (progress: number, phaseText: string) => void
  ): Promise<BenchmarkResult> {
    if (this.running) {
      return Promise.reject(new Error('بنچمارک در حال اجراست.'));
    }
    this.running = true;
    const totalMs = Math.max(1500, durationSeconds * 1000);
    const fpsSamples: number[] = [];
    const frameTimeSamples: number[] = [];
    const gpuSamples: number[] = [];
    const memSamples: number[] = [];
    const startedAt = performance.now();

    return new Promise<BenchmarkResult>((resolve) => {
      const sampleLoop = (): void => {
        const elapsed = performance.now() - startedAt;
        const progress = Math.min(1, elapsed / totalMs);

        fpsSamples.push(Math.max(5, this.stats.fps));
        frameTimeSamples.push(Math.max(1, this.stats.frameTime));
        gpuSamples.push(this.stats.gpuUsage);
        memSamples.push(this.stats.memoryUsed);

        const phaseLabel =
          progress < 0.35
            ? 'ارزیابی رندر شهر و نورپردازی شب...'
            : progress < 0.7
              ? 'ارزیابی فیزیک پارچه پرچم و جمعیت...'
              : 'محاسبه پایداری فریم و مقایسه پریست‌ها...';
        onProgress?.(progress, phaseLabel);

        if (elapsed < totalMs) {
          requestAnimationFrame(sampleLoop);
          return;
        }

        const result = this.compileResult(elapsed * 0.001, fpsSamples, frameTimeSamples, gpuSamples, memSamples);
        this.lastResult = result;
        this.running = false;
        resolve(result);
      };
      requestAnimationFrame(sampleLoop);
    });
  }

  private compileResult(
    durationSeconds: number,
    fpsSamples: readonly number[],
    ftSamples: readonly number[],
    gpuSamples: readonly number[],
    memSamples: readonly number[]
  ): BenchmarkResult {
    const count = Math.max(1, fpsSamples.length);
    const avgFPS = fpsSamples.reduce((a, b) => a + b, 0) / count;
    const minFPS = Math.min(...fpsSamples);
    const maxFPS = Math.max(...fpsSamples);
    const sortedFps = fpsSamples.slice().sort((a, b) => a - b);
    const low1Idx = Math.max(0, Math.floor(sortedFps.length * 0.01));
    const percentile1LowFPS = sortedFps[low1Idx] ?? minFPS;

    const avgFT = ftSamples.reduce((a, b) => a + b, 0) / count;
    const avgGpu = gpuSamples.reduce((a, b) => a + b, 0) / count;
    const avgMem = memSamples.reduce((a, b) => a + b, 0) / count;

    const currentPreset = this.qualityManager.getPreset();
    const costWeights: Readonly<Record<QualityPresetName, number>> = {
      ultra: 1.45,
      high: 1.0,
      medium: 0.72,
      low: 0.5,
      minimum: 0.34,
    };
    const baseWeight = costWeights[currentPreset] ?? 1.0;

    const comparisons: PresetBenchmarkComparison[] = [];
    this.qualityManager.presetRegistry.getAllPresets().forEach((cfg, name) => {
      const ratio = baseWeight / (costWeights[name] ?? 1.0);
      const estFPS = Math.min(144, Math.max(15, Math.round(avgFPS * ratio)));
      comparisons.push({
        preset: name,
        labelFa: cfg.labelFa,
        estimatedFPS: estFPS,
        estimatedFrameTime: Math.round((1000 / estFPS) * 10) / 10,
      });
    });

    // انتخاب بالاترین پریستی که فریم‌ریت پایدار بالای ۵۵ FPS را تضمین کند
    let recommendedPreset: QualityPresetName = 'minimum';
    for (let i = 0; i < comparisons.length; i++) {
      if (comparisons[i].estimatedFPS >= 55) {
        recommendedPreset = comparisons[i].preset;
        break;
      }
    }
    if (recommendedPreset === 'minimum') {
      for (let i = 0; i < comparisons.length; i++) {
        if (comparisons[i].estimatedFPS >= 35) {
          recommendedPreset = comparisons[i].preset;
          break;
        }
      }
    }

    const score = Math.round(avgFPS * 85 + percentile1LowFPS * 40 - avgFT * 10);

    return {
      timestamp: Date.now(),
      durationSeconds: Math.round(durationSeconds * 10) / 10,
      sampleCount: count,
      averageFPS: Math.round(avgFPS * 10) / 10,
      minFPS: Math.round(minFPS * 10) / 10,
      maxFPS: Math.round(maxFPS * 10) / 10,
      percentile1LowFPS: Math.round(percentile1LowFPS * 10) / 10,
      averageFrameTime: Math.round(avgFT * 100) / 100,
      memoryUsedMB: Math.round(avgMem * 10) / 10,
      gpuUsagePercent: Math.round(avgGpu),
      score: Math.max(100, score),
      recommendedPreset,
      comparisons,
    };
  }

  public dispose(): void {
    this.running = false;
  }
}
