import { CAMERA_DEFAULTS, PHYSICS_DEFAULTS } from './constants';

/**
 * تنظیمات قابل تغییر بازی در زمان اجرا
 */
export interface GameSettings {
  readonly nightNumber: number;
  readonly nightTitle: string;
  windStrength: number;
  windFrequency: number;
  windAmplitude: number;
  clothIterations: number;
  clothDamping: number;
  clothStiffness: number;
  cameraFov: number;
  cameraMinZoom: number;
  cameraMaxZoom: number;
  enableRocketStreak: boolean;
  showFps: boolean;
}

/**
 * تولید تنظیمات پیش‌فرض بازی
 */
export function createDefaultSettings(): GameSettings {
  return {
    nightNumber: 1,
    nightTitle: 'شب اول',
    windStrength: PHYSICS_DEFAULTS.windStrength,
    windFrequency: PHYSICS_DEFAULTS.windFrequency,
    windAmplitude: PHYSICS_DEFAULTS.windAmplitude,
    clothIterations: PHYSICS_DEFAULTS.iterationCount,
    clothDamping: PHYSICS_DEFAULTS.damping,
    clothStiffness: PHYSICS_DEFAULTS.stiffness,
    cameraFov: CAMERA_DEFAULTS.fov,
    cameraMinZoom: CAMERA_DEFAULTS.minDistance,
    cameraMaxZoom: CAMERA_DEFAULTS.maxDistance,
    enableRocketStreak: true,
    showFps: true,
  };
}
