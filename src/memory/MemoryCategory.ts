import MEMORY_CONFIG from '@/config/memoryConfig';
import type { MemoryCategoryId, MemoryCategoryInfo } from './types';

const CATEGORY_EMOJIS: Readonly<Record<MemoryCategoryId, string>> = {
  EVENT: '⚡',
  DIALOGUE: '💬',
  CHOICE: '🌿',
  EMOTION: '❤️',
  LOCATION: '📍',
  PERSON: '👤',
  OBJECT: '📦',
  WEATHER: '🌧️',
};

/**
 * مدیریت دسته‌بندی‌های هشت‌گانه حافظه شهر به همراه رنگ، نام فارسی و آیکون
 */
export class MemoryCategory {
  public static readonly ALL_IDS: readonly MemoryCategoryId[] = [
    'EVENT',
    'DIALOGUE',
    'CHOICE',
    'EMOTION',
    'LOCATION',
    'PERSON',
    'OBJECT',
    'WEATHER',
  ];

  /** دریافت اطلاعات نمایشی یک دسته خاص */
  public static getInfo(id: MemoryCategoryId): MemoryCategoryInfo {
    const cfg = MEMORY_CONFIG.CATEGORIES[id];
    return {
      id,
      name: cfg.name,
      color: cfg.color,
      icon: cfg.icon,
      emoji: CATEGORY_EMOJIS[id],
    };
  }

  /** فهرست کامل همه دسته‌ها */
  public static getAll(): MemoryCategoryInfo[] {
    return MemoryCategory.ALL_IDS.map((id) => MemoryCategory.getInfo(id));
  }

  /** بررسی معتبر بودن شناسه دسته */
  public static isValid(value: string): value is MemoryCategoryId {
    return (MemoryCategory.ALL_IDS as readonly string[]).includes(value.toUpperCase());
  }

  /** نرمال‌سازی رشته به شناسه معتبر دسته */
  public static normalize(value: string): MemoryCategoryId {
    const upper = value.toUpperCase();
    return MemoryCategory.isValid(upper) ? upper : 'EVENT';
  }
}
