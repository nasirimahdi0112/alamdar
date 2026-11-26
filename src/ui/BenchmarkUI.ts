import type { QualityPresetName } from '@/config/performanceConfig';
import type { BenchmarkSystem } from '@/performance/BenchmarkSystem';
import type { BenchmarkResult } from '@/performance/types';

/**
 * رابط کاربری تمام‌صفحه بنچمارک (کلید F3):
 * اجرای آزمون زنده عملکرد، نوار پیشرفت، جدول مقایسه ۵ پریست و پیشنهاد بهترین پریست سخت‌افزاری
 */
export class BenchmarkUI {
  private readonly benchmarkSystem: BenchmarkSystem;
  private readonly backdrop: HTMLDivElement;
  private readonly progressWrap: HTMLDivElement;
  private readonly progressFill: HTMLDivElement;
  private readonly progressLabel: HTMLDivElement;
  private readonly resultsEl: HTMLDivElement;
  private readonly startBtn: HTMLButtonElement;

  private visible = false;
  private onApplyRecommended: ((preset: QualityPresetName) => void) | null = null;

  public constructor(benchmarkSystem: BenchmarkSystem, parent: HTMLElement = document.body) {
    this.benchmarkSystem = benchmarkSystem;

    this.backdrop = document.createElement('div');
    this.backdrop.className = 'perf-modal-backdrop hidden';
    this.backdrop.setAttribute('role', 'dialog');
    this.backdrop.setAttribute('aria-modal', 'true');

    const modal = document.createElement('div');
    modal.className = 'perf-modal';

    const header = document.createElement('div');
    header.className = 'perf-modal-header';
    const titleWrap = document.createElement('div');
    const title = document.createElement('h2');
    title.className = 'perf-modal-title';
    title.textContent = 'بنچمارک و ارزیابی عملکرد سیستم';
    const sub = document.createElement('div');
    sub.className = 'perf-modal-sub';
    sub.textContent = 'اندازه‌گیری دقیق فریم‌ریت، پایداری ۱٪ پایین، مصرف حافظه و پیشنهاد بهترین پریست کیفیت';
    titleWrap.append(title, sub);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'perf-btn-ghost';
    closeBtn.textContent = 'بستن (Esc)';
    closeBtn.addEventListener('click', () => this.hide());
    header.append(titleWrap, closeBtn);

    const body = document.createElement('div');
    body.className = 'perf-modal-body';

    this.progressWrap = document.createElement('div');
    this.progressWrap.className = 'bench-progress-wrap hidden';
    this.progressLabel = document.createElement('div');
    this.progressLabel.className = 'bench-progress-label';
    const track = document.createElement('div');
    track.className = 'bench-progress-track';
    this.progressFill = document.createElement('div');
    this.progressFill.className = 'bench-progress-fill';
    track.appendChild(this.progressFill);
    this.progressWrap.append(this.progressLabel, track);

    this.resultsEl = document.createElement('div');
    this.resultsEl.className = 'bench-results';
    this.resultsEl.innerHTML =
      '<div class="perf-info-card">برای شروع آزمون ۴ ثانیه‌ای روی صحنه زنده شهر، دکمه «شروع بنچمارک» را بزنید.</div>';

    body.append(this.progressWrap, this.resultsEl);

    const footer = document.createElement('div');
    footer.className = 'perf-modal-footer';
    const hint = document.createElement('span');
    hint.className = 'perf-modal-sub';
    hint.textContent = 'میانبر سریع: F3 · دستور کنسول: benchmark';
    this.startBtn = document.createElement('button');
    this.startBtn.type = 'button';
    this.startBtn.className = 'perf-btn-primary';
    this.startBtn.textContent = 'شروع بنچمارک';
    this.startBtn.addEventListener('click', () => {
      void this.startBenchmark();
    });
    footer.append(hint, this.startBtn);

    modal.append(header, body, footer);
    this.backdrop.appendChild(modal);
    this.backdrop.addEventListener('click', (ev) => {
      if (ev.target === this.backdrop && !this.benchmarkSystem.isRunning()) this.hide();
    });
    parent.appendChild(this.backdrop);
  }

