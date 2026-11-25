import type { Mat4 } from '@/math/Mat4';
import type { Quaternion } from '@/math/Quaternion';
import type { Vec3 } from '@/math/Vec3';

/** شناسه شش شخصیت قابل بازی */
export type CharacterType = 'sara' | 'hajreza' | 'mehdi' | 'fatemeh' | 'yousef' | 'drnouri';

/** حالت‌های ماشین حالت کاراکتر */
export type CharacterState =
  | 'idle'
  | 'walking'
  | 'running'
  | 'sprinting'
  | 'flag_carrying'
  | 'jumping'
  | 'falling'
  | 'landing'
  | 'stumbling'
  | 'interacting'
  | 'cutscene'
  | 'dead';

/** حالت‌های انیمیشن احساسی */
export type EmotionalType = 'cry' | 'laugh' | 'surprise' | 'emphasis';

/** آمار پایه هر شخصیت (۰ تا ۱۰۰) */
export interface StatsConfig {
  readonly stamina: number;
  readonly strength: number;
  readonly speed: number;
  readonly charisma: number;
}

/** پروفایل کامل داستانی و فنی هر شخصیت */
export interface CharacterProfile {
  readonly type: CharacterType;
  readonly name: string;
  readonly displayName: string;
  readonly age: number;
  readonly occupation: string;
  readonly heightMeters: number;
  readonly story: string;
  readonly specialAbility: string;
  readonly limitation: string;
  readonly accentColor: string;
  readonly stats: StatsConfig;
  readonly dialogues: readonly string[];
}

/** پیکربندی سازنده یک کاراکتر */
export interface CharacterConfig {
  readonly type: CharacterType;
  readonly displayName: string;
  readonly heightMeters: number;
  readonly stats: StatsConfig;
  readonly isNpc?: boolean;
}

/** تبدیل محلی یک استخوان در انیمیشن */
export interface BoneTransform {
  position?: Vec3;
  rotation: Quaternion;
  scale?: Vec3;
}

/** تعریف یک استخوان در پیکربندی اسکلت */
export interface BoneDefinition {
  readonly name: string;
  readonly parent: string | null;
  readonly localPosition: readonly [number, number, number];
}

/** پیکربندی ساخت اسکلت کامل کاراکتر */
export interface SkeletonConfig {
  readonly heightScale: number;
  readonly hunchAngle: number;
  readonly shoulderWidthScale: number;
  readonly bones: readonly BoneDefinition[];
}

/** رویداد زمان‌بندی‌شده داخل کلیپ انیمیشن (مثل صدای قدم) */
export interface AnimationEvent {
  readonly time: number;
  readonly name: string;
}

/** داده هندسی پوسته‌بندی‌شده (Skinned Mesh) آماده ارسال به GPU */
export interface SkinnedMeshData {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly uvs: Float32Array;
  /** چهار ایندکس استخوان برای هر رأس (بسته‌بندی در Float32Array برای سازگاری یکپارچه WebGPU/WebGL2) */
  readonly boneIndices: Float32Array;
  /** چهار وزن استخوان نرمال‌شده برای هر رأس */
  readonly boneWeights: Float32Array;
  /** برچسب متریال رأس: ۰ پوست، ۱ لباس، ۲ مو، ۳ چشم، ۴ بازتابنده/فلز */
  readonly materialTags: Float32Array;
  readonly indices: Uint32Array;
  readonly vertexCount: number;
  readonly indexCount: number;
}

/** مدل کامل تولیدشده توسط هر کلاس شخصیت (سارا، حاج‌رضا و ...) */
export interface CharacterModel {
  readonly type: CharacterType;
  readonly meshData: SkinnedMeshData;
  readonly atlasTexture: HTMLCanvasElement;
  readonly skinTexture: HTMLCanvasElement;
  readonly clothingTexture: HTMLCanvasElement;
  readonly hairTexture: HTMLCanvasElement;
  readonly eyeTexture: HTMLCanvasElement;
  readonly heightMeters: number;
  readonly hasHairPhysics: boolean;
  readonly hasClothPhysics: boolean;
}

/** آیتم موجودی کاراکتر */
export interface InventoryItem {
  readonly id: string;
  readonly type: 'flag' | 'flashlight' | 'cane' | 'backpack' | 'book' | 'skates' | 'handbag';
  readonly name: string;
  readonly description: string;
  active: boolean;
}

/** موجودیت قابل تعامل (مثل NPC یا پرچم) */
export interface Interactable {
  readonly id: string;
  readonly displayName: string;
  readonly promptText: string;
  getPosition(): Vec3;
  onInteract(actorName: string): string;
}

/** بسته ورودی تجمیع‌شده برای کنترل کاراکتر در هر فریم */
export interface CharacterInputData {
  readonly forward: number;
  readonly right: number;
  readonly run: boolean;
  readonly sprint: boolean;
  readonly jumpPressed: boolean;
  readonly interactPressed: boolean;
  readonly flagTogglePressed: boolean;
  readonly cameraYaw: number;
  readonly windDirection: Vec3;
  readonly windStrength: number;
  readonly canMove: boolean;
  readonly collisionCheck?: (pos: Vec3, radius: number) => boolean;
}

/** بسته آماده ارسال یک کاراکتر به پایپ‌لاین Skinned GPU */
export interface CharacterRenderUnit {
  readonly id: string;
  readonly type: CharacterType;
  readonly meshData: SkinnedMeshData;
  readonly atlasTexture: HTMLCanvasElement;
  readonly modelMatrix: Float32Array;
  /** ۶۴ ماتریس ۴×۴ استخوان (۱۰۲۴ float) آماده کپی مستقیم به Uniform Buffer */
  readonly boneMatrices: Float32Array;
}

/** دسته NPCها برای Instanced Rendering روی GPU */
export interface NpcInstancedBatch {
  readonly type: CharacterType;
  readonly meshData: SkinnedMeshData;
  readonly atlasTexture: HTMLCanvasElement;
  /** ۸ float به ازای هر نمونه: [x, y, z, rotY, scale, animPhase, speedNorm, tintSeed] */
  readonly instances: Float32Array;
  readonly count: number;
}

/** بسته کامل رندر تمام کاراکترهای صحنه (بازیکن + NPCهای Instanced + کاراکتر نمایشی منو) */
export interface CharacterRenderBatch {
  readonly activeCharacters: readonly CharacterRenderUnit[];
  readonly npcBatches: readonly NpcInstancedBatch[];
  readonly lightViewProj?: Mat4;
}

/** وضعیت خلاصه کاراکتر برای نمایش در CharacterHUD */
export interface CharacterHudSnapshot {
  readonly name: string;
  readonly displayName: string;
  readonly occupation: string;
  readonly state: CharacterState;
  readonly stamina: number;
  readonly maxStamina: number;
  readonly isCarryingFlag: boolean;
  readonly nearFlag: boolean;
  readonly interactionPrompt: string | null;
  readonly dialogueSpeaker: string | null;
  readonly dialogueText: string | null;
  readonly activeItemName: string | null;
}
