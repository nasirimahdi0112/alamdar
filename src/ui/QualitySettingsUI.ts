import PERFORMANCE_CONFIG, { type QualityPresetName } from '@/config/performanceConfig';
import type { QualityManager } from '@/quality/QualityManager';
import type { GraphicsSettingKey } from '@/quality/types';

type QualityTabId = 'graphics' | 'performance' | 'audio' | 'advanced';

/**
 * رابط کاربری تمام‌صفحه تنظیمات کیفیت و عملکرد (پریست‌ها، رزولوشن، سایه، ضدالیاس، جمعیت، ذرات و محدودیت فریم)
 */
export class QualitySettingsUI {
  private readonly qualityManager: QualityManager;
  private readonly backdrop: HTMLDivElement;
  private readonly tabsEl: HTMLDivElement;
  private readonly bodyEl: HTMLDivElement;
  private readonly previewEl: HTMLDivElement;

  private activeTab: QualityTabId = 'graphics';
  private visible = false;
  private onAudioHint?: () => void;

  public constructor(qualityManager: QualityManager, parent: HTMLElement = document.body) {
    this.qualityManager = qualityManager;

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
    title.textContent = 'تنظیمات کیفیت و بهینه‌سازی عملکرد';
    const sub = document.createElement('div');
    sub.className = 'perf-modal-sub';
    sub.textContent = 'پریست‌های ۵گانه، رزولوشن پویا، محدودیت فریم و مدیریت منابع GPU/CPU';
    titleWrap.append(title, sub);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'perf-btn-ghost';
    closeBtn.textContent = 'بستن (Esc)';
    closeBtn.addEventListener('click', () => this.hide());
    header.append(titleWrap, closeBtn);

    this.tabsEl = document.createElement('div');
    this.tabsEl.className = 'perf-tabs';

    this.previewEl = document.createElement('div');
    this.previewEl.className = 'perf-preview-bar';

    this.bodyEl = document.createElement('div');
    this.bodyEl.className = 'perf-modal-body';

    const footer = document.createElement('div');
    footer.className = 'perf-modal-footer';
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'perf-btn-danger';
    resetBtn.textContent = 'بازنشانی خودکار';
    resetBtn.addEventListener('click', () => this.reset());

    const applyBtn = document.createElement('button');
    applyBtn.type = 'button';
    applyBtn.className = 'perf-btn-primary';
    applyBtn.textContent = 'اعمال و ذخیره';
    applyBtn.addEventListener('click', () => this.apply());
    footer.append(resetBtn, applyBtn);

    modal.append(header, this.tabsEl, this.previewEl, this.bodyEl, footer);
    this.backdrop.appendChild(modal);
    this.backdrop.addEventListener('click', (ev) => {
      if (ev.target === this.backdrop) this.hide();
    });
    parent.appendChild(this.backdrop);
  }

  public setOpenAudioSettingsCallback(cb: () => void): void {
    this.onAudioHint = cb;
  }

  public show(): void {
    this.visible = true;
    this.backdrop.classList.remove('hidden');
    this.render();
  }

  public hide(): void {
    this.visible = false;
    this.backdrop.classList.add('hidden');
  }

  public toggle(): void {
    if (this.visible) this.hide();
    else this.show();
  }

  public isVisible(): boolean {
    return this.visible;
  }

  public apply(): void {
    this.qualityManager.settings.save();
    this.qualityManager.emitApply();
    this.hide();
  }

  public reset(): void {
    const auto = this.qualityManager.autoDetect();
    this.qualityManager.setPreset(auto, true);
    this.render();
  }