  public setOnApplyRecommended(cb: (preset: QualityPresetName) => void): void {
    this.onApplyRecommended = cb;
  }

  public show(autoRun = false): void {
    this.visible = true;
    this.backdrop.classList.remove('hidden');
    const last = this.benchmarkSystem.getLastResult();
    if (last && !autoRun) {
      this.displayResults(last);
    }
    if (autoRun && !this.benchmarkSystem.isRunning()) {
      void this.startBenchmark();
    }
  }

  public hide(): void {
    this.visible = false;
    this.backdrop.classList.add('hidden');
  }

  public isVisible(): boolean {
    return this.visible;
  }

  public async startBenchmark(): Promise<BenchmarkResult> {
    this.startBtn.disabled = true;
    this.startBtn.textContent = 'در حال اجرا...';
    this.progressWrap.classList.remove('hidden');
    this.progressFill.style.width = '0%';
    this.progressLabel.textContent = 'شروع نمونه‌برداری فریم‌ها...';

    try {
      const result = await this.benchmarkSystem.runBenchmark(4.0, (p, text) => {
        this.progressFill.style.width = `${Math.round(p * 100)}%`;
        this.progressLabel.textContent = `${text} (${Math.round(p * 100)}٪)`;
      });
      this.displayResults(result);
      return result;
    } finally {
      this.startBtn.disabled = false;
      this.startBtn.textContent = 'اجرای مجدد بنچمارک';
    }
  }

  public displayResults(result: BenchmarkResult): void {
    this.progressWrap.classList.add('hidden');
    this.resultsEl.innerHTML = '';

    const metricsGrid = document.createElement('div');
    metricsGrid.className = 'bench-metrics-grid';
    const items: ReadonlyArray<{ label: string; value: string }> = [
      { label: 'میانگین FPS', value: `${result.averageFPS}` },
      { label: 'حداقل / ۱٪ پایین', value: `${result.minFPS} / ${result.percentile1LowFPS}` },
      { label: 'حداکثر FPS', value: `${result.maxFPS}` },
      { label: 'میانگین زمان فریم', value: `${result.averageFrameTime} ms` },
      { label: 'مصرف حافظه', value: `${result.memoryUsedMB} MB` },
      { label: 'بار تخمینی GPU', value: `${result.gpuUsagePercent}٪` },
    ];
    for (const m of items) {
      const box = document.createElement('div');
      box.className = 'bench-metric-item';
      const lbl = document.createElement('span');
      lbl.className = 'bench-metric-label';
      lbl.textContent = m.label;
      const val = document.createElement('span');
      val.className = 'bench-metric-value';
      val.textContent = m.value;
      box.append(lbl, val);
      metricsGrid.appendChild(box);
    }

    const recBar = document.createElement('div');
    recBar.className = 'bench-rec-bar';
    const recText = document.createElement('div');
    recText.textContent = `امتیاز سیستم: ${result.score} · پریست پیشنهادی برای ۶۰ فریم پایدار: ${result.recommendedPreset.toUpperCase()}`;
    const applyRecBtn = document.createElement('button');
    applyRecBtn.type = 'button';
    applyRecBtn.className = 'perf-btn-primary';
    applyRecBtn.textContent = `اعمال پریست ${result.recommendedPreset.toUpperCase()}`;
    applyRecBtn.addEventListener('click', () => {
      this.onApplyRecommended?.(result.recommendedPreset);
      this.hide();
    });
    recBar.append(recText, applyRecBtn);

    const table = document.createElement('div');
    table.className = 'bench-compare-list';
    for (const c of result.comparisons) {
      const row = document.createElement('div');
      row.className = `bench-compare-row${c.preset === result.recommendedPreset ? ' recommended' : ''}`;
      const name = document.createElement('span');
      name.textContent = c.labelFa;
      const est = document.createElement('span');
      est.className = 'bench-mono';
      est.textContent = `~${c.estimatedFPS} FPS (${c.estimatedFrameTime}ms)`;
      row.append(name, est);
      table.appendChild(row);
    }

    this.resultsEl.append(metricsGrid, recBar, table);
  }

  public dispose(): void {
    this.backdrop.remove();
  }
}
