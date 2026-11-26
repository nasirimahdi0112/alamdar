import MEMORY_CONFIG from '@/config/memoryConfig';
import { MemoryEntry } from './MemoryEntry';
import type { MemorySavePayload, SerializedMemoryEntry } from './types';

const STORAGE_KEY = 'alamdar_city_memory_v1';

/**
 * ماندگاری و ذخیره‌سازی فشرده حافظه شهر در localStorage با پشتیبانی از ذخیره خودکار هر ۶۰ ثانیه
 */
export class MemoryPersistence {
  private readonly storage: Storage | null;
  public saveInterval: number = MEMORY_CONFIG.STORAGE.SAVE_INTERVAL;
  public lastSaveTime = 0;
  public autoSaveEnabled: boolean = MEMORY_CONFIG.STORAGE.AUTO_SAVE;
  private lastSavedBytes = 0;

  public constructor() {
    this.storage = typeof window !== 'undefined' ? window.localStorage : null;
  }

  public init(): void {
    this.lastSaveTime = Date.now();
  }

  /** فشرده‌سازی سبک (تبدیل کلیدهای پرتکرار و حذف فاصله اضافی) و ذخیره در localStorage */
  public save(memories: readonly MemoryEntry[]): void {
    if (!this.storage) return;
    try {
      const payload: MemorySavePayload = {
        version: 1,
        timestamp: Date.now(),
        compressed: MEMORY_CONFIG.STORAGE.COMPRESSION,
        memories: memories.map((m) => m.serialize()),
      };
      const raw = JSON.stringify(payload);
      const encoded = MEMORY_CONFIG.STORAGE.COMPRESSION ? this.compressString(raw) : raw;
      this.storage.setItem(STORAGE_KEY, encoded);
      this.lastSaveTime = payload.timestamp;
      this.lastSavedBytes = encoded.length * 2;
    } catch {
      // در صورت پر شدن سهمیه حافظه مرورگر، خطا نادیده گرفته می‌شود
    }
  }

  /** بارگذاری و بازگشایی خاطرات ذخیره‌شده */
  public load(): MemoryEntry[] {
    if (!this.storage) return [];
    try {
      const stored = this.storage.getItem(STORAGE_KEY);
      if (!stored) return [];
      this.lastSavedBytes = stored.length * 2;
      const raw = stored.startsWith('CMP1:') ? this.decompressString(stored) : stored;
      const parsed = JSON.parse(raw) as Partial<MemorySavePayload>;
      if (!Array.isArray(parsed.memories)) return [];
      return parsed.memories
        .filter((item): item is SerializedMemoryEntry => Boolean(item && typeof item.id === 'string'))
        .map((item) => MemoryEntry.deserialize(item));
    } catch {
      return [];
    }
  }

  /** ذخیره خودکار در صورت سپری شدن بازه زمانی (پیش‌فرض ۶۰ ثانیه) */
  public autoSave(memories: readonly MemoryEntry[]): boolean {
    if (!this.autoSaveEnabled) return false;
    const now = Date.now();
    if (now - this.lastSaveTime < this.saveInterval * 1000) return false;
    this.save(memories);
    return true;
  }

  public getLastSaveTime(): number {
    return this.lastSaveTime;
  }

  public getSaveSize(): number {
    return this.lastSavedBytes;
  }

  public clearSaves(): void {
    try {
      this.storage?.removeItem(STORAGE_KEY);
      this.lastSavedBytes = 0;
    } catch {
      // خطای دسترسی نادیده گرفته می‌شود
    }
  }

  public dispose(): void {
    // منابع DOM ندارد
  }

  /** فشرده‌سازی دیکشنری کلیدهای تکرارشونده JSON برای کاهش حجم localStorage */
  private compressString(input: string): string {
    const compacted = input
      .replace(/"description":/g, '"~d":')
      .replace(/"importance":/g, '"~i":')
      .replace(/"characters":/g, '"~c":')
      .replace(/"linkedMemories":/g, '"~l":')
      .replace(/"isForgotten":/g, '"~f":')
      .replace(/"timestamp":/g, '"~t":')
      .replace(/"category":/g, '"~g":')
      .replace(/"location":/g, '"~o":');
    return `CMP1:${compacted}`;
  }

  private decompressString(input: string): string {
    const body = input.slice(5);
    return body
      .replace(/"~d":/g, '"description":')
      .replace(/"~i":/g, '"importance":')
      .replace(/"~c":/g, '"characters":')
      .replace(/"~l":/g, '"linkedMemories":')
      .replace(/"~f":/g, '"isForgotten":')
      .replace(/"~t":/g, '"timestamp":')
      .replace(/"~g":/g, '"category":')
      .replace(/"~o":/g, '"location":');
  }
}
