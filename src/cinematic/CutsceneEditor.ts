import { Vec3 } from '@/math/Vec3';
import type { CinematicManager } from './CinematicManager';
import { Cutscene } from './Cutscene';
import { CloseUpShot } from './shots/CloseUpShot';
import { CraneShot } from './shots/CraneShot';
import { DroneShot } from './shots/DroneShot';
import { OrbitShot } from './shots/OrbitShot';
import type { ColorPreset, CutsceneCategory, TransitionType } from './types';

const CATEGORY_LABELS: Record<CutsceneCategory, string> = {
  intro_outro: 'آغاز و پایان',
  episode: 'اپیزودها (۱ تا ۱۰)',
  character: 'شخصیت‌ها (۶ نفر)',
  event: 'رویدادهای شهری',
  ending: 'پایان‌بندی‌ها (۴ پایان)',
};

const COLOR_PRESET_LABELS: Record<ColorPreset, string> = {
  cold_night: 'شب سرد',
  epic: 'حماسی',
  sad: 'غم‌انگیز',
  memory: 'خاطره (سپیا)',
  storm: 'طوفان',
  neutral: 'طبیعی',
};

/**
 * ویرایشگر و تالار نمایش کات‌سین‌ها (CutsceneEditor):
 * مرور، پخش آنی، پیش‌نمایش افکت‌های سینمایی و ساخت نمای سفارشی تست (کلید F10)
 */
export class CutsceneEditor {
  private readonly manager: CinematicManager;
  private root: HTMLDivElement | null = null;
  private listEl: HTMLDivElement | null = null;
  private activeCategory: CutsceneCategory = 'episode';
  private selectedPreset: ColorPreset = 'epic';
  private selectedTransition: TransitionType = 'dissolve';
  private visible = false;

  public constructor(manager: CinematicManager) {
    this.manager = manager;
  }

  public init(parent: HTMLElement = document.body): void {
    if (this.root) return;

    const root = document.createElement('div');
    root.className = 'cinematic-editor-modal hidden';
    root.setAttribute('dir', 'rtl');

    const panel = document.createElement('div');
    panel.className = 'cinematic-editor-panel';

    // هدر پنجره تالار و ویرایشگر سینمایی
    const header = document.createElement('div');
    header.className = 'cinematic-editor-header';
    const title = document.createElement('h2');
    title.textContent = '🎬 تالار کات‌سین‌ها و کارگردان سینمایی';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'cinematic-editor-close';
    closeBtn.textContent = 'بستن (Esc)';
    closeBtn.addEventListener('click', () => this.hide());
    header.appendChild(title);
    header.appendChild(closeBtn);

    // تب‌های دسته‌بندی کات‌سین‌ها
    const tabs = document.createElement('div');
    tabs.className = 'cinematic-editor-tabs';
    (Object.keys(CATEGORY_LABELS) as CutsceneCategory[]).forEach((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cinematic-editor-tab';
      btn.dataset.cat = cat;
      btn.textContent = CATEGORY_LABELS[cat];
      btn.addEventListener('click', () => {
        this.activeCategory = cat;
        this.refreshList();
      });
      tabs.appendChild(btn);
    });

    // نوار ابزار تست افکت‌ها و نمای سفارشی
    const toolbar = document.createElement('div');
    toolbar.className = 'cinematic-editor-toolbar';

    const presetLabel = document.createElement('span');
    presetLabel.textContent = 'رنگ‌بندی:';
    toolbar.appendChild(presetLabel);

    (Object.keys(COLOR_PRESET_LABELS) as ColorPreset[]).forEach((preset) => {
      const pBtn = document.createElement('button');
      pBtn.type = 'button';
      pBtn.className = 'cinematic-chip-btn';
      pBtn.textContent = COLOR_PRESET_LABELS[preset];
      pBtn.addEventListener('click', () => {
        this.selectedPreset = preset;
        this.manager.effectsManager.applyColorPreset(preset);
      });
      toolbar.appendChild(pBtn);
    });

    const previewBtn = document.createElement('button');
    previewBtn.type = 'button';
    previewBtn.className = 'cinematic-preview-btn';
    previewBtn.textContent = '▶ اجرای سکانس تست دوربین (۴ نما + اسلوموشن)';
    previewBtn.addEventListener('click', () => {
      this.hide();
      void this.playCustomPreviewCutscene();
    });
    toolbar.appendChild(previewBtn);

    // فهرست کات‌سین‌ها
    const listEl = document.createElement('div');
    listEl.className = 'cinematic-editor-list';

    panel.appendChild(header);
    panel.appendChild(tabs);
    panel.appendChild(toolbar);
    panel.appendChild(listEl);
    root.appendChild(panel);
    parent.appendChild(root);

    this.root = root;
    this.listEl = listEl;
    this.refreshList();
  }

