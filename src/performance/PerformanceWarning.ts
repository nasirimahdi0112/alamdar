import PERFORMANCE_CONFIG from '@/config/performanceConfig';
import type { PerformanceStats } from './PerformanceStats';
import type { PerformanceWarningEntry, WarningSeverity, WarningType } from './types';

const WARNING_SUGGESTIONS: Readonly<Record<WarningType, string>> = {
  LOW_FPS: 'پیشنهاد: کلید F2 برای کاهش پریست کیفیت یا F4 برای بهینه‌سازی خودکار.',
  HIGH_FRAME_TIME: 'پیشنهاد: بخش‌های کند را در کنسول (`) با دستور profile بررسی کنید.',
  MEMORY_PRESSURE: 'پیشنهاد: آزادسازی کش منابع یا کاهش کیفیت تکسچرها.',
  GPU_BOTTLENECK: 'پیشنهاد: کاهش رزولوشن رندر یا غیرفعال کردن پس‌پردازش سنگین.',
  CPU_BOTTLENECK: 'پیشنهاد: کاهش سقف جمعیت فعال یا نرخ به‌روزرسانی AI.',
  TOO_MANY_DRAW_CALLS: 'پیشنهاد: ادغام مش‌ها و فعال نگه‌داشتن Instancing.',
  TEXTURE_MEMORY_HIGH: 'پیشنهاد: کاهش کیفیت تکسچرها در تنظیمات کیفیت.',
  AUDIO_CHANNELS_FULL: 'پیشنهاد: کاهش تعداد صداهای همزمان یا محدودسازی شعاع صدا.',
};

/**
 * تشخیص هوشمند ۸ نوع مشکل عملکرد و گزارش هشدارهای فعال با زمان‌بندی ضد-تکرار (Debounce)
 */
export class PerformanceWarning {
  private readonly warnings: PerformanceWarningEntry[] = [];
  private readonly maxWarnings = 40;
  private readonly warningThresholds: Map<WarningType, number> = new Map();
  private readonly lastTriggeredAt: Map<WarningType, number> = new Map();
  private enabled = true;
  private counter = 0;
  private onWarningCallback: ((entry: PerformanceWarningEntry) => void) | null = null;

  public init(): void {
    this.warningThresholds.set('LOW_FPS', PERFORMANCE_CONFIG.FRAME_RATE.MIN_FPS);
    this.warningThresholds.set('HIGH_FRAME_TIME', PERFORMANCE_CONFIG.PROFILING.CRITICAL_THRESHOLD_MS);
    this.warningThresholds.set('MEMORY_PRESSURE', 80);
    this.warningThresholds.set('GPU_BOTTLENECK', 90);
    this.warningThresholds.set('CPU_BOTTLENECK', 90);
    this.warningThresholds.set('TOO_MANY_DRAW_CALLS', 500);
    this.warningThresholds.set('TEXTURE_MEMORY_HIGH', PERFORMANCE_CONFIG.MEMORY.MAX_TEXTURE_MEMORY_MB * 0.85);
    this.warningThresholds.set('AUDIO_CHANNELS_FULL', 0.9);
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setOnWarning(cb: (entry: PerformanceWarningEntry) => void): void {
    this.onWarningCallback = cb;
  }

  /** بررسی آمار فریم و ثبت هشدار در صورت عبور از آستانه */
  public update(stats: PerformanceStats): void {
    if (!this.enabled) return;

    const minFps = this.warningThresholds.get('LOW_FPS') ?? 30;
    const maxMs = this.warningThresholds.get('HIGH_FRAME_TIME') ?? 33;
    const maxMemPct = this.warningThresholds.get('MEMORY_PRESSURE') ?? 80;
    const maxGpu = this.warningThresholds.get('GPU_BOTTLENECK') ?? 90;
    const maxCpu = this.warningThresholds.get('CPU_BOTTLENECK') ?? 90;
    const maxDc = this.warningThresholds.get('TOO_MANY_DRAW_CALLS') ?? 500;
    const maxTexMb = this.warningThresholds.get('TEXTURE_MEMORY_HIGH') ?? 435;

    if (stats.fps > 1 && stats.fps < minFps) {
      this.addWarning('LOW_FPS', `افت فریم‌ریت (${Math.round(stats.fps)} FPS)`, 'render', 'critical');
    }
    if (stats.frameTime > maxMs) {
      this.addWarning('HIGH_FRAME_TIME', `زمان فریم بالا (${stats.frameTime.toFixed(1)}ms)`, 'frame', 'warning');
    }
    const memPct = stats.memoryTotal > 0 ? (stats.memoryUsed / stats.memoryTotal) * 100 : 0;
    if (memPct > maxMemPct) {
      this.addWarning('MEMORY_PRESSURE', `مصرف حافظه بالا (${Math.round(memPct)}٪)`, 'memory', 'critical');
    }
    if (stats.gpuUsage > maxGpu) {
      this.addWarning('GPU_BOTTLENECK', `فشار بالای کارت گرافیک (${Math.round(stats.gpuUsage)}٪)`, 'gpu', 'warning');
    }
    if (stats.cpuUsage > maxCpu) {
      this.addWarning('CPU_BOTTLENECK', `فشار بالای پردازنده (${Math.round(stats.cpuUsage)}٪)`, 'cpu', 'warning');
    }
    if (stats.drawCalls > maxDc) {
      this.addWarning('TOO_MANY_DRAW_CALLS', `تعداد Draw Call بالا (${stats.drawCalls})`, 'render', 'warning');
    }
    if (stats.textureMemoryMB > maxTexMb) {
      this.addWarning('TEXTURE_MEMORY_HIGH', `حافظه تکسچر بالا (${Math.round(stats.textureMemoryMB)}MB)`, 'textures', 'warning');
    }
    if (stats.maxAudioChannels > 0 && stats.audioChannels / stats.maxAudioChannels >= 0.9) {
      this.addWarning('AUDIO_CHANNELS_FULL', 'ظرفیت کانال‌های صوتی نزدیک به تکمیل است', 'audio', 'info');
    }
  }

  public addWarning(
    type: WarningType,
    message: string,
    section: string,
    severity: WarningSeverity = 'warning'
  ): void {
    const now = Date.now();
    const last = this.lastTriggeredAt.get(type) ?? 0;
    if (now - last < 6000) return; // جلوگیری از سیل هشدارهای تکراری
    this.lastTriggeredAt.set(type, now);

    this.counter++;
    const entry: PerformanceWarningEntry = {
      id: `warn_${this.counter}`,
      type,
      message,
      severity,
      timestamp: now,
      section,
      suggestion: WARNING_SUGGESTIONS[type],
    };
    this.warnings.push(entry);
    if (this.warnings.length > this.maxWarnings) this.warnings.shift();
    this.onWarningCallback?.(entry);
  }

  public getWarnings(): PerformanceWarningEntry[] {
    return this.warnings.slice();
  }

  /** هشدارهای ۱۵ ثانیه اخیر */
  public getActiveWarnings(): PerformanceWarningEntry[] {
    const cutoff = Date.now() - 15000;
    return this.warnings.filter((w) => w.timestamp >= cutoff);
  }

  public clearWarnings(): void {
    this.warnings.length = 0;
    this.lastTriggeredAt.clear();
  }

  public dispose(): void {
    this.clearWarnings();
    this.onWarningCallback = null;
  }
}
