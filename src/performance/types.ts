import type { QualityPresetName } from '@/config/performanceConfig';
import type { Vec3 } from '@/math/Vec3';

/** بخش‌های استاندارد قابل پروفایلینگ در موتور بازی */
export type ProfileSectionName =
  | 'update'
  | 'physics'
  | 'ai'
  | 'render'
  | 'shadows'
  | 'postprocess'
  | 'audio'
  | 'ui'
  | 'loading'
  | string;

/** انواع ۸گانه هشدارهای عملکرد */
export type WarningType =
  | 'LOW_FPS'
  | 'HIGH_FRAME_TIME'
  | 'MEMORY_PRESSURE'
  | 'GPU_BOTTLENECK'
  | 'CPU_BOTTLENECK'
  | 'TOO_MANY_DRAW_CALLS'
  | 'TEXTURE_MEMORY_HIGH'
  | 'AUDIO_CHANNELS_FULL';

export type WarningSeverity = 'info' | 'warning' | 'critical';

/** رکورد یک هشدار عملکرد */
export interface PerformanceWarningEntry {
  readonly id: string;
  readonly type: WarningType;
  readonly message: string;
  readonly severity: WarningSeverity;
  readonly timestamp: number;
  readonly section: string;
  readonly suggestion: string;
}

/** اطلاعات سخت‌افزاری GPU کشف‌شده */
export interface GPUInfo {
  readonly vendor: string;
  readonly architecture: string;
  readonly description: string;
  readonly backend: 'WebGPU' | 'WebGL2' | 'Unknown';
  readonly maxTextureSize: number;
  readonly maxTextures: number;
  readonly maxBuffers: number;
  readonly maxDrawCalls: number;
  readonly supportsRayTracing: boolean;
  readonly supportsCompute: boolean;
}

/** رکورد تشخیص احتمالی نشت حافظه */
export interface MemoryLeak {
  readonly id: string;
  readonly location: string;
  readonly size: number;
  readonly timestamp: number;
  readonly stackTrace: string;
}

/** رکورد یک وظیفه طولانی در رشته اصلی CPU */
export interface LongTask {
  readonly timestamp: number;
  readonly duration: number;
  readonly stackTrace: string;
}

/** مقایسه یک پریست در نتایج بنچمارک */
export interface PresetBenchmarkComparison {
  readonly preset: QualityPresetName;
  readonly labelFa: string;
  readonly estimatedFPS: number;
  readonly estimatedFrameTime: number;
}

/** نتیجه کامل اجرای بنچمارک عملکرد */
export interface BenchmarkResult {
  readonly timestamp: number;
  readonly durationSeconds: number;
  readonly sampleCount: number;
  readonly averageFPS: number;
  readonly minFPS: number;
  readonly maxFPS: number;
  readonly percentile1LowFPS: number;
  readonly averageFrameTime: number;
  readonly memoryUsedMB: number;
  readonly gpuUsagePercent: number;
  readonly score: number;
  readonly recommendedPreset: QualityPresetName;
  readonly comparisons: readonly PresetBenchmarkComparison[];
}

/** ورودی زنده آمار صحنه از موتور بازی به PerformanceManager */
export interface EnginePerformanceBridge {
  readonly getCameraPosition: () => Vec3;
  readonly getCanvas: () => HTMLCanvasElement | null;
  readonly getBackendName: () => string;
  readonly getEntityCounts: () => { active: number; visible: number };
  readonly getCrowdCount: () => number;
  readonly getParticleCount: () => number;
  readonly getLightCount: () => number;
  readonly getAudioChannels: () => number;
  readonly getRenderMetrics: () => { drawCalls: number; triangles: number; vertices: number; textures: number; buffers: number };
  readonly onApplyQuality?: (ev: import('@/quality/types').QualityApplyEvent) => void;
  readonly onSetCrowdTarget?: (count: number) => void;
  readonly onSetParticleLimit?: (count: number) => void;
  readonly onSetLODBias?: (bias: number) => void;
  readonly onSetCullingEnabled?: (enabled: boolean) => void;
  readonly onNotify?: (message: string, severity?: WarningSeverity) => void;
}
