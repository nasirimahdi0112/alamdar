import type { CityEvolution } from '@/city/CityEvolution';
import type { CityState } from '@/city/CityState';

/**
 * نقشه تعاملی وضعیت شهر، ۸ منطقه شهری، تخریب‌های ماندگار، پروژه‌های بازسازی و فاز تکامل (CityMapUI — کلید M)
 */
export class CityMapUI {
  private readonly cityState: CityState;
  private readonly evolution: CityEvolution;
  private readonly backdrop: HTMLDivElement;
  private readonly phaseBannerEl: HTMLDivElement;
  private readonly mapCanvas: HTMLCanvasElement;
  private readonly districtsGridEl: HTMLDivElement;
  private readonly destructionBoxEl: HTMLDivElement;

  private visible = false;

  public constructor(cityState: CityState, evolution: CityEvolution, parent: HTMLElement = document.body) {
    this.cityState = cityState;
    this.evolution = evolution;

    this.backdrop = document.createElement('div');
    this.backdrop.className = 'night-modal-backdrop hidden';
    this.backdrop.setAttribute('dir', 'rtl');
    this.backdrop.addEventListener('click', (ev) => {
      if (ev.target === this.backdrop) this.hide();
    });

    const modal = document.createElement('div');
    modal.className = 'night-modal-shell city-map-shell';

    const header = document.createElement('div');
    header.className = 'night-modal-header';
    const title = document.createElement('h2');
    title.textContent = '🏙️ نقشه وضعیت شهر، مناطق و تخریب‌های ماندگار';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'night-btn-sm';
    closeBtn.textContent = '✕ بستن (Esc)';
    closeBtn.onclick = () => this.hide();
    header.append(title, closeBtn);

    this.phaseBannerEl = document.createElement('div');
    this.phaseBannerEl.className = 'city-phase-banner';

    const body = document.createElement('div');
    body.className = 'city-map-body';

    const canvasWrap = document.createElement('div');
    canvasWrap.className = 'city-canvas-col';
    this.mapCanvas = document.createElement('canvas');
    this.mapCanvas.className = 'city-map-canvas';
    this.mapCanvas.width = 340;
    this.mapCanvas.height = 300;
    this.destructionBoxEl = document.createElement('div');
    this.destructionBoxEl.className = 'city-destruction-summary';
    canvasWrap.append(this.mapCanvas, this.destructionBoxEl);

    this.districtsGridEl = document.createElement('div');
    this.districtsGridEl.className = 'city-districts-grid';

    body.append(canvasWrap, this.districtsGridEl);
    modal.append(header, this.phaseBannerEl, body);
    this.backdrop.appendChild(modal);
    parent.appendChild(this.backdrop);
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

  public render(): void {
    if (!this.visible) return;
    this.phaseBannerEl.textContent =
      `${this.evolution.getPhaseDescription()} · خلق‌وخوی شهر: ${this.cityState.moodSystem.getLabel()} (${this.toFa(Math.round(this.cityState.getMood()))}٪)`;

    this.drawCityCanvas();
    this.renderDistrictCards();
    this.renderDestructionSummary();
  }

  public dispose(): void {
    this.backdrop.remove();
  }

  private drawCityCanvas(): void {
    const ctx = this.mapCanvas.getContext('2d');
    if (!ctx) return;
    const w = this.mapCanvas.width;
    const h = this.mapCanvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = '#090f1e';
    ctx.fillRect(0, 0, w, h);

    // محورهای اصلی شهر
    const cx = w * 0.5;
    const cy = h * 0.5;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(w, cy);
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, h);
    ctx.stroke();

    const scale = Math.min(w, h) / 230;
    for (const d of this.cityState.getDistrictSnapshots()) {
      const px = cx + d.center.x * scale;
      const py = cy + d.center.z * scale;
      const damageRatio = d.destructionLevel / 5;

      ctx.beginPath();
      ctx.arc(px, py, 16 + d.importance * 2.2, 0, Math.PI * 2);
      ctx.fillStyle =
        damageRatio > 0.45
          ? 'rgba(239, 68, 68, 0.36)'
          : damageRatio > 0.1
            ? 'rgba(234, 179, 8, 0.34)'
            : 'rgba(34, 197, 94, 0.26)';
      ctx.fill();
      ctx.strokeStyle = damageRatio > 0.3 ? '#f87171' : '#5eead4';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.font = '11px Vazirmatn, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(d.name, px, py + 4);
    }

    // نقاط تخریب ماندگار روی نقشه
    for (const rec of this.cityState.destruction.getDestructionMap().values()) {
      if (rec.isRepaired) continue;
      const dx = cx + rec.location.x * scale;
      const dy = cy + rec.location.z * scale;
      ctx.beginPath();
      ctx.arc(dx, dy, 4 + rec.level, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.85)';
      ctx.fill();
    }
  }

  private renderDistrictCards(): void {
    this.districtsGridEl.textContent = '';
    for (const d of this.cityState.getDistrictSnapshots()) {
      const card = document.createElement('div');
      card.className = 'city-district-card';
      if (d.destructionLevel >= 2) card.classList.add('is-damaged');

      const name = document.createElement('div');
      name.className = 'city-district-name';
      name.textContent = `${d.name} ${d.flagCount > 0 ? `🚩×${this.toFa(d.flagCount)}` : ''}`;

      const stats = document.createElement('div');
      stats.className = 'city-district-stats';
      stats.textContent =
        `جمعیت: ${this.toFa(d.population)} · روحیه: ${this.toFa(d.morale)}٪ · ` +
        `آسیب: ${this.toFa(d.destructionLevel)} / ۵`;

      card.append(name, stats);
      this.districtsGridEl.appendChild(card);
    }
  }

  private renderDestructionSummary(): void {
    const activeDamage = Array.from(this.cityState.destruction.getDestructionMap().values()).filter(
      (r) => !r.isRepaired
    );
    const activeRecon = this.cityState.reconstruction.getActiveTasks().length;
    const completedRecon = this.cityState.reconstruction.getCompletedTasks().length;
    this.destructionBoxEl.textContent =
      `نقاط آسیب‌دیده فعال: ${this.toFa(activeDamage.length)} · پروژه‌های بازسازی فعال: ${this.toFa(activeRecon)} · تکمیل‌شده: ${this.toFa(completedRecon)}`;
  }

  private toFa(val: number | string): string {
    return String(val).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)] ?? d);
  }
}
