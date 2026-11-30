import type { AudioState } from '@/audio/types';
import type { CameraMode } from '@/renderer/Camera';
import { CAMERA_DEFAULTS, PHYSICS_DEFAULTS } from './constants';

export type ClothQuality = 'low' | 'medium' | 'high';
export type SubtitleSize = 'small' | 'medium' | 'large';
export type DefaultCameraPreference = Extract<CameraMode, 'third_person' | 'first_person'>;

/** نگاشت سطح کیفیت فیزیک پارچه به تعداد تکرار حل‌گر قیود */
export const CLOTH_QUALITY_ITERATIONS: Readonly<Record<ClothQuality, number>> = {
  low: 5,
  medium: 8,
  high: 13,
};

const SETTINGS_STORAGE_KEY = 'alamdar_settings_v1';

/**
 * تنظیمات کامل بازی:
 * - بخش اول: فاکتورهای مرحله‌ای (تعیین‌شده توسط هر اپیزود در زمان اجرا)
 * - بخش دوم: تنظیمات شخصی‌سازی بازیکن (قابل تغییر در منوی تنظیمات و ذخیره‌شونده در حافظه محلی)
 */
export interface GameSettings {
  // --- فاکتورهای تعیین‌شده توسط مرحله فعلی (تغییر خودکار در هر اپیزود) ---
  nightNumber: number;
  nightTitle: string;
  windStrength: number;
  windFrequency: number;
  windAmplitude: number;
  clothDamping: number;
  clothStiffness: number;
  enableRocketStreak: boolean;

  // --- تنظیمات صدا (قابل تنظیم توسط بازیکن) ---
  masterVolume: number;
  musicVolume: number;
  ambientVolume: number;
  sfxVolume: number;
  crowdVolume: number;
  muted: boolean;
  audioState: AudioState;

  // --- تنظیمات دوربین و کنترل (قابل تنظیم توسط بازیکن) ---
  cameraFov: number;
  cameraMinZoom: number;
  cameraMaxZoom: number;
  mouseSensitivity: number;
  invertY: boolean;
  cameraSmoothness: number;
  defaultCameraMode: DefaultCameraPreference;

  // --- تنظیمات گرافیک و جلوه‌های سینمایی (قابل تنظیم توسط بازیکن) ---
  clothQuality: ClothQuality;
  clothIterations: number;
  enableFilmGrain: boolean;
  enableVignette: boolean;
  enableLensFlare: boolean;
  enableDof: boolean;
  enableMotionBlur: boolean;

  // --- تنظیمات نمایش و رابط کاربری (قابل تنظیم توسط بازیکن) ---
  showFps: boolean;
  showMinimap: boolean;
  showAudioVisualizer: boolean;
  showControlHints: boolean;
  showCrowdHeatmap: boolean;
  subtitleSize: SubtitleSize;
}

/** تولید تنظیمات پیش‌فرض بازی */
export function createDefaultSettings(): GameSettings {
  return {
    // فاکتورهای مرحله‌ای پیش‌فرض (اپیزود ۱)
    nightNumber: 1,
    nightTitle: 'شب اول',
    windStrength: PHYSICS_DEFAULTS.windStrength,
    windFrequency: PHYSICS_DEFAULTS.windFrequency,
    windAmplitude: PHYSICS_DEFAULTS.windAmplitude,
    clothDamping: PHYSICS_DEFAULTS.damping,
    clothStiffness: PHYSICS_DEFAULTS.stiffness,
    enableRocketStreak: true,

    // صدا
    masterVolume: 0.85,
    musicVolume: 0.5,
    ambientVolume: 0.72,
    sfxVolume: 0.82,
    crowdVolume: 0.75,
    muted: false,
    audioState: 'full',

    // دوربین و کنترل
    cameraFov: CAMERA_DEFAULTS.fov,
    cameraMinZoom: CAMERA_DEFAULTS.minDistance,
    cameraMaxZoom: CAMERA_DEFAULTS.maxDistance,
    mouseSensitivity: 1.0,
    invertY: false,
    cameraSmoothness: CAMERA_DEFAULTS.smoothFactor,
    defaultCameraMode: 'third_person',

    // گرافیک و جلوه‌های سینمایی
    clothQuality: 'medium',
    clothIterations: CLOTH_QUALITY_ITERATIONS.medium,
    enableFilmGrain: true,
    enableVignette: true,
    enableLensFlare: true,
    enableDof: false,
    enableMotionBlur: true,

    // نمایش و HUD
    showFps: true,
    showMinimap: true,
    showAudioVisualizer: true,
    showControlHints: false,
    showCrowdHeatmap: false,
    subtitleSize: 'medium',
  };
}

