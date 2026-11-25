/**
 * پیکربندی جامع محیط شهری سه‌بعدی شبانه بازی «علم‌دار: ۲۰۰ شب حماسه»
 */
const WORLD_CONFIG = {
  // ابعاد جهان (متر، مربع)
  WORLD_SIZE: 500,

  // مشخصات شبکه خیابان‌ها و میدان مرکزی
  STREETS: {
    MAIN_WIDTH: 12,
    SECONDARY_WIDTH: 6,
    SIDEWALK_WIDTH: 2,
    GRID_SIZE: 40,
    PLAZA_RADIUS: 18,
  },

  // مشخصات تولید پروسیجرال ساختمان‌ها
  BUILDINGS: {
    MIN_HEIGHT: 8,
    MAX_HEIGHT: 40,
    MIN_FLOOR_HEIGHT: 3,
    MIN_WIDTH: 8,
    MAX_WIDTH: 25,
    MIN_DEPTH: 8,
    MAX_DEPTH: 20,
    MAX_COUNT: 500,
    WINDOW_SIZE: { width: 1.2, height: 1.5 },
    WINDOW_SPACING: { horizontal: 2, vertical: 3 },
    PROBABILITY_LIT: 0.6,
  },

  // نورپردازی شبانه خیابان و ماه
  LIGHTING: {
    LAMP_HEIGHT: 6,
    LAMP_SPACING: 15,
    LAMP_INTENSITY: 2.5,
    LAMP_RADIUS: 15,
    MAX_LAMPS: 200,
    MAX_ACTIVE_LIGHTS: 16,
    LAMP_COLOR: [1.0, 0.9, 0.7] as readonly [number, number, number],
    AMBIENT_COLOR: [0.05, 0.05, 0.1] as readonly [number, number, number],
    MOON_INTENSITY: 0.3,
    MOON_DIRECTION: [-0.3, -0.8, 0.5] as readonly [number, number, number],
  },

  // مه و جو شبانه
  ATMOSPHERE: {
    FOG_DENSITY: 0.015,
    FOG_START: 50,
    FOG_END: 300,
    FOG_COLOR: [0.02, 0.02, 0.05] as readonly [number, number, number],
    HAZE_HEIGHT: 2,
  },

  // سطوح جزئیات (LOD) بر حسب متر
  LOD: {
    HIGH_DETAIL_DISTANCE: 50,
    MEDIUM_DETAIL_DISTANCE: 100,
    LOW_DETAIL_DISTANCE: 200,
    CULL_DISTANCE: 400,
  },

  // تعداد مبلمان و جزئیات شهری
  FURNITURE: {
    BENCH_COUNT: 20,
    TREE_COUNT: 50,
    TRASH_CAN_COUNT: 30,
    TRAFFIC_LIGHT_COUNT: 8,
    SIGN_COUNT: 16,
    ELECTRIC_BOX_COUNT: 14,
    HYDRANT_COUNT: 14,
  },
} as const;

export type WorldConfig = typeof WORLD_CONFIG;
export default WORLD_CONFIG;
