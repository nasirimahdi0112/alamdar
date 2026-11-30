import type { AudioState, AudioStatusSnapshot } from '@/audio/types';
import type { GraphicsBackend } from '@/config/types';
import type { Vec3 } from '@/math/Vec3';
import type { CameraMode } from '@/renderer/Camera';
import type { CityData } from '@/world/types';

const AUDIO_STATE_LABELS: Readonly<Record<AudioState, string>> = {
  silent: 'بی‌صدا',
  ambient: 'محیطی',
  full: 'کامل',
  cinematic: 'سینمایی',
};

const COMPASS_DIRECTIONS: readonly string[] = [
  'شمال',
  'شمال‌شرق',
  'شرق',
  'جنوب‌شرق',
  'جنوب',
  'جنوب‌غرب',
  'غرب',
  'شمال‌غرب',
];

/**
 * نمایشگر اطلاعات روی صحنه (HUD): عنوان شب، قطب‌نما، مینی‌مپ شهری، شمارنده ساختمان‌ها، وضعیت صدا، FPS و کنترل‌ها
 */
export class HUD {
  private readonly container: HTMLDivElement;
  private readonly nightLabelEl: HTMLDivElement;
  private readonly windMetaEl: HTMLDivElement;
  private readonly cityMetaEl: HTMLDivElement;
  private readonly cameraModeEl: HTMLDivElement;
  private readonly audioStatusEl: HTMLDivElement;
  private readonly audioIconEl: HTMLSpanElement;
  private readonly audioTextEl: HTMLSpanElement;
  private readonly fpsValueEl: HTMLSpanElement;
  private readonly backendEl: HTMLSpanElement;
  private readonly compassLabelEl: HTMLSpanElement;
  private readonly compassDegEl: HTMLSpanElement;
  private readonly minimapCanvas: HTMLCanvasElement;
  private readonly minimapCtx: CanvasRenderingContext2D | null;
  private readonly journalBtn: HTMLButtonElement;
  private readonly relBtn: HTMLButtonElement;
  private readonly episodeBtn: HTMLButtonElement;
  private readonly missionsBtn: HTMLButtonElement;
  private readonly missionMapBtn: HTMLButtonElement;
  private readonly calendarBtn: HTMLButtonElement;
  private readonly cityMapBtn: HTMLButtonElement;
  private readonly settingsBtn: HTMLButtonElement;
  private readonly helpBtn: HTMLButtonElement;
  private readonly weatherMetaEl: HTMLDivElement;
  private readonly topLeftEl: HTMLDivElement;
  private readonly minimapWrapEl: HTMLDivElement;
  private readonly bottomRightEl: HTMLDivElement;

  private lastFpsUpdate = 0;
  private lastMapUpdate = 0;

