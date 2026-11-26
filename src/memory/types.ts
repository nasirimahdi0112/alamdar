import type { Vec3 } from '@/math/Vec3';

/** دسته‌بندی هشت‌گانه خاطرات شهر */
export type MemoryCategoryId =
  | 'EVENT'
  | 'DIALOGUE'
  | 'CHOICE'
  | 'EMOTION'
  | 'LOCATION'
  | 'PERSON'
  | 'OBJECT'
  | 'WEATHER';

/** فراداده نمایشی یک دسته خاطره */
export interface MemoryCategoryInfo {
  readonly id: MemoryCategoryId;
  readonly name: string;
  readonly color: string;
  readonly icon: string;
  readonly emoji: string;
}

/** پارامترهای ساخت یک خاطره جدید */
export interface MemoryEntryInit {
  readonly id?: string;
  readonly night: number;
  readonly timestamp?: number;
  readonly category: MemoryCategoryId;
  readonly title: string;
  readonly description: string;
  readonly importance?: number;
  readonly location?: Vec3 | null;
  readonly characters?: string[];
  readonly tags?: string[];
  readonly isForgotten?: boolean;
  readonly linkedMemories?: string[];
}

/** فرمت فشرده و سریالایزشده یک خاطره برای localStorage */
export interface SerializedMemoryEntry {
  readonly id: string;
  readonly night: number;
  readonly timestamp: number;
  readonly category: MemoryCategoryId;
  readonly title: string;
  readonly description: string;
  readonly importance: number;
  readonly location: readonly [number, number, number] | null;
  readonly characters: string[];
  readonly tags: string[];
  readonly isForgotten: boolean;
  readonly linkedMemories: string[];
}

/** فرمت فایل ذخیره حافظه شهر */
export interface MemorySavePayload {
  readonly version: number;
  readonly timestamp: number;
  readonly compressed: boolean;
  readonly memories: SerializedMemoryEntry[];
}

/** گره نمایشی برای مصورسازی گراف حافظه */
export interface MemoryVisualNode {
  readonly id: string;
  readonly label: string;
  readonly category: MemoryCategoryId;
  readonly color: string;
  readonly importance: number;
  readonly night: number;
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

/** یال نمایشی برای مصورسازی گراف حافظه */
export interface MemoryVisualEdge {
  readonly from: string;
  readonly to: string;
  readonly weight: number;
}

/** داده کامل مصورسازی گراف حافظه */
export interface MemoryGraphData {
  readonly nodes: MemoryVisualNode[];
  readonly edges: MemoryVisualEdge[];
}

/** تأثیر خاطرات گذشته بر وضعیت فعلی شهر و دیالوگ‌ها */
export interface MemoryInfluenceReport {
  readonly moraleModifier: number;
  readonly trustModifier: number;
  readonly resilienceScore: number;
  readonly dominantEmotion: string;
  readonly activeThemes: string[];
}