/** کلیدهای تنظیمات بازیکن که در localStorage ذخیره و بازیابی می‌شوند */
interface PersistedPlayerSettings {
  masterVolume: number;
  musicVolume: number;
  ambientVolume: number;
  sfxVolume: number;
  crowdVolume: number;
  muted: boolean;
  audioState: AudioState;
  cameraFov: number;
  mouseSensitivity: number;
  invertY: boolean;
  cameraSmoothness: number;
  defaultCameraMode: DefaultCameraPreference;
  clothQuality: ClothQuality;
  enableFilmGrain: boolean;
  enableVignette: boolean;
  enableLensFlare: boolean;
  enableDof: boolean;
  enableMotionBlur: boolean;
  showFps: boolean;
  showMinimap: boolean;
  showAudioVisualizer: boolean;
  showControlHints: boolean;
  showCrowdHeatmap: boolean;
  subtitleSize: SubtitleSize;
}

const VALID_AUDIO_STATES: readonly AudioState[] = ['silent', 'ambient', 'full', 'cinematic'];
const VALID_CLOTH_QUALITIES: readonly ClothQuality[] = ['low', 'medium', 'high'];
const VALID_SUBTITLE_SIZES: readonly SubtitleSize[] = ['small', 'medium', 'large'];
const VALID_CAMERA_MODES: readonly DefaultCameraPreference[] = ['third_person', 'first_person'];