  public constructor(parent: HTMLElement) {
    this.container = document.createElement('div');
    this.container.className = 'hud-container';

    // گوشه بالا-راست: عنوان شب، باد، آمار ساختمان‌ها، حالت دوربین و وضعیت صدا
    const topRight = document.createElement('div');
    topRight.className = 'hud-top-right';

    this.nightLabelEl = document.createElement('div');
    this.nightLabelEl.className = 'hud-night-label';
    this.nightLabelEl.textContent = 'شب اول · میدان مرکزی';

    this.windMetaEl = document.createElement('div');
    this.windMetaEl.className = 'hud-wind-meta';
    this.windMetaEl.textContent = 'شدت باد: ۳';

    this.cityMetaEl = document.createElement('div');
    this.cityMetaEl.className = 'hud-city-meta';
    this.cityMetaEl.textContent = 'ساختمان‌ها: ۰';

    this.cameraModeEl = document.createElement('div');
    this.cameraModeEl.className = 'hud-camera-meta';
    this.cameraModeEl.textContent = 'دوربین: سوم‌شخص';

    this.audioStatusEl = document.createElement('div');
    this.audioStatusEl.className = 'hud-audio-status';

    this.audioIconEl = document.createElement('span');
    this.audioIconEl.className = 'hud-audio-icon';
    this.audioIconEl.textContent = '🔇';

    this.audioTextEl = document.createElement('span');
    this.audioTextEl.textContent = 'صدا: در انتظار کلیک';

    this.audioStatusEl.appendChild(this.audioIconEl);
    this.audioStatusEl.appendChild(this.audioTextEl);

    const narrativeBar = document.createElement('div');
    narrativeBar.className = 'hud-narrative-bar';

    this.episodeBtn = document.createElement('button');
    this.episodeBtn.type = 'button';
    this.episodeBtn.className = 'hud-narrative-btn';
    this.episodeBtn.textContent = '📖 اپیزود ۱: شب اول';

    this.journalBtn = document.createElement('button');
    this.journalBtn.type = 'button';
    this.journalBtn.className = 'hud-narrative-btn';
    this.journalBtn.textContent = '📓 ژورنال (J)';

    this.relBtn = document.createElement('button');
    this.relBtn.type = 'button';
    this.relBtn.className = 'hud-narrative-btn';
    this.relBtn.textContent = '♥ روابط (R)';

    this.missionsBtn = document.createElement('button');
    this.missionsBtn.type = 'button';
    this.missionsBtn.className = 'hud-narrative-btn';
    this.missionsBtn.textContent = '⭐ مأموریت‌ها (L)';

    this.missionMapBtn = document.createElement('button');
    this.missionMapBtn.type = 'button';
    this.missionMapBtn.className = 'hud-narrative-btn';
    this.missionMapBtn.textContent = '🗺 نقشه مأموریت (K)';

    this.calendarBtn = document.createElement('button');
    this.calendarBtn.type = 'button';
    this.calendarBtn.className = 'hud-narrative-btn';
    this.calendarBtn.textContent = '📅 تقویم ۲۰۰ شب (N)';

    this.cityMapBtn = document.createElement('button');
    this.cityMapBtn.type = 'button';
    this.cityMapBtn.className = 'hud-narrative-btn';
    this.cityMapBtn.textContent = '🏙 نقشه شهر (M)';

    this.settingsBtn = document.createElement('button');
    this.settingsBtn.type = 'button';
    this.settingsBtn.className = 'hud-narrative-btn';
    this.settingsBtn.textContent = '⚙️ تنظیمات (O)';

    this.helpBtn = document.createElement('button');
    this.helpBtn.type = 'button';
    this.helpBtn.className = 'hud-narrative-btn';
    this.helpBtn.textContent = '❓ راهنما (H)';

    narrativeBar.append(
      this.episodeBtn, this.calendarBtn, this.cityMapBtn, this.journalBtn,
      this.relBtn, this.missionsBtn, this.missionMapBtn, this.settingsBtn, this.helpBtn
    );

    this.weatherMetaEl = document.createElement('div');
    this.weatherMetaEl.className = 'hud-weather-meta';
    this.weatherMetaEl.textContent = '🌙 صاف · ۱۲°C · باد ۷ کیلومتر/ساعت';

    topRight.appendChild(this.nightLabelEl);
    topRight.appendChild(this.weatherMetaEl);
    topRight.appendChild(this.windMetaEl);
    topRight.appendChild(this.cityMetaEl);
    topRight.appendChild(this.cameraModeEl);
    topRight.appendChild(this.audioStatusEl);
    // Keep the large collection of navigation actions behind a compact menu.
    const navigation = document.createElement('details');
    navigation.className = 'hud-navigation';
    const navigationLabel = document.createElement('summary');
    navigationLabel.textContent = '☰ منوی بازی';
    navigation.append(navigationLabel, narrativeBar);
    narrativeBar.addEventListener('click', (event) => {
      if (event.target instanceof Element && event.target.closest('button')) navigation.open = false;
    });
    topRight.appendChild(navigation);

    // بالا-مرکز: قطب‌نمای زنده جهات جغرافیایی
    const compassWrap = document.createElement('div');
    compassWrap.className = 'hud-compass';

    this.compassLabelEl = document.createElement('span');
    this.compassLabelEl.className = 'hud-compass-dir';
    this.compassLabelEl.textContent = 'شمال';

    this.compassDegEl = document.createElement('span');
    this.compassDegEl.className = 'hud-compass-deg';
    this.compassDegEl.textContent = '۰°';

    compassWrap.appendChild(this.compassLabelEl);
    compassWrap.appendChild(this.compassDegEl);

    // گوشه بالا-چپ: نرخ فریم و موتور گرافیکی
    const topLeft = document.createElement('div');
    topLeft.className = 'hud-top-left';
    this.topLeftEl = topLeft;

    this.fpsValueEl = document.createElement('span');
    this.fpsValueEl.className = 'hud-fps-value';
    this.fpsValueEl.textContent = '60 FPS';

    this.backendEl = document.createElement('span');
    this.backendEl.className = 'hud-backend-tag';
    this.backendEl.textContent = '';

    topLeft.appendChild(this.fpsValueEl);
    topLeft.appendChild(this.backendEl);

    // گوشه پایین-چپ: مینی‌مپ زنده شهر، خیابان‌ها، ساختمان‌ها و موقعیت بازیکن
    const minimapWrap = document.createElement('div');
    minimapWrap.className = 'hud-minimap-wrap';
    this.minimapWrapEl = minimapWrap;

    this.minimapCanvas = document.createElement('canvas');
    this.minimapCanvas.className = 'hud-minimap-canvas';
    this.minimapCanvas.width = 128;
    this.minimapCanvas.height = 128;
    this.minimapCtx = this.minimapCanvas.getContext('2d');
    minimapWrap.appendChild(this.minimapCanvas);

    // گوشه پایین-راست: راهنمای کنترل‌ها
    const bottomRight = document.createElement('div');
    bottomRight.className = 'hud-bottom-right';
    this.bottomRightEl = bottomRight;

    const controlLines = [
      'WASD: حرکت | Shift/Ctrl: دویدن | Space: پرش/دیالوگ | Q: پرچم | E: گفتگو',
      'N: تقویم ۲۰۰ شب | Tab+N: خلاصه شب | J: ژورنال خاطرات | M: نقشه شهر | R: روابط',
      'L: مأموریت‌ها | K: نقشه مأموریت | Tab: ردیاب اهداف | C/G: دوربین | T: کاراکتر',
      'H: راهنمای کلیدها | O: تنظیمات | F1–F5: عملکرد و کیفیت | `: کنسول دیباگ | F6/F7: جمعیت',
    ];

    for (const text of controlLines) {
      const line = document.createElement('div');
      line.className = 'hud-control-line';
      line.textContent = text;
      bottomRight.appendChild(line);
    }

    this.container.appendChild(topRight);
    this.container.appendChild(compassWrap);
    this.container.appendChild(topLeft);
    this.container.appendChild(minimapWrap);
    this.container.appendChild(bottomRight);
    parent.appendChild(this.container);
  }