  private render(): void {
    this.renderTabs();
    this.previewEl.textContent = `پریست فعال: ${this.qualityManager.getPresetLabel()} · ${this.qualityManager.settings.getFormattedSettings()}`;
    this.bodyEl.innerHTML = '';

    if (this.activeTab === 'graphics') {
      this.renderPresetRow();
      this.addSlider('مقیاس رزولوشن رندر', 'resolution', 0.5, 1.0, 0.05, (v) => `${Math.round(v * 100)}٪`);
      this.addSegmented('کیفیت سایه‌ها', 'shadowQuality', [
        { label: 'غیرفعال', value: 0 },
        { label: 'کم', value: 1 },
        { label: 'متوسط', value: 2 },
        { label: 'زیاد', value: 3 },
        { label: 'فوق‌العاده', value: 4 },
      ]);
      this.addSegmented('ضدالیاس (AA)', 'antiAliasing', [
        { label: 'غیرفعال', value: 0 },
        { label: '2x', value: 2 },
        { label: '4x', value: 4 },
        { label: '8x', value: 8 },
      ]);
      this.addSegmented('کیفیت تکسچرها', 'textureQuality', [
        { label: 'حداقل', value: 0 },
        { label: 'کم', value: 1 },
        { label: 'متوسط', value: 2 },
        { label: 'زیاد', value: 3 },
        { label: 'فوق‌العاده', value: 4 },
      ]);
    } else if (this.activeTab === 'performance') {
      this.addSlider('تراکم جمعیت قابل مشاهده', 'crowdDensity', 0.15, 1.0, 0.05, (v) => `${Math.round(v * 100)}٪`);
      this.addSlider('تراکم سیستم ذرات', 'particleDensity', 0.1, 1.0, 0.05, (v) => `${Math.round(v * 100)}٪`);
      this.addToggle('رزولوشن پویا (Dynamic Resolution)', this.qualityManager.dynamicResolution.isEnabled(), (on) => {
        this.qualityManager.dynamicResolution.setEnabled(on);
      });
      this.addToggle('کیفیت تطبیقی خودکار', this.qualityManager.adaptiveQuality.isEnabled(), (on) => {
        this.qualityManager.adaptiveQuality.setEnabled(on);
      });
      this.addSegmented('محدودیت فریم‌ریت', 'frameLimit', [
        { label: '۳۰ FPS', value: 30 },
        { label: '۶۰ FPS', value: 60 },
        { label: '۱۲۰ FPS', value: 120 },
        { label: 'نامحدود', value: 0 },
      ]);
      this.addSettingToggle('همگام‌سازی عمودی (VSync)', 'vsync');
    } else if (this.activeTab === 'audio') {
      const note = document.createElement('div');
      note.className = 'perf-info-card';
      note.textContent = 'بهینه‌سازی خودکار صدا (Distance Culling، اولویت‌بندی ۵ سطحی و Voice Stealing روی ۳۲ کانال همزمان) فعال است.';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'perf-btn-ghost';
      btn.textContent = 'باز کردن تنظیمات کامل صدای بازی (کلید O)';
      btn.addEventListener('click', () => {
        this.hide();
        this.onAudioHint?.();
      });
      this.bodyEl.append(note, btn);
    } else {
      this.addSlider('ضریب جزئیات فاصله (LOD Bias)', 'lodBias', 0.4, 1.5, 0.05, (v) => `${v.toFixed(2)}x`);
      this.addSettingToggle('پس‌پردازش سینمایی (Post-Processing)', 'postProcessing');
      this.addSettingToggle('درخشش نورها (Bloom)', 'bloom');
      this.addSettingToggle('عمق میدان (Depth of Field)', 'depthOfField');
      this.addSettingToggle('تاری حرکت (Motion Blur)', 'motionBlur');
      this.addSettingToggle('حاشیه تیره سینمایی (Vignette)', 'vignette');
      this.addSettingToggle('دانه فیلم سینمایی (Film Grain)', 'filmGrain');
    }
  }

  private renderTabs(): void {
    const tabs: ReadonlyArray<{ id: QualityTabId; label: string }> = [
      { id: 'graphics', label: 'گرافیک' },
      { id: 'performance', label: 'عملکرد' },
      { id: 'audio', label: 'صدا' },
      { id: 'advanced', label: 'پیشرفته' },
    ];
    this.tabsEl.innerHTML = '';
    for (const t of tabs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `perf-tab-btn${t.id === this.activeTab ? ' active' : ''}`;
      btn.textContent = t.label;
      btn.addEventListener('click', () => {
        this.activeTab = t.id;
        this.render();
      });
      this.tabsEl.appendChild(btn);
    }
  }

