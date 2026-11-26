/**
 * پیکربندی جامع عملکرد، پروفایلینگ، LOD، Culling، حافظه، کیفیت و استریمینگ (فاز ۱۱)
 */
const PERFORMANCE_CONFIG = {
  // اهداف فریم‌ریت و بودجه زمانی هر فریم
  FRAME_RATE: {
    TARGET_FPS: 60,
    MIN_FPS: 30,
    MAX_FPS: 120,
    FRAME_BUDGET_MS: 16.67,
    PHYSICS_BUDGET_MS: 4.0,
    RENDER_BUDGET_MS: 8.0,
    UPDATE_BUDGET_MS: 2.0,
    AUDIO_BUDGET_MS: 1.0,
  },

  // تنظیمات پروفایلینگ و آستانه هشدارها
  PROFILING: {
    ENABLED: false, // در حالت عادی غیرفعال؛ در حالت دیباگ فعال می‌شود تا سربار صفر بماند
    SAMPLE_RATE: 60,
    HISTORY_SIZE: 300,
    WARNING_THRESHOLD_MS: 20,
    CRITICAL_THRESHOLD_MS: 33,
  },

  // تنظیمات سطح جزئیات (LOD)
  LOD: {
    HIGH_DETAIL_DISTANCE: 30,
    MEDIUM_DETAIL_DISTANCE: 80,
    LOW_DETAIL_DISTANCE: 150,
    IMPOSTOR_DISTANCE: 300,
    CULL_DISTANCE: 400,
    TRANSITION_SPEED: 2.0,
    UPDATE_INTERVAL: 0.5,
  },

  // تنظیمات حذف اشیاء غیرقابل مشاهده (Culling)
  CULLING: {
    FRUSTUM_MARGIN: 0.1,
    OCCLUSION_ENABLED: true,
    OCCLUSION_QUERY_INTERVAL: 10,
    DISTANCE_CULL_ENABLED: true,
    SMALL_OBJECT_CULL_SIZE: 0.5,
  },

  // تنظیمات بودجه حافظه و استخرها
  MEMORY: {
    MAX_TEXTURE_MEMORY_MB: 512,
    MAX_GEOMETRY_MEMORY_MB: 256,
    MAX_AUDIO_MEMORY_MB: 128,
    POOL_INITIAL_SIZE: 100,
    POOL_MAX_SIZE: 10000,
    GC_INTERVAL_MS: 5000,
  },

  // تنظیمات پریست کیفیت و رزولوشن پویا
  QUALITY: {
    PRESETS: ['ultra', 'high', 'medium', 'low', 'minimum'] as const,
    DEFAULT_PRESET: 'high' as const,
    AUTO_DETECT: true,
    DYNAMIC_RESOLUTION: true,
    MIN_RESOLUTION_SCALE: 0.5,
    MAX_RESOLUTION_SCALE: 1.0,
  },

  // تنظیمات بارگذاری و استریمینگ
  LOADING: {
    MAX_CONCURRENT_LOADS: 4,
    PRIORITY_LEVELS: 5,
    STREAM_DISTANCE: 200,
    PRELOAD_RADIUS: 100,
    UNLOAD_DISTANCE: 300,
  },

  // تنظیمات بهینه‌سازی جمعیت
  CROWD: {
    MAX_VISIBLE: 5000,
    MAX_ACTIVE_AI: 1000,
    AI_UPDATE_INTERVAL: 0.1,
    IMPOSTOR_DISTANCE: 150,
    CULL_DISTANCE: 300,
  },
} as const;

export type QualityPresetName = (typeof PERFORMANCE_CONFIG.QUALITY.PRESETS)[number];
export default PERFORMANCE_CONFIG;
