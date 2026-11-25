/**
 * پیکربندی جامع سیستم سینمایی، دوربین، کات‌سین‌ها، افکت‌های پس‌پردازش و ترنزیشن‌ها
 */
export const CINEMATIC_CONFIG = {
  // تنظیمات دوربین
  CAMERA: {
    DEFAULT_FOV: 60,
    CINEMATIC_FOV: 45,
    CLOSEUP_FOV: 35,
    WIDE_FOV: 75,
    NEAR_PLANE: 0.1,
    FAR_PLANE: 1000,
    SMOOTH_FACTOR: 0.08,
    MAX_SPEED: 10.0,
    MAX_ROTATION_SPEED: 3.0,
  },

  // تنظیمات کات‌سین
  CUTSCENE: {
    LETTERBOX_HEIGHT: 0.12,
    FADE_DURATION: 1.5,
    DISSOLVE_DURATION: 2.0,
    SKIP_DELAY: 1.0,
    AUTO_ADVANCE_DELAY: 0.5,
    SUBTITLE_MARGIN: 0.05,
  },

  // تنظیمات افکت‌ها
  EFFECTS: {
    DOF: {
      MAX_BLUR: 8.0,
      FOCAL_LENGTH: 50,
      APERTURE: 2.8,
      FOCUS_SPEED: 3.0,
    },
    LENS_FLARE: {
      INTENSITY: 0.8,
      THRESHOLD: 0.7,
      GHOST_COUNT: 5,
    },
    VIGNETTE: {
      INTENSITY: 0.4,
      RADIUS: 0.8,
      SOFTNESS: 0.5,
    },
    FILM_GRAIN: {
      INTENSITY: 0.05,
      SIZE: 1.0,
      LUMINANCE_JITTER: 0.1,
    },
    MOTION_BLUR: {
      INTENSITY: 0.5,
      SAMPLES: 8,
      MAX_VELOCITY: 20.0,
    },
    COLOR_GRADING: {
      CONTRAST: 1.1,
      SATURATION: 0.9,
      TEMPERATURE: 0.0,
      TINT: 0.0,
      SHADOWS: [0.05, 0.05, 0.1] as readonly [number, number, number],
      HIGHLIGHTS: [1.0, 0.95, 0.9] as readonly [number, number, number],
    },
  },

  // تنظیمات اسلوموشن
  SLOW_MOTION: {
    FACTORS: [0.25, 0.5, 0.75] as readonly number[],
    TRANSITION_TIME: 0.3,
    MAX_DURATION: 5.0,
  },

  // انواع نما
  SHOT_TYPES: {
    ESTABLISHING: { fov: 75, distance: 50 },
    CLOSE_UP: { fov: 35, distance: 1.5 },
    EXTREME_CLOSE_UP: { fov: 30, distance: 0.5 },
    MEDIUM: { fov: 50, distance: 4 },
    WIDE: { fov: 65, distance: 15 },
    EXTREME_WIDE: { fov: 80, distance: 40 },
    OVER_SHOULDER: { fov: 50, distance: 2.5 },
    POV: { fov: 70, distance: 0 },
    DRONE: { fov: 60, distance: 30 },
  },

  // ترنزیشن‌ها
  TRANSITIONS: {
    FADE: { duration: 1.5 },
    CUT: { duration: 0 },
    DISSOLVE: { duration: 2.0 },
    WIPE: { duration: 1.0 },
    MATCH_CUT: { duration: 0.5 },
    JUMP_CUT: { duration: 0 },
    WHIP_PAN: { duration: 0.3 },
    IRIS: { duration: 1.0 },
    LUMA: { duration: 1.5 },
    MONTAGE: { duration: 0.5 },
  },
} as const;

export default CINEMATIC_CONFIG;
