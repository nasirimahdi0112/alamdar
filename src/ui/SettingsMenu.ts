import type { AudioState } from '@/audio/types';
import {
  CLOTH_QUALITY_ITERATIONS,
  type ClothQuality,
  type DefaultCameraPreference,
  type GameSettings,
  type SubtitleSize,
} from '@/config/settings';
import { getStageEnvironment, type StageEnvironmentProfile } from '@/config/stageEnvironment';

type SettingsTabId = 'audio' | 'camera' | 'graphics' | 'display';

const SETTINGS_TABS: readonly { readonly id: SettingsTabId; readonly label: string }[] = [
  { id: 'audio', label: '🔊 صدا' },
  { id: 'camera', label: '🎥 دوربین و کنترل' },
  { id: 'graphics', label: '✨ گرافیک و سینمایی' },
  { id: 'display', label: '🧭 نمایش و HUD' },
];

/**
 * منوی اختصاصی تنظیمات بازی (SettingsMenu):
 * مدیریت تنظیمات شخصی بازیکن همراه با کارت شفاف نمایش فاکتورهای محیطی تعیین‌شده توسط مرحله فعلی
 */
export class SettingsMenu {
  private readonly backdrop: HTMLDivElement;
  private readonly bodyEl: HTMLDivElement;
  private readonly stageBannerEl: HTMLDivElement;
  private readonly tabButtons: Map<SettingsTabId, HTMLButtonElement> = new Map();

  private activeTab: SettingsTabId = 'audio';
  private visible = false;
  private currentSettings: GameSettings | null = null;
  private stageProfile: StageEnvironmentProfile = getStageEnvironment(1);
  private onChange: ((settings: GameSettings) => void) | null = null;
  private onReset: (() => GameSettings) | null = null;
  private onOpenQuality: (() => void) | null = null;
  private onResetProgress: (() => void) | null = null;

  public constructor(parent: HTMLElement = document.body) {
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'settings-backdrop hidden';
    this.backdrop.setAttribute('dir', 'rtl');
    this.backdrop.addEventListener('click', (ev) => {
      if (ev.target === this.backdrop) this.hide();
    });

    const modal = document.createElement('div');
    modal.className = 'settings-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', 'تنظیمات بازی');

    const header = document.createElement('div');
    header.className = 'settings-header';
    const titleWrap = document.createElement('div');
    titleWrap.className = 'settings-title-wrap';
    const title = document.createElement('h2');
    title.className = 'settings-title';
    title.textContent = '⚙️ تنظیمات بازی';
    const subtitle = document.createElement('span');
    subtitle.className = 'settings-subtitle';
    subtitle.textContent = 'تنظیمات شخصی به صورت آنی اعمال و ذخیره می‌شوند';
    titleWrap.append(title, subtitle);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'settings-close-btn';
    closeBtn.textContent = '✕ بستن (Esc)';
    closeBtn.onclick = () => this.hide();
    header.append(titleWrap, closeBtn);

    const tabsBar = document.createElement('div');
    tabsBar.className = 'settings-tabs';
    for (const tab of SETTINGS_TABS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'settings-tab-btn';
      btn.textContent = tab.label;
      btn.onclick = () => {
        this.activeTab = tab.id;
        this.updateTabButtons();
        this.renderActiveTab();
      };
      this.tabButtons.set(tab.id, btn);
      tabsBar.appendChild(btn);
    }

    this.bodyEl = document.createElement('div');
    this.bodyEl.className = 'settings-body';
    this.stageBannerEl = document.createElement('div');
    this.stageBannerEl.className = 'settings-stage-banner';

    const footer = document.createElement('div');
    footer.className = 'settings-footer';
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'settings-reset-btn';
    resetBtn.textContent = '↺ بازگردانی به پیش‌فرض';
    resetBtn.onclick = () => {
      if (this.onReset) {
        this.currentSettings = this.onReset();
        this.renderActiveTab();
      }
    };
    const doneBtn = document.createElement('button');
    doneBtn.type = 'button';
    doneBtn.className = 'settings-done-btn';
    doneBtn.textContent = 'تأیید و ادامه';
    doneBtn.onclick = () => this.hide();
    footer.append(resetBtn, doneBtn);

    modal.append(header, tabsBar, this.bodyEl, this.stageBannerEl, footer);
    this.backdrop.appendChild(modal);
    parent.appendChild(this.backdrop);

