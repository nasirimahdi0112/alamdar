import type { Quaternion } from '@/math/Quaternion';
import type { Vec3 } from '@/math/Vec3';

/**
 * وضعیت‌های اصلی چرخه حیات بازی
 */
export enum GameState {
  LOADING = 'LOADING',
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  CUTSCENE = 'CUTSCENE',
}

/**
 * وضعیت حلقه اصلی بازی
 */
export enum LoopState {
  STOPPED = 'STOPPED',
  RUNNING = 'RUNNING',
  PAUSED = 'PAUSED',
}

/**
 * نوع رندرر گرافیکی فعال
 */
export type GraphicsBackend = 'WebGPU' | 'WebGL2';

/**
 * تبدیل سه‌بعدی هر موجودیت در فضا
 */
export interface Transform {
  position: Vec3;
  rotation: Quaternion;
  scale: Vec3;
}

/**
 * ذره منفرد در شبیه‌سازی فیزیک پارچه به روش Verlet
 */
export interface ClothParticle {
  position: Vec3;
  previousPosition: Vec3;
  pinned: boolean;
  mass: number;
}

/**
 * داده مش هندسی آماده ارسال به GPU
 */
export interface MeshData {
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  weights?: Float32Array;
  indices: Uint32Array;
  vertexCount: number;
  indexCount: number;
}

/**
 * داده وضعیت صحنه برای ارسال به رندرر در هر فریم
 */
export interface RenderSceneData {
  readonly time: number;
  readonly windDirection: Vec3;
  readonly windStrength: number;
  readonly lightDirection: Vec3;
  readonly flagPositions: Float32Array;
  readonly flagNormals: Float32Array;
  readonly flagUvs: Float32Array;
  readonly flagWeights: Float32Array;
  readonly flagIndices: Uint32Array;
  readonly flagModelMatrix: Float32Array;
  readonly poleMesh: MeshData;
  readonly poleModelMatrix: Float32Array;
  readonly groundMesh: MeshData;
  readonly groundModelMatrix: Float32Array;
  readonly flagTextureCanvas: HTMLCanvasElement;
  readonly groundTextureCanvas: HTMLCanvasElement;
  readonly skyTextureCanvas: HTMLCanvasElement;
  readonly enableRocketStreak: boolean;
  readonly worldBatch?: import('@/world/types').WorldRenderBatch | null;
  readonly characterBatch?: import('@/character/types').CharacterRenderBatch | null;
  readonly crowdBatch?: import('@/crowd/types').CrowdRenderBatch | null;
  readonly weatherBatch?: import('@/weather/types').WeatherRenderBatch | null;
  readonly cinematicPost?: import('@/cinematic/types').CinematicPostState | null;
}

/**
 * رابط استاندارد صحنه‌های قابل مدیریت توسط SceneManager
 */
export interface Scene {
  readonly name: string;
  init(): Promise<void> | void;
  update(dt: number): void;
  render(): void;
  destroy(): void;
}

/**
 * امضای تابع شنونده رویدادها در EventBus
 */
export type EventCallback<T = unknown> = (payload: T) => void;

/**
 * نقشه رویدادهای تایپ‌شده موتور بازی
 */
export interface EngineEventMap {
  'engine:stateChanged': { previous: GameState; current: GameState };
  'loading:progress': { progress: number; message: string };
  'wind:changed': { strength: number; direction: Vec3 };
  'weather:changed': { type: import('@/weather/types').WeatherType; name: string };
  'renderer:ready': { backend: GraphicsBackend };
  'renderer:error': { message: string };
  'fps:updated': { fps: number };
  'mission:started': { missionId: string; title: string };
  'mission:completed': { missionId: string; title: string };
  'mission:failed': { missionId: string; title: string; reason: string };
  'achievement:unlocked': { id: string; name: string };
  'cinematic:started': { cutsceneId: string };
  'cinematic:ended': { cutsceneId: string; skipped: boolean };
}

/**
 * مختصات دو بعدی ماوس
 */
export interface MousePosition {
  readonly x: number;
  readonly y: number;
  readonly ndcX: number;
  readonly ndcY: number;
}

/**
 * تغییرات جابجایی ماوس در یک فریم
 */
export interface MouseDelta {
  readonly dx: number;
  readonly dy: number;
}