function clampNum(val: unknown, fallback: number, min: number, max: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

function readBool(val: unknown, fallback: boolean): boolean {
  return typeof val === 'boolean' ? val : fallback;
}

/** بارگذاری تنظیمات ذخیره‌شده بازیکن از localStorage با اعتبارسنجی کامل */
export function loadSettings(): GameSettings {
  const defaults = createDefaultSettings();
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistedPlayerSettings>;

    const clothQuality: ClothQuality =
      parsed.clothQuality && VALID_CLOTH_QUALITIES.includes(parsed.clothQuality)
        ? parsed.clothQuality
        : defaults.clothQuality;

    const audioState: AudioState =
      parsed.audioState && VALID_AUDIO_STATES.includes(parsed.audioState)
        ? parsed.audioState
        : defaults.audioState;

    const subtitleSize: SubtitleSize =
      parsed.subtitleSize && VALID_SUBTITLE_SIZES.includes(parsed.subtitleSize)
        ? parsed.subtitleSize
        : defaults.subtitleSize;

    const defaultCameraMode: DefaultCameraPreference =
      parsed.defaultCameraMode && VALID_CAMERA_MODES.includes(parsed.defaultCameraMode)
        ? parsed.defaultCameraMode
        : defaults.defaultCameraMode;

    return {
      ...defaults,
      masterVolume: clampNum(parsed.masterVolume, defaults.masterVolume, 0, 1),
      musicVolume: clampNum(parsed.musicVolume, defaults.musicVolume, 0, 1),
      ambientVolume: clampNum(parsed.ambientVolume, defaults.ambientVolume, 0, 1),
      sfxVolume: clampNum(parsed.sfxVolume, defaults.sfxVolume, 0, 1),
      crowdVolume: clampNum(parsed.crowdVolume, defaults.crowdVolume, 0, 1),
      muted: readBool(parsed.muted, defaults.muted),
      audioState,
      cameraFov: clampNum(parsed.cameraFov, defaults.cameraFov, 45, 85),
      mouseSensitivity: clampNum(parsed.mouseSensitivity, defaults.mouseSensitivity, 0.3, 2.0),
      invertY: readBool(parsed.invertY, defaults.invertY),
      cameraSmoothness: clampNum(parsed.cameraSmoothness, defaults.cameraSmoothness, 4, 18),
      defaultCameraMode,
      clothQuality,
      clothIterations: CLOTH_QUALITY_ITERATIONS[clothQuality],
      enableFilmGrain: readBool(parsed.enableFilmGrain, defaults.enableFilmGrain),
      enableVignette: readBool(parsed.enableVignette, defaults.enableVignette),
      enableLensFlare: readBool(parsed.enableLensFlare, defaults.enableLensFlare),
      enableDof: readBool(parsed.enableDof, defaults.enableDof),
      enableMotionBlur: readBool(parsed.enableMotionBlur, defaults.enableMotionBlur),
      showFps: readBool(parsed.showFps, defaults.showFps),
      showMinimap: readBool(parsed.showMinimap, defaults.showMinimap),
      showAudioVisualizer: readBool(parsed.showAudioVisualizer, defaults.showAudioVisualizer),
      showControlHints: readBool(parsed.showControlHints, defaults.showControlHints),
      showCrowdHeatmap: readBool(parsed.showCrowdHeatmap, defaults.showCrowdHeatmap),
      subtitleSize,
    };
  } catch {
    return defaults;
  }
}

/** ذخیره تنظیمات بازیکن در localStorage (بدون ذخیره فاکتورهای مرحله‌ای) */
export function saveSettings(settings: GameSettings): void {
  try {
    const payload: PersistedPlayerSettings = {
      masterVolume: settings.masterVolume,
      musicVolume: settings.musicVolume,
      ambientVolume: settings.ambientVolume,
      sfxVolume: settings.sfxVolume,
      crowdVolume: settings.crowdVolume,
      muted: settings.muted,
      audioState: settings.audioState,
      cameraFov: settings.cameraFov,
      mouseSensitivity: settings.mouseSensitivity,
      invertY: settings.invertY,
      cameraSmoothness: settings.cameraSmoothness,
      defaultCameraMode: settings.defaultCameraMode,
      clothQuality: settings.clothQuality,
      enableFilmGrain: settings.enableFilmGrain,
      enableVignette: settings.enableVignette,
      enableLensFlare: settings.enableLensFlare,
      enableDof: settings.enableDof,
      enableMotionBlur: settings.enableMotionBlur,
      showFps: settings.showFps,
      showMinimap: settings.showMinimap,
      showAudioVisualizer: settings.showAudioVisualizer,
      showControlHints: settings.showControlHints,
      showCrowdHeatmap: settings.showCrowdHeatmap,
      subtitleSize: settings.subtitleSize,
    };
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // در صورت محدودیت مرورگر ذخیره نادیده گرفته می‌شود
  }
}

/** بازگردانی تمام تنظیمات بازیکن به پیش‌فرض با حفظ وضعیت مرحله فعلی */
export function resetPlayerSettings(current: GameSettings): GameSettings {
  const defaults = createDefaultSettings();
  const next: GameSettings = {
    ...defaults,
    nightNumber: current.nightNumber,
    nightTitle: current.nightTitle,
    windStrength: current.windStrength,
    windFrequency: current.windFrequency,
    windAmplitude: current.windAmplitude,
    clothDamping: current.clothDamping,
    clothStiffness: current.clothStiffness,
    enableRocketStreak: current.enableRocketStreak,
  };
  saveSettings(next);
  return next;
}
