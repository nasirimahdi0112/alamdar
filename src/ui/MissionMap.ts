import MISSION_CONFIG from '@/config/missionConfig';
import type { Mission } from '@/mission/Mission';
import type { MissionType } from '@/mission/types';
import { toPersianDigits } from '@/progression/StatTracker';
import type { WorldManager } from '@/world/WorldManager';

interface MarkerEntry {
  readonly mission: Mission;
  readonly x: number;
  readonly z: number;
  screenX: number;
  screenY: number;
}

/**
 * نقشه تعاملی مأموریت‌ها از نمای بالا با نشانگرهای رنگی، فیلتر نوع، بزرگنمایی و جزئیات کلیکی (کلید K)
 */
export class MissionMap {
  private readonly worldManager: WorldManager | null;
  private readonly root: HTMLDivElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;
  private readonly filtersEl: HTMLDivElement;
  private readonly infoEl: HTMLDivElement;

  private readonly markers: Map<string, MarkerEntry> = new Map();
  private visible = false;
  private filterType: MissionType | 'ALL' = 'ALL';
  private zoom = 1.0;
  private centerX = 0;
  private centerZ = 0;
  private playerX = 0;
  private playerZ = 0;
  private focusedMissionId: string | null = null;
  private animPhase = 0;
  private onSelectMission: ((mission: Mission) => void) | null = null;

