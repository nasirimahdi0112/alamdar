import type { Vec3 } from '@/math/Vec3';
import type { CameraPath } from './CameraPath';
import type { CameraShot } from './CameraShot';

/** انواع منحنی مسیر دوربین */
export type CurveType = 'linear' | 'bezier' | 'catmull-rom';

/** توابع نرم‌سازی حرکت */
export type EasingType =
  | 'linear'
  | 'easeIn'
  | 'easeOut'
  | 'easeInOut'
  | 'easeInCubic'
  | 'easeOutCubic'
  | 'easeInOutCubic';

/** انواع نماهای سینمایی دوربین */
export type ShotType =
  | 'establishing'
  | 'close_up'
  | 'extreme_close_up'
  | 'medium'
  | 'wide'
  | 'extreme_wide'
  | 'tracking'
  | 'crane'
  | 'dolly'
  | 'pan'
  | 'tilt'
  | 'zoom'
  | 'orbit'
  | 'follow'
  | 'pov'
  | 'over_shoulder'
  | 'drone'
  | 'static';

/** انواع ترنزیشن‌های سینمایی */
export type TransitionType =
  | 'fade'
  | 'cut'
  | 'dissolve'
  | 'wipe'
  | 'match_cut'
  | 'jump_cut'
  | 'whip_pan'
  | 'iris'
  | 'luma'
  | 'montage';

/** پیش‌تنظیم‌های رنگ‌بندی سینمایی */
export type ColorPreset = 'cold_night' | 'epic' | 'sad' | 'memory' | 'storm' | 'neutral';

/** نام‌های افکت‌های دوربین */
export type CinematicEffectName =
  | 'dof'
  | 'lensFlare'
  | 'vignette'
  | 'filmGrain'
  | 'motionBlur'
  | 'colorGrading'
  | 'slowMotion'
  | 'shake';

/** وضعیت پخش‌کننده کات‌سین */
export type PlayerState = 'idle' | 'playing' | 'paused' | 'finished';

/** تم‌های موسیقی پروسیجرال سینمایی */
export type CinematicMusicTrack = 'main' | 'epic' | 'sad' | 'fear' | 'hope' | 'piano' | 'silence';

/** خط زیرنویس/دیالوگ در کات‌سین */
export interface CutsceneDialogueLine {
  readonly id: string;
  readonly speaker: string;
  readonly speakerColor?: string;
  readonly text: string;
  readonly startTime: number;
  readonly duration: number;
}

/** رویداد صوتی زمان‌بندی‌شده در کات‌سین */
export interface AudioCue {
  readonly id: string;
  readonly kind: 'music' | 'sfx' | 'dialogue';
  readonly trackOrSfx: string;
  readonly time: number;
  readonly volume?: number;
}

/** رویداد افکت سینمایی در یک نما یا کات‌سین */
export interface ShotEffect {
  readonly name: CinematicEffectName;
  readonly enabled: boolean;
  readonly params?: Record<string, number>;
  readonly preset?: ColorPreset;
}

/** رویداد زمان‌بندی‌شده افکت در سطح کات‌سین */
export interface EffectCue {
  readonly time: number;
  readonly duration?: number;
  readonly effect: ShotEffect;
}

/** متن سینمایی روی صفحه (عنوان بازی، عنوان فصل یا جمله پایانی) */
export interface TitleOverlayCue {
  readonly text: string;
  readonly subtitle?: string;
  readonly startTime: number;
  readonly duration: number;
  readonly style?: 'title' | 'chapter' | 'ending';
}

/** پیکربندی یک نمای دوربین */
export interface ShotConfig {
  readonly id: string;
  readonly type: ShotType;
  readonly position: Vec3;
  readonly lookAt: Vec3;
  readonly fov?: number;
  readonly duration: number;
  readonly path?: CameraPath | null;
  readonly effects?: ShotEffect[];
  readonly dialogues?: CutsceneDialogueLine[];
  readonly audio?: AudioCue[];
  readonly transitionIn?: TransitionType;
  readonly transitionOut?: TransitionType;
  readonly shakeIntensity?: number;
  readonly slowMotionFactor?: number;
  readonly titleOverlay?: TitleOverlayCue;
}

/** نوع ماشه آغاز خودکار کات‌سین */
export type CutsceneTriggerType = 'automatic' | 'proximity' | 'dialogue' | 'event' | 'mission';

/** شرط ماشه کات‌سین */
export interface TriggerCondition {
  readonly episode?: number;
  readonly missionId?: string;
  readonly dialogueId?: string;
  readonly eventName?: string;
  readonly position?: Vec3;
  readonly radius?: number;
}

/** تعریف ماشه کات‌سین */
export interface CutsceneTriggerConfig {
  readonly type: CutsceneTriggerType;
  readonly condition: TriggerCondition;
  readonly once: boolean;
}

/** دسته‌بندی کات‌سین برای آرشیو و نمایش در گالری */
export type CutsceneCategory = 'intro_outro' | 'episode' | 'character' | 'event' | 'ending';

/** پیکربندی کامل یک کات‌سین */
export interface CutsceneConfig {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly category: CutsceneCategory;
  readonly shots: CameraShot[];
  readonly dialogues?: CutsceneDialogueLine[];
  readonly audio?: AudioCue[];
  readonly effects?: EffectCue[];
  readonly titles?: TitleOverlayCue[];
  readonly musicTrack?: CinematicMusicTrack;
  readonly colorPreset?: ColorPreset;
  readonly episode: number;
  readonly act: number;
  readonly isSkippable?: boolean;
  readonly isInterruptible?: boolean;
  readonly prerequisites?: string[];
  readonly triggers?: CutsceneTriggerConfig[];
}

/** بردار دو بعدی ساده برای شبح‌های لنز فلر و محاسبات صفحه */
export interface Vec2Data {
  x: number;
  y: number;
}

/** خلاصه وضعیت افکت‌های پس‌پردازش برای ارسال به رندرر WebGPU یا لایه کامپوزیتور */
export interface CinematicPostState {
  readonly active: boolean;
  readonly vignetteIntensity: number;
  readonly vignetteRadius: number;
  readonly vignetteSoftness: number;
  readonly vignetteColor: readonly [number, number, number];
  readonly grainIntensity: number;
  readonly grainSize: number;
  readonly contrast: number;
  readonly saturation: number;
  readonly temperature: number;
  readonly tint: number;
  readonly shadows: readonly [number, number, number];
  readonly highlights: readonly [number, number, number];
  readonly dofBlur: number;
  readonly dofFocusDistance: number;
  readonly motionBlurAmount: number;
  readonly motionBlurAngle: number;
  readonly letterboxRatio: number;
  readonly timeScale: number;
}

/** رابط اختیاری پل اتصال سینمایی به دنیای بازی */
export interface CinematicWorldBridge {
  onCutsceneStart?: (cutsceneId: string) => void;
  onCutsceneEnd?: (cutsceneId: string, skipped: boolean) => void;
  onSubtitle?: (speaker: string, text: string) => void;
  onWeatherPreset?: (weather: string) => void;
  onCrowdEvent?: (eventName: string) => void;
  getPlayerPosition?: () => Vec3;
  getFlagPosition?: () => Vec3;
}
