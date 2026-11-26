import MEMORY_CONFIG from '@/config/memoryConfig';
import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import type { MemoryCategoryId, MemoryEntryInit, SerializedMemoryEntry } from './types';

let memorySequence = 1;

/**
 * مدل یک خاطره ثبت‌شده در حافظه شهر (رویداد، دیالوگ، انتخاب، احساس، مکان، شخص، شیء یا آب‌وهوا)
 */
export class MemoryEntry {
  public readonly id: string;
  public readonly night: number;
  public readonly timestamp: number;
  public readonly category: MemoryCategoryId;
  public readonly title: string;
  public readonly description: string;
  public importance: number;
  public readonly location: Vec3 | null;
  public readonly characters: string[];
  public readonly tags: string[];
  public isForgotten: boolean;
  public readonly linkedMemories: string[];

  public constructor(init: MemoryEntryInit) {
    this.id = init.id ?? `mem_${String(init.night).padStart(3, '0')}_${String(memorySequence++).padStart(4, '0')}`;
    this.night = Math.max(1, Math.round(init.night));
    this.timestamp = init.timestamp ?? Date.now();
    this.category = init.category;
    this.title = init.title;
    this.description = init.description;
    this.importance = Math.round(
      MathUtils.clamp(init.importance ?? MEMORY_CONFIG.IMPORTANCE.MODERATE, 1, 5)
    );
    this.location = init.location ? init.location.clone() : null;
    this.characters = init.characters ? [...init.characters] : [];
    this.tags = init.tags ? [...init.tags] : [];
    this.isForgotten = init.isForgotten ?? false;
    this.linkedMemories = init.linkedMemories ? [...init.linkedMemories] : [];
  }

  /** اتصال این خاطره به شناسه یک خاطره مرتبط دیگر */
  public linkTo(otherId: string): void {
    if (otherId !== this.id && !this.linkedMemories.includes(otherId)) {
      this.linkedMemories.push(otherId);
    }
  }

  /** تبدیل خاطره به ساختار فشرده JSON برای ذخیره پایدار */
  public serialize(): SerializedMemoryEntry {
    return {
      id: this.id,
      night: this.night,
      timestamp: this.timestamp,
      category: this.category,
      title: this.title,
      description: this.description,
      importance: this.importance,
      location: this.location ? [this.location.x, this.location.y, this.location.z] : null,
      characters: [...this.characters],
      tags: [...this.tags],
      isForgotten: this.isForgotten,
      linkedMemories: [...this.linkedMemories],
    };
  }

  /** بازسازی شیء MemoryEntry از داده ذخیره‌شده */
  public static deserialize(data: SerializedMemoryEntry): MemoryEntry {
    return new MemoryEntry({
      id: data.id,
      night: data.night,
      timestamp: data.timestamp,
      category: data.category,
      title: data.title,
      description: data.description,
      importance: data.importance,
      location: data.location ? new Vec3(data.location[0], data.location[1], data.location[2]) : null,
      characters: data.characters,
      tags: data.tags,
      isForgotten: data.isForgotten,
      linkedMemories: data.linkedMemories,
    });
  }
}