  /** ساخت و اجرای یک کات‌سین سفارشی ۴ نمایی با پیش‌تنظیم و ترنزیشن انتخابی کاربر */
  public async playCustomPreviewCutscene(): Promise<void> {
    const customId = 'editor_custom_preview';
    const custom = new Cutscene({
      id: customId,
      name: 'پیش‌نمایش کارگردان دوربین',
      description: 'سکانس سفارشی تولیدشده در ویرایشگر کات‌سین',
      category: 'event',
      episode: 1,
      act: 1,
      musicTrack: 'epic',
      colorPreset: this.selectedPreset,
      shots: [
        new OrbitShot({ id: 'ed_1', position: new Vec3(6, 4.8, 7), lookAt: new Vec3(0, 5.0, 0), orbitAngleDeg: 140, duration: 4, transitionIn: this.selectedTransition }),
        new CloseUpShot({ id: 'ed_2', position: new Vec3(2.4, 5.2, 4.2), lookAt: new Vec3(0.3, 5.2, 0), duration: 4, slowMotionFactor: 0.35, transitionIn: 'match_cut' }),
        new CraneShot({ id: 'ed_3', position: new Vec3(-8, 4.0, 16), lookAt: new Vec3(0, 4.5, 0), heightDelta: 12, duration: 4, transitionIn: 'whip_pan' }),
        new DroneShot({ id: 'ed_4', position: new Vec3(22, 18, 24), lookAt: new Vec3(0, 5, 0), sweepAngleDeg: 65, duration: 4, transitionOut: 'fade' }),
      ],
      dialogues: [
        { id: 'ed_d1', speaker: 'راوی', text: 'پیش‌نمایش دوربین سینمایی، عمق میدان، اسلوموشن و رنگ‌بندی انتخابی شما.', startTime: 0.8, duration: 5.5 },
      ],
    });
    this.manager.registerCutscene(custom);
    await this.manager.playCutscene(customId);
  }

  public show(): void {
    this.visible = true;
    this.root?.classList.remove('hidden');
    this.refreshList();
  }

  public hide(): void {
    this.visible = false;
    this.root?.classList.add('hidden');
  }

  public toggle(): void {
    if (this.visible) this.hide();
    else this.show();
  }

  public isVisible(): boolean {
    return this.visible;
  }

  private refreshList(): void {
    if (!this.root || !this.listEl) return;
    this.root.querySelectorAll<HTMLButtonElement>('.cinematic-editor-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.cat === this.activeCategory);
    });

    this.listEl.textContent = '';
    const items = this.manager.getCutscenesByCategory(this.activeCategory);
    for (const cs of items) {
      const card = document.createElement('div');
      card.className = 'cinematic-card';

      const info = document.createElement('div');
      info.className = 'cinematic-card-info';

      const name = document.createElement('div');
      name.className = 'cinematic-card-title';
      name.textContent = cs.name;

      const desc = document.createElement('div');
      desc.className = 'cinematic-card-desc';
      desc.textContent = `${cs.description} · ${cs.shots.length} نما · ${Math.round(cs.duration)} ثانیه`;

      info.appendChild(name);
      info.appendChild(desc);

      const playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = 'cinematic-play-btn';
      playBtn.textContent = '▶ پخش';
      playBtn.addEventListener('click', () => {
        this.hide();
        void this.manager.playCutscene(cs.id);
      });

      card.appendChild(info);
      card.appendChild(playBtn);
      this.listEl.appendChild(card);
    }
  }

  public dispose(): void {
    this.root?.remove();
    this.root = null;
    this.listEl = null;
    this.visible = false;
  }
}