  public setNightTitle(title: string): void {
    this.nightLabelEl.textContent = title;
  }

  public setEpisodeBadge(episodeNum: number, title: string): void {
    this.episodeBtn.textContent = `📖 اپیزود ${this.toPersianDigits(String(episodeNum))}: ${title}`;
  }

  public bindNarrativeButtons(
    onJournal: () => void,
    onRelationships: () => void,
    onEpisodeClick: () => void
  ): void {
    this.journalBtn.onclick = onJournal;
    this.relBtn.onclick = onRelationships;
    this.episodeBtn.onclick = onEpisodeClick;
  }

  public bindMissionButtons(onMissions: () => void, onMissionMap: () => void): void {
    this.missionsBtn.onclick = onMissions;
    this.missionMapBtn.onclick = onMissionMap;
  }

  public bindPhase10Buttons(onCalendar: () => void, onCityMap: () => void): void {
    this.calendarBtn.onclick = onCalendar;
    this.cityMapBtn.onclick = onCityMap;
  }

  public bindSettingsButton(onSettings: () => void): void { this.settingsBtn.onclick = onSettings; }
  public bindHelpButton(onHelp: () => void): void { this.helpBtn.onclick = onHelp; }

  /** اعمال تنظیمات نمایش عناصر HUD (FPS، مینی‌مپ و راهنمای کلیدها) */
  public applyDisplaySettings(showFps: boolean, showMinimap: boolean, showControlHints: boolean): void {
    this.topLeftEl.style.display = showFps ? '' : 'none';
    this.minimapWrapEl.style.display = showMinimap ? '' : 'none';
    this.bottomRightEl.style.display = showControlHints ? '' : 'none';
  }

  public setWindStrength(strength: number): void {
    this.windMetaEl.textContent = `شدت باد: ${this.toPersianDigits(strength.toFixed(1))}`;
  }

  /** نمایش زنده وضعیت آب‌وهوا، آیکون، دما، سرعت باد و خیسی/برف در HUD */
  public setWeatherStatus(snap: import('@/weather/types').WeatherHudSnapshot): void {
    const tempSign = snap.temperature < 0 ? '−' : '';
    const tempStr = `${tempSign}${this.toPersianDigits(String(Math.abs(snap.temperature)))}°C`;
    const windStr = this.toPersianDigits(String(snap.windSpeedKmh));
    const extra =
      snap.snowDepthCm > 0
        ? ` · برف ${this.toPersianDigits(String(snap.snowDepthCm))} سم`
        : snap.wetnessPercent > 10
          ? ` · خیسی ${this.toPersianDigits(String(snap.wetnessPercent))}٪`
          : '';
    this.weatherMetaEl.textContent = `${snap.icon} ${snap.name} · ${tempStr} · باد ${windStr} کم/س${extra}`;
    this.windMetaEl.textContent = `شدت باد: ${this.toPersianDigits(snap.windStrength.toFixed(1))} · دید: ${this.toPersianDigits(String(snap.visibilityPercent))}٪`;
  }

