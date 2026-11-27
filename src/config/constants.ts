/**
 * ثابت‌های سراسری موتور بازی علم‌دار
 */

/** ثابت‌های زمان و حلقه فیزیک */
export const FIXED_TIMESTEP = 1 / 120;
export const MAX_DELTA = 0.1;
export const FPS_SAMPLE_SIZE = 60;

/** ثابت‌های ابعادی پرچم (نسبت استاندارد ۴:۷) و میله */
export const FLAG_WIDTH = 3.15;
export const FLAG_HEIGHT = 1.8;
export const FLAG_SEGMENTS_X = 40;
export const FLAG_SEGMENTS_Y = 25;
export const POLE_HEIGHT = 5.0;
export const POLE_RADIUS = 0.03;
export const GROUND_SIZE = 200.0;

/** نشانی فایل تصویر باکیفیت پرچم ایران */
export const FLAG_IMAGE_URL = './assets/aistudio/Flag_of_Iran.svg_44890b1d.webp';

/** رنگ‌های استاندارد پرچم ایران */
export const IRAN_FLAG_COLORS = {
  green: '#239F40',
  white: '#FFFFFF',
  red: '#DA0000',
} as const;

/** ثابت‌های فیزیک پارچه */
export const PHYSICS_DEFAULTS = {
  gravity: -9.81,
  damping: 0.985,
  stiffness: 1.0,
  iterationCount: 14,
  windStrength: 3.0,
  windFrequency: 0.5,
  windAmplitude: 1.5,
  windDirection: [1.0, 0.0, 0.3] as readonly [number, number, number],
} as const;

/** سطوح پیش‌تنظیم‌شده شدت باد برای کلیدهای ۱ تا ۵ */
export const WIND_PRESETS: Readonly<Record<number, number>> = {
  1: 1,
  2: 2,
  3: 3,
  4: 5,
  5: 8,
};

/** ثابت‌های دوربین */
export const CAMERA_DEFAULTS = {
  fov: 60,
  near: 0.1,
  far: 1000,
  minDistance: 3.0,
  maxDistance: 20.0,
  initialPosition: [0, 3, 8] as readonly [number, number, number],
  initialTarget: [1.3, 3.9, 0] as readonly [number, number, number],
  smoothFactor: 10.0,
} as const;

/** ثابت‌های نورپردازی و اتمسفر شب */
export const NIGHT_LIGHTING = {
  moonDirection: [-0.55, 0.72, 0.42] as readonly [number, number, number],
  ambientColor: [0.16, 0.2, 0.32] as readonly [number, number, number],
  moonColor: [0.76, 0.84, 0.98] as readonly [number, number, number],
  fogColor: [0.039, 0.039, 0.078] as readonly [number, number, number],
  clearColor: { r: 0.039, g: 0.039, b: 0.078, a: 1.0 },
} as const;

/** تراز حافظه بافرهای GPU به بایت */
export const GPU_BUFFER_ALIGNMENT = 256;
export const MSAA_SAMPLE_COUNT = 4;