  private renderPresetRow(): void {
    const row = document.createElement('div');
    row.className = 'perf-row';
    const label = document.createElement('span');
    label.className = 'perf-row-label';
    label.textContent = 'پریست کیفیت کلی';
    const seg = document.createElement('div');
    seg.className = 'perf-segment';
    const active = this.qualityManager.getPreset();
    const names: readonly QualityPresetName[] = PERFORMANCE_CONFIG.QUALITY.PRESETS;
    const labels: Readonly<Record<QualityPresetName, string>> = {
      ultra: 'Ultra', high: 'High', medium: 'Medium', low: 'Low', minimum: 'Minimum',
    };
    for (const p of names) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `perf-seg-btn${p === active ? ' active' : ''}`;
      btn.textContent = labels[p];
      btn.addEventListener('click', () => {
        this.qualityManager.setPreset(p, true);
        this.render();
      });
      seg.appendChild(btn);
    }
    row.append(label, seg);
    this.bodyEl.appendChild(row);
  }

  private addSlider(
    labelText: string,
    key: GraphicsSettingKey,
    min: number,
    max: number,
    step: number,
    format: (v: number) => string
  ): void {
    const row = document.createElement('div');
    row.className = 'perf-row';
    const label = document.createElement('span');
    label.className = 'perf-row-label';
    label.textContent = labelText;

    const wrap = document.createElement('div');
    wrap.className = 'perf-slider-wrap';
    const input = document.createElement('input');
    input.type = 'range';
    input.className = 'perf-range';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    const val = Number(this.qualityManager.settings.getSetting(key));
    input.value = String(val);
    const valEl = document.createElement('span');
    valEl.className = 'perf-slider-val';
    valEl.textContent = format(val);

    input.addEventListener('input', () => {
      const n = Number(input.value);
      valEl.textContent = format(n);
      this.qualityManager.setSetting(key, n);
      this.previewEl.textContent = `پریست فعال: ${this.qualityManager.getPresetLabel()} · ${this.qualityManager.settings.getFormattedSettings()}`;
    });
    wrap.append(input, valEl);
    row.append(label, wrap);
    this.bodyEl.appendChild(row);
  }

  private addSegmented(
    labelText: string,
    key: GraphicsSettingKey,
    options: ReadonlyArray<{ label: string; value: number }>
  ): void {
    const row = document.createElement('div');
    row.className = 'perf-row';
    const label = document.createElement('span');
    label.className = 'perf-row-label';
    label.textContent = labelText;
    const seg = document.createElement('div');
    seg.className = 'perf-segment';
    const cur = Number(this.qualityManager.settings.getSetting(key));
    for (const opt of options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `perf-seg-btn${opt.value === cur ? ' active' : ''}`;
      btn.textContent = opt.label;
      btn.addEventListener('click', () => {
        this.qualityManager.setSetting(key, opt.value);
        this.render();
      });
      seg.appendChild(btn);
    }
    row.append(label, seg);
    this.bodyEl.appendChild(row);
  }

  private addSettingToggle(labelText: string, key: GraphicsSettingKey): void {
    const cur = Boolean(this.qualityManager.settings.getSetting(key));
    this.addToggle(labelText, cur, (on) => {
      this.qualityManager.setSetting(key, on);
      this.render();
    });
  }

  private addToggle(labelText: string, checked: boolean, onChange: (on: boolean) => void): void {
    const row = document.createElement('div');
    row.className = 'perf-row';
    const label = document.createElement('span');
    label.className = 'perf-row-label';
    label.textContent = labelText;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `perf-toggle-btn${checked ? ' on' : ''}`;
    btn.textContent = checked ? 'روشن' : 'خاموش';
    btn.addEventListener('click', () => {
      const next = !checked;
      onChange(next);
      this.render();
    });
    row.append(label, btn);
    this.bodyEl.appendChild(row);
  }

  public dispose(): void {
    this.backdrop.remove();
  }
}