  /** نمایش تعداد کل ساختمان‌های تولیدشده و ساختمان‌های قابل مشاهده در LOD */
  public setBuildingStats(total: number, visible: number): void {
    this.cityMetaEl.textContent = `ساختمان‌ها: ${this.toPersianDigits(String(total))} (فعال: ${this.toPersianDigits(String(visible))})`;
  }

  /** نمایش حالت فعلی دوربین (سوم‌شخص، اول‌شخص یا آزاد) */
  public setCameraMode(mode: CameraMode): void {
    const label = mode === 'third_person' ? 'سوم‌شخص' : mode === 'first_person' ? 'اول‌شخص' : 'پرواز آزاد';
    this.cameraModeEl.textContent = `دوربین: ${label}`;
  }

  /** به‌روزرسانی جهت قطب‌نما و ترسیم مینی‌مپ زنده شهر (با لایه اختیاری نقشه حرارتی جمعیت) */
  public updateNavigation(
    playerPos: Vec3,
    headingRad: number,
    cityData: CityData | null,
    elapsedTime: number,
    densityMap?: import('@/crowd/types').DensityMap | null,
    missionMarkers?: readonly import('@/mission/MissionManager').ActiveMapMarker[]
  ): void {
    const deg = (((headingRad * 180) / Math.PI) % 360 + 360) % 360;
    const idx = Math.round(deg / 45) % 8;
    this.compassLabelEl.textContent = COMPASS_DIRECTIONS[idx];
    this.compassDegEl.textContent = `${this.toPersianDigits(String(Math.round(deg)))}°`;

    if (elapsedTime - this.lastMapUpdate < 0.08 || !this.minimapCtx || !cityData) {
      return;
    }
    this.lastMapUpdate = elapsedTime;
    this.drawMinimap(this.minimapCtx, playerPos, headingRad, cityData, densityMap ?? null, missionMarkers ?? []);
  }