  public constructor(
    parent: HTMLElement,
    worldManager: WorldManager | null,
    onSelectMission?: (mission: Mission) => void
  ) {
    this.worldManager = worldManager;
    this.onSelectMission = onSelectMission ?? null;

    this.root = document.createElement('div');
    this.root.className = 'mission-modal-backdrop';
    this.root.style.display = 'none';

    const card = document.createElement('div');
    card.className = 'mission-modal-card';
    card.dir = 'rtl';

    const header = document.createElement('div');
    header.className = 'mission-modal-header';

    const title = document.createElement('h2');
    title.className = 'mission-modal-title';
    title.textContent = 'نقشه مأموریت‌های شهر';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'mission-close-btn';
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', () => this.hide());
    header.append(title, closeBtn);

    this.filtersEl = document.createElement('div');
    this.filtersEl.className = 'mission-tabs';
    const filterDefs: Array<{ key: MissionType | 'ALL'; label: string }> = [
      { key: 'ALL', label: 'همه نشانگرها' },
      { key: 'MAIN', label: '★ اصلی' },
      { key: 'SIDE', label: '● فرعی' },
      { key: 'DYNAMIC', label: '⚡ پویا' },
      { key: 'COLLECTION', label: '📦 جمع‌آوری' },
      { key: 'CHALLENGE', label: '🏆 چالشی' },
    ];
    for (const f of filterDefs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mission-filter-btn${f.key === 'ALL' ? ' is-active' : ''}`;
      btn.dataset.filter = f.key;
      btn.textContent = f.label;
      btn.addEventListener('click', () => {
        this.filterType = f.key;
        this.filtersEl.querySelectorAll('.mission-filter-btn').forEach((el) => {
          el.classList.toggle('is-active', (el as HTMLElement).dataset.filter === f.key);
        });
        this.update();
      });
      this.filtersEl.appendChild(btn);
    }

    const body = document.createElement('div');
    body.className = 'mission-map-body';

    const canvasWrap = document.createElement('div');
    canvasWrap.className = 'mission-map-canvas-wrap';

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'mission-map-canvas';
    this.canvas.width = 580;
    this.canvas.height = 430;
    this.ctx = this.canvas.getContext('2d');

    this.canvas.addEventListener('click', (e) => this.handleCanvasClick(e));
    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.zoom = Math.max(0.6, Math.min(2.6, this.zoom + (e.deltaY < 0 ? 0.15 : -0.15)));
      this.update();
    });

    const zoomBar = document.createElement('div');
    zoomBar.className = 'mission-map-zoom';
    const zoomIn = document.createElement('button');
    zoomIn.type = 'button';
    zoomIn.className = 'mission-hud-btn';
    zoomIn.textContent = '+';
    zoomIn.addEventListener('click', () => {
      this.zoom = Math.min(2.6, this.zoom + 0.25);
      this.update();
    });
    const zoomOut = document.createElement('button');
    zoomOut.type = 'button';
    zoomOut.className = 'mission-hud-btn';
    zoomOut.textContent = '−';
    zoomOut.addEventListener('click', () => {
      this.zoom = Math.max(0.6, this.zoom - 0.25);
      this.update();
    });
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'mission-hud-btn';
    resetBtn.textContent = 'مرکز';
    resetBtn.addEventListener('click', () => {
      this.centerX = 0;
      this.centerZ = 0;
      this.zoom = 1.0;
      this.update();
    });
    zoomBar.append(zoomIn, zoomOut, resetBtn);

    canvasWrap.append(this.canvas, zoomBar);

    const sidebar = document.createElement('div');
    sidebar.className = 'mission-map-sidebar';

    const legend = document.createElement('div');
    legend.className = 'mission-map-legend';
    legend.innerHTML = `
      <span style="color:#FFD700">★ مأموریت اصلی</span>
      <span style="color:#4FC3F7">● مأموریت فرعی</span>
      <span style="color:#81C784">⚡ مأموریت پویا</span>
      <span style="color:#FFAB40">➤ هدف فعال</span>
      <span style="color:#9E9E9E">✓ تکمیل‌شده</span>
      <span style="color:#FFFFFF">◉ موقعیت شما</span>
    `;

    this.infoEl = document.createElement('div');
    this.infoEl.className = 'mission-log-item';
    this.infoEl.textContent = 'برای مشاهده اطلاعات یا باز کردن جزئیات، روی هر نشانگر روی نقشه کلیک کنید.';

    sidebar.append(legend, this.infoEl);
    body.append(canvasWrap, sidebar);
    card.append(header, this.filtersEl, body);
    this.root.appendChild(card);

    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.hide();
    });

    parent.appendChild(this.root);
  }

  public setPlayerPosition(x: number, z: number): void {
    this.playerX = x;
    this.playerZ = z;
  }

  public syncMarkers(missions: readonly Mission[]): void {
    this.markers.clear();
    for (const m of missions) {
      if (m.type === 'HIDDEN' && m.state.isLocked()) continue;
      this.addMarker(m);
    }
  }

  public addMarker(mission: Mission): void {
    const pos = mission.getPrimaryMarkerPosition();
    if (!pos) return;
    this.markers.set(mission.id, {
      mission,
      x: pos.x,
      z: pos.z,
      screenX: 0,
      screenY: 0,
    });
  }

  public removeMarker(missionId: string): void {
    this.markers.delete(missionId);
  }

  public focusOnMission(missionId: string): void {
    const marker = this.markers.get(missionId);
    this.focusedMissionId = missionId;
    if (marker) {
      this.centerX = marker.x;
      this.centerZ = marker.z;
      this.zoom = 1.6;
      this.renderMissionCard(marker.mission);
    }
    this.show();
  }

  public show(): void {
    this.visible = true;
    this.root.style.display = 'flex';
    this.update();
  }

  public hide(): void {
    this.visible = false;
    this.root.style.display = 'none';
  }

  public toggle(): void {
    if (this.visible) this.hide();
    else this.show();
  }

  public isVisible(): boolean {
    return this.visible;
  }

  public update(dt = 0.016): void {
    if (!this.visible || !this.ctx) return;
    this.animPhase += dt * 4;

    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const scale = 2.8 * this.zoom;

    const toScreenX = (wx: number): number => w * 0.5 + (wx - this.centerX) * scale;
    const toScreenY = (wz: number): number => h * 0.5 + (wz - this.centerZ) * scale;

    // پس‌زمینه نقشه شبانه شهر
    ctx.fillStyle = '#080e1c';
    ctx.fillRect(0, 0, w, h);

    // شبکه خیابان‌ها و بلوک‌های شهری
    ctx.strokeStyle = 'rgba(120, 150, 200, 0.12)';
    ctx.lineWidth = 1;
    for (let g = -80; g <= 80; g += 20) {
      const gx = toScreenX(g);
      const gy = toScreenY(g);
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }

    // بلوارهای اصلی (تقاطع مرکزی شهر)
    const roadW = 14 * scale;
    ctx.fillStyle = 'rgba(30, 44, 72, 0.72)';
    ctx.fillRect(toScreenX(0) - roadW * 0.5, 0, roadW, h);
    ctx.fillRect(0, toScreenY(0) - roadW * 0.5, w, roadW);

    // میدان مرکزی
    ctx.beginPath();
    ctx.arc(toScreenX(0), toScreenY(0), 14 * scale, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 215, 0, 0.12)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // نمایش ناحیه شهر در صورت اتصال به WorldManager
    if (this.worldManager) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.font = '11px Vazirmatn, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('میدان اصلی علم‌دار', toScreenX(0), toScreenY(0) + 22);
    }

    // رسم نشانگرهای مأموریت‌ها
    this.markers.forEach((mk) => {
      if (this.filterType !== 'ALL' && mk.mission.type !== this.filterType) return;
      mk.screenX = toScreenX(mk.x);
      mk.screenY = toScreenY(mk.z);
      if (mk.screenX < -20 || mk.screenX > w + 20 || mk.screenY < -20 || mk.screenY > h + 20) return;

      const isActive = mk.mission.state.isActive();
      const isDone = mk.mission.state.isCompleted();
      const isFocused = mk.mission.id === this.focusedMissionId;

      if (isActive) {
        const pulse = 10 + Math.sin(this.animPhase) * 4;
        ctx.beginPath();
        ctx.arc(mk.screenX, mk.screenY, pulse, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 171, 64, 0.75)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      if (isFocused) {
        ctx.beginPath();
        ctx.arc(mk.screenX, mk.screenY, 15, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      ctx.font = isActive ? 'bold 16px sans-serif' : '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (isDone) {
        ctx.fillStyle = '#9E9E9E';
        ctx.fillText('✓', mk.screenX, mk.screenY);
      } else if (isActive) {
        ctx.fillStyle = '#FFAB40';
        ctx.fillText('➤', mk.screenX, mk.screenY);
      } else if (mk.mission.type === 'MAIN') {
        ctx.fillStyle = '#FFD700';
        ctx.fillText('★', mk.screenX, mk.screenY);
      } else if (mk.mission.type === 'SIDE') {
        ctx.fillStyle = '#4FC3F7';
        ctx.fillText('●', mk.screenX, mk.screenY);
      } else if (mk.mission.type === 'DYNAMIC') {
        ctx.fillStyle = '#81C784';
        ctx.fillText('⚡', mk.screenX, mk.screenY);
      } else {
        ctx.fillStyle = MISSION_CONFIG.TYPES[mk.mission.type].color;
        ctx.fillText('◆', mk.screenX, mk.screenY);
      }
    });

    // رسم موقعیت بازیکن
    const px = toScreenX(this.playerX);
    const py = toScreenY(this.playerZ);
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#4FC3F7';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  private handleCanvasClick(event: MouseEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    const mx = (event.clientX - rect.left) * scaleX;
    const my = (event.clientY - rect.top) * scaleY;

    let closest: MarkerEntry | null = null;
    let bestDist = 18;

    this.markers.forEach((mk) => {
      if (this.filterType !== 'ALL' && mk.mission.type !== this.filterType) return;
      const d = Math.hypot(mk.screenX - mx, mk.screenY - my);
      if (d < bestDist) {
        bestDist = d;
        closest = mk;
      }
    });

    if (closest) {
      const found: MarkerEntry = closest;
      this.focusedMissionId = found.mission.id;
      this.renderMissionCard(found.mission);
      this.update();
    }
  }

  private renderMissionCard(mission: Mission): void {
    const typeCfg = MISSION_CONFIG.TYPES[mission.type];
    this.infoEl.replaceChildren();

    const title = document.createElement('div');
    title.className = 'mission-card-title';
    title.style.color = typeCfg.color;
    title.textContent = `${mission.title} (${typeCfg.name})`;

    const desc = document.createElement('div');
    desc.className = 'mission-card-desc';
    desc.textContent = mission.description;

    const status = document.createElement('div');
    status.className = 'mission-card-reward';
    status.textContent = `وضعیت: ${mission.state.getLabel()} | پیشرفت: ${toPersianDigits(Math.round(mission.getProgress() * 100))}٪`;

    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.className = 'mission-primary-btn';
    openBtn.style.marginTop = '10px';
    openBtn.textContent = 'مشاهده جزئیات مأموریت';
    openBtn.addEventListener('click', () => {
      this.hide();
      this.onSelectMission?.(mission);
    });

    this.infoEl.append(title, desc, status, openBtn);
  }

  public dispose(): void {
    this.root.remove();
  }
}