    this.updateTabButtons();
    this.renderStageBanner();
  }

  public bindCallbacks(onChange: (settings: GameSettings) => void, onReset: () => GameSettings): void {
    this.onChange = onChange;
    this.onReset = onReset;
  }

  public setOpenQualitySettingsCallback(cb: () => void): void { this.onOpenQuality = cb; }
  public setResetProgressCallback(cb: () => void): void { this.onResetProgress = cb; }

  public setStageEnvironment(profile: StageEnvironmentProfile): void {
    this.stageProfile = profile;
    this.renderStageBanner();
  }

  public show(settings: GameSettings): void {
    this.currentSettings = settings;
    this.visible = true;
    this.backdrop.classList.remove('hidden');
    this.renderActiveTab();
    this.renderStageBanner();
  }

  public hide(): void {
    this.visible = false;
    this.backdrop.classList.add('hidden');
  }

  public toggle(settings: GameSettings): void {
    if (this.visible) this.hide();
    else this.show(settings);
  }

  public isVisible(): boolean {
    return this.visible;
  }

  public dispose(): void {
    this.backdrop.remove();
  }

  private emitChange(): void {
    if (this.currentSettings && this.onChange) this.onChange(this.currentSettings);
  }

  private updateTabButtons(): void {
    for (const [id, btn] of this.tabButtons.entries()) {
      btn.classList.toggle('active', id === this.activeTab);
    }
  }

  private renderActiveTab(): void {
    this.bodyEl.textContent = '';
    const s = this.currentSettings;
    if (!s) return;

    if (this.activeTab === 'audio') this.renderAudioTab(s);
    else if (this.activeTab === 'camera') this.renderCameraTab(s);
    else if (this.activeTab === 'graphics') this.renderGraphicsTab(s);
    else this.renderDisplayTab(s);
  }

  private renderAudioTab(s: GameSettings): void {
    const pct = (v: number): string => `${this.toFa(Math.round(v * 100))}٪`;
    this.addToggle('قطع کامل صدا', 'خاموش کردن سریع تمام کانال‌های صوتی بازی (کلید U)', s.muted, (v) => {
      s.muted = v;
      this.emitChange();
    });
    this.addSegment<AudioState>(
      'حالت صوتی',
      'ترکیب لایه‌های موسیقی، محیط شب و جلوه‌های صوتی',
      [
        { value: 'full', label: 'کامل' },
        { value: 'ambient', label: 'محیطی' },
        { value: 'cinematic', label: 'سینمایی' },
        { value: 'silent', label: 'بی‌صدا' },
      ],
      s.audioState,
      (v) => {
        s.audioState = v;
        this.emitChange();
      }
    );
    this.addSlider('صدای کل (Master)', 'بلندی کل خروجی صوتی بازی', s.masterVolume, 0, 1, 0.05, pct, (v) => {
      s.masterVolume = v;
      this.emitChange();
    });
    this.addSlider('موسیقی متن', 'بلندی موسیقی حماسی و مقامی شبانه', s.musicVolume, 0, 1, 0.05, pct, (v) => {
      s.musicVolume = v;
      this.emitChange();
    });
    this.addSlider('محیط شب و باد', 'صدای وزش باد، شهر شبانه و باران/برف', s.ambientVolume, 0, 1, 0.05, pct, (v) => {
      s.ambientVolume = v;
      this.emitChange();
    });
    this.addSlider('جلوه‌های صوتی (SFX)', 'صدای قدم‌ها، اهتزاز پرچم، پرش و تعامل', s.sfxVolume, 0, 1, 0.05, pct, (v) => {
      s.sfxVolume = v;
      this.emitChange();
    });
    this.addSlider('صدای جمعیت و شعارها', 'شدت همهمه و شعارهای جمعی میدان', s.crowdVolume, 0, 1, 0.05, pct, (v) => {
      s.crowdVolume = v;
      this.emitChange();
    });
  }

  private renderCameraTab(s: GameSettings): void {
    this.addSegment<DefaultCameraPreference>(
      'نمای پیش‌فرض دوربین',
      'نمای اولیه دوربین پس از انتخاب شخصیت (تغییر در بازی با C)',
      [
        { value: 'third_person', label: 'سوم‌شخص' },
        { value: 'first_person', label: 'اول‌شخص' },
      ],
      s.defaultCameraMode,
      (v) => {
        s.defaultCameraMode = v;
        this.emitChange();
      }
    );
    this.addSlider('زاویه دید (FOV)', 'گستردگی میدان دید صحنه سه‌بعدی', s.cameraFov, 45, 85, 1, (v) => `${this.toFa(Math.round(v))}°`, (v) => {
      s.cameraFov = v;
      this.emitChange();
    });
    this.addSlider('حساسیت ماوس', 'سرعت چرخش دوربین هنگام کشیدن ماوس', s.mouseSensitivity, 0.3, 2.0, 0.1, (v) => `${this.toFa(v.toFixed(1))}×`, (v) => {
      s.mouseSensitivity = v;
      this.emitChange();
    });
    this.addSlider('نرمی حرکت دوربین', 'سرعت تعقیب شخصیت توسط دوربین', s.cameraSmoothness, 4, 18, 1, (v) => this.toFa(Math.round(v)), (v) => {
      s.cameraSmoothness = v;
      this.emitChange();
    });
    this.addToggle('معکوس کردن محور عمودی ماوس', 'برعکس کردن جهت بالا/پایین چرخش دوربین', s.invertY, (v) => {
      s.invertY = v;
      this.emitChange();
    });
  }

  private renderGraphicsTab(s: GameSettings): void {
    this.addSegment<ClothQuality>(
      'کیفیت فیزیک پارچه پرچم',
      'دقت شبیه‌سازی موج پارچه پرچم (بالاتر = نرم‌تر و دقیق‌تر)',
      [
        { value: 'low', label: 'پایین' },
        { value: 'medium', label: 'متوسط' },
        { value: 'high', label: 'بالا' },
      ],
      s.clothQuality,
      (v) => {
        s.clothQuality = v;
        s.clothIterations = CLOTH_QUALITY_ITERATIONS[v];
        this.emitChange();
      }
    );
    this.addToggle('دانه فیلم سینمایی (Film Grain)', 'بافت سینمایی ظریف روی کات‌سین‌ها', s.enableFilmGrain, (v) => {
      s.enableFilmGrain = v;
      this.emitChange();
    });
    this.addToggle('سایه‌روشن حاشیه (Vignette)', 'تیرگی ملایم لبه‌های تصویر در نماهای سینمایی', s.enableVignette, (v) => {
      s.enableVignette = v;
      this.emitChange();
    });
    this.addToggle('درخشش لنز (Lens Flare)', 'بازتاب نور چراغ‌ها و ماه در دوربین سینمایی', s.enableLensFlare, (v) => {
      s.enableLensFlare = v;
      this.emitChange();
    });
    this.addToggle('عمق میدان (Depth of Field)', 'فوکوس سینمایی روی سوژه در کات‌سین‌ها', s.enableDof, (v) => {
      s.enableDof = v;
      this.emitChange();
    });
    this.addToggle('محو حرکتی (Motion Blur)', 'حس پویایی در حرکات سریع دوربین سینمایی', s.enableMotionBlur, (v) => {
      s.enableMotionBlur = v;
      this.emitChange();
    });
    if (this.onOpenQuality) {
      const row = this.createRow('تنظیمات پیشرفته کیفیت و عملکرد (F5)', 'پریست‌های گرافیکی، رزولوشن پویا، سایه‌ها، ضدالیاس و محدودیت فریم');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'settings-done-btn';
      btn.textContent = 'باز کردن کیفیت و عملکرد';
      btn.onclick = () => {
        this.hide();
        this.onOpenQuality?.();
      };
      row.appendChild(btn);
      this.bodyEl.appendChild(row);
    }
  }

  private renderDisplayTab(s: GameSettings): void {
    this.addToggle('نمایش شمارنده FPS', 'نمایش نرخ فریم و موتور گرافیکی در بالا-چپ', s.showFps, (v) => {
      s.showFps = v;
      this.emitChange();
    });
    this.addToggle('نمایش مینی‌مپ شهر', 'نقشه زنده خیابان‌ها و نشانگر مأموریت‌ها', s.showMinimap, (v) => {
      s.showMinimap = v;
      this.emitChange();
    });
    this.addToggle('نمایش موج‌نگار صدا', 'ویژوالایزر دایره‌ای زنده صدا', s.showAudioVisualizer, (v) => {
      s.showAudioVisualizer = v;
      this.emitChange();
    });
    this.addToggle('نمایش راهنمای کلیدها', 'نوار راهنمای کلیدهای کنترل در پایین-راست', s.showControlHints, (v) => {
      s.showControlHints = v;
      this.emitChange();
    });
    this.addToggle('نقشه حرارتی تراکم جمعیت', 'لایه حرارتی جمعیت روی مینی‌مپ (کلید F6)', s.showCrowdHeatmap, (v) => {
      s.showCrowdHeatmap = v;
      this.emitChange();
    });
    this.addSegment<SubtitleSize>(
      'اندازه زیرنویس سینمایی',
      'اندازه قلم زیرنویس فارسی در کات‌سین‌ها',
      [
        { value: 'small', label: 'کوچک' },
        { value: 'medium', label: 'متوسط' },
        { value: 'large', label: 'بزرگ' },
      ],
      s.subtitleSize,
      (v) => {
        s.subtitleSize = v;
        this.emitChange();
      }
    );
    if (this.onResetProgress) {
      const row = this.createRow('شروع بازی جدید (پاک‌سازی پیشرفت)', 'بازنشانی داستان، مأموریت‌ها و ۲۰۰ شب از شب اول (با حفظ تنظیمات)');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'settings-reset-btn';
      btn.textContent = 'شروع از شب اول';
      let armed = false;
      btn.onclick = () => {
        if (!armed) { armed = true; btn.textContent = '⚠️ کلیک مجدد برای تأیید'; return; }
        this.onResetProgress?.();
      };
      row.appendChild(btn);
      this.bodyEl.appendChild(row);
    }
  }

  private renderStageBanner(): void {
    const p = this.stageProfile;
    this.stageBannerEl.textContent = '';

    const header = document.createElement('div');
    header.className = 'settings-stage-header';
    const heading = document.createElement('span');
    heading.textContent = `🌍 محیط اپیزود ${this.toFa(p.episodeNumber)}: «${p.title}»`;
    const lock = document.createElement('span');
    lock.className = 'settings-stage-lock';
    lock.textContent = 'تعیین خودکار توسط مرحله';
    header.append(heading, lock);

    const chips = document.createElement('div');
    chips.className = 'settings-stage-chips';
    for (const txt of [
      `آب‌وهوا: ${p.weatherLabel}`,
      `باد: ${this.toFa(p.windStrength.toFixed(1))} (${p.windDirectionLabel})`,
      `جمعیت: ${p.crowdScaleLabel}`,
    ]) {
      const chip = document.createElement('span');
      chip.className = 'settings-stage-chip';
      chip.textContent = txt;
      chips.appendChild(chip);
    }

    const note = document.createElement('div');
    note.className = 'settings-stage-note';
    note.textContent = p.atmosphereNote;
    this.stageBannerEl.append(header, chips, note);
  }

  private addSlider(
    label: string,
    desc: string,
    value: number,
    min: number,
    max: number,
    step: number,
    formatValue: (v: number) => string,
    onInput: (v: number) => void
  ): void {
    const row = this.createRow(label, desc);
    const wrap = document.createElement('div');
    wrap.className = 'settings-control-slider';
    const input = document.createElement('input');
    input.type = 'range';
    input.className = 'settings-range';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.value = String(value);
    const badge = document.createElement('span');
    badge.className = 'settings-value-badge';
    badge.textContent = formatValue(value);
    input.oninput = () => {
      const next = Number(input.value);
      badge.textContent = formatValue(next);
      onInput(next);
    };
    wrap.append(input, badge);
    row.appendChild(wrap);
    this.bodyEl.appendChild(row);
  }

  private addToggle(label: string, desc: string, checked: boolean, onToggle: (val: boolean) => void): void {
    const row = this.createRow(label, desc);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = checked ? 'settings-toggle on' : 'settings-toggle';
    btn.setAttribute('aria-pressed', String(checked));
    let state = checked;
    btn.onclick = () => {
      state = !state;
      btn.classList.toggle('on', state);
      btn.setAttribute('aria-pressed', String(state));
      onToggle(state);
    };
    row.appendChild(btn);
    this.bodyEl.appendChild(row);
  }

  private addSegment<T extends string>(
    label: string,
    desc: string,
    options: readonly { readonly value: T; readonly label: string }[],
    selected: T,
    onSelect: (val: T) => void
  ): void {
    const row = this.createRow(label, desc);
    const seg = document.createElement('div');
    seg.className = 'settings-segment';
    const buttons: HTMLButtonElement[] = [];
    for (const opt of options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = opt.value === selected ? 'settings-seg-btn active' : 'settings-seg-btn';
      btn.textContent = opt.label;
      btn.onclick = () => {
        for (const b of buttons) b.classList.remove('active');
        btn.classList.add('active');
        onSelect(opt.value);
      };
      buttons.push(btn);
      seg.appendChild(btn);
    }
    row.appendChild(seg);
    this.bodyEl.appendChild(row);
  }

  private createRow(label: string, desc: string): HTMLDivElement {
    const row = document.createElement('div');
    row.className = 'settings-row';
    const info = document.createElement('div');
    info.className = 'settings-row-info';
    const labelEl = document.createElement('span');
    labelEl.className = 'settings-row-label';
    labelEl.textContent = label;
    const descEl = document.createElement('span');
    descEl.className = 'settings-row-desc';
    descEl.textContent = desc;
    info.append(labelEl, descEl);
    row.appendChild(info);
    return row;
  }

  private toFa(val: number | string): string {
    return String(val).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)] ?? d);
  }
}