  /** ترسیم مینی‌مپ شبانه با خیابان‌ها، میدان پرچم، ساختمان‌ها، نقشه حرارتی تراکم، نشانگر مأموریت و جهت نگاه بازیکن */
  private drawMinimap(
    ctx: CanvasRenderingContext2D,
    playerPos: Vec3,
    headingRad: number,
    cityData: CityData,
    densityMap: import('@/crowd/types').DensityMap | null,
    missionMarkers: readonly import('@/mission/MissionManager').ActiveMapMarker[]
  ): void {
    const size = this.minimapCanvas.width;
    const half = size * 0.5;
    const scale = 0.58; // ۱ متر ≈ ۰.۵۸ پیکسل (شعاع دید حدود ۱۱۰ متر)

    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(8, 11, 22, 0.88)';
    ctx.fillRect(0, 0, size, size);

    const toMapX = (wx: number): number => half + (wx - playerPos.x) * scale;
    const toMapY = (wz: number): number => half + (wz - playerPos.z) * scale;

    // شبکه خیابان‌ها
    ctx.strokeStyle = 'rgba(130, 148, 185, 0.34)';
    for (const s of cityData.streets) {
      ctx.lineWidth = Math.max(2, s.width * scale);
      ctx.beginPath();
      ctx.moveTo(toMapX(s.start.x), toMapY(s.start.z));
      ctx.lineTo(toMapX(s.end.x), toMapY(s.end.z));
      ctx.stroke();
    }

    // میدان مرکزی و نشانگر پرچم ایران
    const px = toMapX(0);
    const py = toMapY(0);
    ctx.fillStyle = 'rgba(190, 175, 145, 0.32)';
    ctx.beginPath();
    ctx.arc(px, py, 18 * scale, 0, Math.PI * 2);
    ctx.fill();

    // ساختمان‌های محدوده مینی‌مپ
    ctx.fillStyle = 'rgba(195, 165, 125, 0.48)';
    for (const b of cityData.buildings) {
      const bx = toMapX(b.position.x);
      const by = toMapY(b.position.z);
      if (bx < -16 || bx > size + 16 || by < -16 || by > size + 16) continue;
      const w = b.halfWidth * 2 * scale;
      const d = b.halfDepth * 2 * scale;
      ctx.fillRect(bx - w * 0.5, by - d * 0.5, w, d);
    }

    // نقاط گرم چراغ‌های خیابان نزدیک
    ctx.fillStyle = 'rgba(255, 215, 120, 0.72)';
    for (const l of cityData.lamps) {
      const lx = toMapX(l.position.x);
      const ly = toMapY(l.position.z);
      if (lx < 0 || lx > size || ly < 0 || ly > size) continue;
      ctx.fillRect(lx - 1, ly - 1, 2, 2);
    }

    // لایه نقشه حرارتی تراکم جمعیت (فعال با کلید F6)
    if (densityMap) {
      const n = densityMap.gridSize;
      const cs = densityMap.cellSize;
      const cellPx = Math.max(2, cs * scale);
      const maxD = Math.max(1, densityMap.maxDensity);
      for (let gz = 0; gz < n; gz++) {
        for (let gx = 0; gx < n; gx++) {
          const val = densityMap.cells[gz * n + gx];
          if (val <= 0) continue;
          const wx = -densityMap.worldHalfExtent + (gx + 0.5) * cs;
          const wz = -densityMap.worldHalfExtent + (gz + 0.5) * cs;
          const mx = toMapX(wx);
          const my = toMapY(wz);
          if (mx < -cellPx || mx > size + cellPx || my < -cellPx || my > size + cellPx) continue;
          const t = Math.min(1, val / maxD);
          const r = Math.round(60 + t * 195);
          const g = Math.round(215 * (1 - t * 0.72));
          ctx.fillStyle = `rgba(${r}, ${g}, 40, ${0.22 + t * 0.58})`;
          ctx.fillRect(mx - cellPx * 0.5, my - cellPx * 0.5, cellPx, cellPx);
        }
      }
    }

    // پرچم مرکز میدان (سبز-سفید-قرمز کوچک)
    if (px >= -6 && px <= size + 6 && py >= -6 && py <= size + 6) {
      ctx.fillStyle = '#239f40';
      ctx.fillRect(px - 3, py - 3, 6, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px - 3, py - 1, 6, 2);
      ctx.fillStyle = '#da0000';
      ctx.fillRect(px - 3, py + 1, 6, 2);
    }

    // نشانگرهای اهداف مأموریت‌های فعال روی مینی‌مپ
    for (const mk of missionMarkers) {
      const mx = Math.max(6, Math.min(size - 6, toMapX(mk.x)));
      const my = Math.max(6, Math.min(size - 6, toMapY(mk.z)));
      ctx.beginPath();
      ctx.arc(mx, my, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = mk.color;
      ctx.fill();
      ctx.strokeStyle = '#0b101b';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // پیکان موقعیت و جهت دید بازیکن در مرکز مینی‌مپ
    ctx.save();
    ctx.translate(half, half);
    ctx.rotate(headingRad);
    ctx.fillStyle = '#5eead4';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.5, 5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-4.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  public setAudioStatus(status: AudioStatusSnapshot): void {
    if (!status.supported) {
      this.audioIconEl.textContent = '🔇';
      this.audioTextEl.textContent = 'صدا پشتیبانی نمی‌شود';
      return;
    }
    if (!status.unlocked) {
      this.audioIconEl.textContent = '🔇';
      this.audioTextEl.textContent = 'صدا: غیرفعال';
      return;
    }
    const muted = status.muted || status.state === 'silent';
    this.audioIconEl.textContent = muted ? '🔇' : '🔊';
    const stateLabel = AUDIO_STATE_LABELS[status.state];
    const musicPct = this.toPersianDigits(String(Math.round(status.musicVolume * 100)));
    this.audioTextEl.textContent = status.muted
      ? 'صدا: قطع'
      : `حالت: ${stateLabel} · موسیقی ${musicPct}٪`;
  }

  public setGraphicsBackend(backend: GraphicsBackend): void {
    this.backendEl.textContent = backend;
  }

  public updateFps(fps: number, elapsedTime: number): void {
    if (elapsedTime - this.lastFpsUpdate < 0.2) return;
    this.lastFpsUpdate = elapsedTime;
    this.fpsValueEl.textContent = `${Math.max(0, Math.round(fps))} FPS`;
  }

  public setVisible(visible: boolean): void {
    this.container.style.display = visible ? 'block' : 'none';
  }

  public dispose(): void {
    this.container.remove();
  }

  private toPersianDigits(text: string): string {
    return text.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)] ?? d);
  }
}
