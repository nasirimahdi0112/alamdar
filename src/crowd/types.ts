import type { Vec3 } from '@/math/Vec3';

/** دسته‌بندی جمعیتی افراد در شهر */
export type CrowdType =
  | 'MALE_YOUNG'
  | 'MALE_MIDDLE'
  | 'MALE_ELDER'
  | 'FEMALE_YOUNG'
  | 'FEMALE_MIDDLE'
  | 'FEMALE_ELDER'
  | 'CHILD';

/** حالت‌های رفتاری هر فرد در جمعیت */
export type CrowdState =
  | 'WANDERING'
  | 'FOLLOWING'
  | 'GATHERING'
  | 'MARCHING'
  | 'CHANTING'
  | 'CELEBRATING'
  | 'RESTING'
  | 'DISPERSING'
  | 'REACTING';

/** نوع ساختار بدنی */
export type BodyType = 'slim' | 'average' | 'heavy';

/** سبک پوشاک فرد */
export type ClothingStyle = 'casual' | 'formal' | 'traditional' | 'religious';

/** انواع تشکیل‌های سازمان‌یافته جمعیت */
export type FormationType = 'mob' | 'line' | 'circle' | 'column' | 'cluster';

/** سطح روحیه ملی برای رنگ‌بندی HUD و رفتارهای کلان */
export type MoraleLevel = 'low' | 'medium' | 'high' | 'epic';

/** انواع رویدادهای مؤثر بر جمعیت */
export type CrowdEventType =
  | 'EXPLOSION'
  | 'LEADER_ARRIVAL'
  | 'FLAG_RAISED'
  | 'RAIN_START'
  | 'CHANT_START'
  | 'NEWS_GOOD'
  | 'NEWS_BAD';

/** نوع واکنش لحظه‌ای فرد به رویداد */
export type ReactionKind = 'fear' | 'joy' | 'attention' | 'sadness' | 'shelter';

/** رویداد تغییردهنده روحیه جمعی */
export interface MoraleEvent {
  readonly type:
    | 'FLAG_PICKED_UP'
    | 'CHANT_STARTED'
    | 'EXPLOSION_NEARBY'
    | 'LEADER_SPEECH'
    | 'RAIN_STARTED'
    | 'NIGHT_PROGRESS';
  readonly delta: number;
  readonly center: Vec3;
  readonly radius: number;
  readonly label: string;
}

/** مشخصات ظاهری یک فرد تولیدشده توسط CrowdAppearanceGenerator */
export interface CrowdAppearance {
  height: number;
  bodyType: BodyType;
  skinColor: Vec3;
  hairColor: Vec3;
  hairStyle: number;
  clothingColor: Vec3;
  clothingStyle: ClothingStyle;
  accessories: string[];
  isFemale: boolean;
  isChild: boolean;
  isElder: boolean;
  hasChador: boolean;
}

/** وضعیت انیمیشن پروسیجرال یک فرد در جمعیت */
export interface CrowdAnimationState {
  clipName: string;
  time: number;
  speed: number;
  emotionIntensity: number;
  /** ۸ وزن انیمیشن برای ارسال مستقیم به شیدر GPU:
   * [0]=idle, [1]=walk, [2]=march, [3]=chant, [4]=celebrate, [5]=reactFear, [6]=phase, [7]=gestureAmp */
  readonly weights: Float32Array;
}

/** پرچم‌های وضعیت لحظه‌ای هر فرد */
export interface EntityFlags {
  active: boolean;
  inFormation: boolean;
  isChanting: boolean;
  isLeader: boolean;
  wantsDespawn: boolean;
  reactionKind: ReactionKind;
  reactionTimer: number;
  fatigue: number;
  timeInWorld: number;
}

/** تعریف یک شعار جمعی با ریتم و متن فارسی */
export interface Chant {
  readonly name: string;
  readonly lyrics: readonly string[];
  readonly rhythm: number; // ضرب در دقیقه (BPM)
  readonly duration: number; // ثانیه
  readonly moraleBoost: number;
}

/** مسیر مسیریابی A* روی شبکه خیابان‌ها */
export interface Path {
  readonly points: Vec3[];
  readonly totalLength: number;
}

/** مانع دایره‌ای برای اجتناب در مسیریابی */
export interface Obstacle {
  readonly position: Vec3;
  readonly radius: number;
}

/** نقشه حرارتی تراکم جمعیت برای نمایش روی مینی‌مپ و تصمیم‌گیری Spawn */
export interface DensityMap {
  readonly gridSize: number;
  readonly cellSize: number;
  readonly worldHalfExtent: number;
  readonly cells: Float32Array;
  readonly maxDensity: number;
}

/** نتیجه گفتگوی کوتاه با یک فرد در جمعیت */
export interface DialogueResult {
  readonly speakerName: string;
  readonly text: string;
  readonly moraleBonus: number;
  readonly itemHint?: string;
}

/** داده‌های UV و زاویه برای یک بیلبورد Impostor */
export interface ImpostorData {
  readonly angleIndex: number;
  readonly animIndex: number;
  readonly uOffset: number;
  readonly vOffset: number;
  readonly uScale: number;
  readonly vScale: number;
}

/** نقطه ورود یا تجمع در شهر */
export interface CrowdPoint {
  readonly position: Vec3;
  readonly rateOrCapacity: number;
  readonly label: string;
}

/** مسیر اصلی خیابان در سیستم جریان جمعیت */
export interface Pathway {
  readonly start: Vec3;
  readonly end: Vec3;
  readonly width: number;
}

/** بسته آماده ارسال جمعیت به رندرر WebGPU و WebGL2 بدون تخصیص حافظه جدید */
export interface CrowdRenderBatch {
  /** هر نمونه دقیقاً ۳۰ float = ۱۲۰ بایت: 16 modelMatrix + 8 animWeights + 3 colorTint + 3 scale */
  readonly lod0Data: Float32Array;
  readonly lod0Count: number;
  readonly lod1Data: Float32Array;
  readonly lod1Count: number;
  readonly lod2Data: Float32Array;
  readonly lod2Count: number;
  /** بیلبوردهای Impostor (۱۲ float به ازای هر نمونه: pos3, scale2, uvRect4, tint3) */
  readonly impostorData: Float32Array;
  readonly impostorCount: number;
  /** داده‌های سایه فقط برای افراد نزدیک (<۵۰ متر) با فرمت ۳۰ float */
  readonly shadowData: Float32Array;
  readonly shadowCount: number;
  readonly impostorAtlas: HTMLCanvasElement;
}

/** وضعیت خلاصه سیستم جمعیت برای HUD (شمارنده، نوار روحیه، شعار و نقشه حرارتی) */
export interface CrowdHudSnapshot {
  readonly totalCount: number;
  readonly visibleCount: number;
  readonly morale: number;
  readonly moraleLevel: MoraleLevel;
  readonly isChanting: boolean;
  readonly chantText: string | null;
  readonly chantProgress: number;
  readonly chanterCount: number;
  readonly activeEventLabel: string | null;
  readonly showHeatmap: boolean;
  readonly densityMap: DensityMap | null;
}
