/** سطح پیام لاگ در کنسول دیباگ */
export type DebugLogLevel = 'info' | 'warn' | 'error' | 'cmd';

/** رکورد یک خط لاگ کنسول دیباگ */
export interface DebugLogEntry {
  readonly timestamp: number;
  readonly level: DebugLogLevel;
  readonly text: string;
}

/** وابستگی‌ها و دستورات اجرایی کنسول دیباگ متصل به PerformanceManager و موتور بازی */
export interface DebugConsoleCallbacks {
  readonly getFPS: () => string;
  readonly getMemory: () => string;
  readonly getDrawCalls: () => string;
  readonly getTriangles: () => string;
  readonly setQuality: (preset: string) => string;
  readonly setLODBias: (bias: number) => string;
  readonly setCulling: (enabled: boolean) => string;
  readonly setCrowdCount: (count: number) => string;
  readonly setParticleCount: (count: number) => string;
  readonly profileSection: (section?: string) => string;
  readonly runBenchmark: () => string;
  readonly setStatsVisible: (visible: boolean) => string;
  readonly setWarningsVisible: (visible: boolean) => string;
}
