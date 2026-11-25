import DIALOGUE_CONFIG from '@/config/dialogueConfig';
import type { CharacterId, MemoryData, MemoryImportance, MemoryType } from './types';

const STORAGE_KEY = 'alamdar_memories_v1';

/**
 * کلاس خاطره منفرد قابل ثبت برای بازیکن، شخصیت‌ها و ژورنال خاطرات
 */
export class Memory implements MemoryData {
  public readonly id: string;
  public readonly timestamp: number;
  public readonly episode: number;
  public readonly type: MemoryType;
  public readonly description: string;
  public readonly characters: CharacterId[];
  public readonly importance: MemoryImportance;
  public readonly tags: string[];
  public isForgotten: boolean;

  public constructor(data: MemoryData) {
    this.id = data.id;
    this.timestamp = data.timestamp;
    this.episode = data.episode;
    this.type = data.type;
    this.description = data.description;
    this.characters = [...data.characters];
    this.importance = data.importance;
    this.tags = [...data.tags];
    this.isForgotten = data.isForgotten;
  }
}

/**
 * سیستم حافظه بازیکن و شخصیت‌ها (حداکثر ۵۰۰ خاطره، تفکیک بر اساس شخصیت، برچسب و اپیزود)
 */
export class MemorySystem {
  public readonly playerMemories: Memory[] = [];
  public readonly characterMemories: Map<CharacterId, Memory[]> = new Map();
  public readonly sharedMemories: Memory[] = [];

  private readonly maxMemories: number;

  public constructor(maxMemories: number = DIALOGUE_CONFIG.MEMORY.MAX_MEMORIES) {
    this.maxMemories = maxMemories;
  }

  /** ثبت یک خاطره جدید و مدیریت سقف حافظه با حذف کم‌اهمیت‌ترین خاطره در صورت پر شدن */
  public addMemory(memoryInput: MemoryData): void {
    const existing = this.playerMemories.find((m) => m.id === memoryInput.id);
    if (existing) return;

    const memory = memoryInput instanceof Memory ? memoryInput : new Memory(memoryInput);

    if (this.playerMemories.length >= this.maxMemories) {
      let lowestIdx = 0;
      for (let i = 1; i < this.playerMemories.length; i++) {
        if (this.playerMemories[i].importance < this.playerMemories[lowestIdx].importance) {
          lowestIdx = i;
        }
      }
      const removed = this.playerMemories.splice(lowestIdx, 1)[0];
      if (removed) {
        removed.isForgotten = true;
      }
    }

    this.playerMemories.push(memory);

    for (const charId of memory.characters) {
      let list = this.characterMemories.get(charId);
      if (!list) {
        list = [];
        this.characterMemories.set(charId, list);
      }
      list.push(memory);
    }

    if (memory.characters.length >= 2 || memory.importance >= 4) {
      this.sharedMemories.push(memory);
    }
  }

  /** دریافت تمام خاطرات فعال یا خاطرات مربوط به یک شخصیت خاص */
  public getMemories(characterId?: CharacterId): Memory[] {
    const source = characterId ? (this.characterMemories.get(characterId) ?? []) : this.playerMemories;
    return source.filter((m) => !m.isForgotten);
  }

  public getMemoriesByTag(tag: string): Memory[] {
    const needle = tag.trim().toLowerCase();
    return this.playerMemories.filter(
      (m) => !m.isForgotten && m.tags.some((t) => t.toLowerCase().includes(needle))
    );
  }

  public getRecentMemories(count: number): Memory[] {
    const active = this.playerMemories.filter((m) => !m.isForgotten);
    return active.slice(Math.max(0, active.length - count)).reverse();
  }

  public forgetMemory(id: string): void {
    const mem = this.playerMemories.find((m) => m.id === id);
    if (mem) {
      mem.isForgotten = true;
    }
  }

  public hasMemory(description: string): boolean {
    const q = description.trim();
    return this.playerMemories.some((m) => !m.isForgotten && m.description.includes(q));
  }

  public getMemoryCount(): number {
    return this.playerMemories.filter((m) => !m.isForgotten).length;
  }

  public save(): void {
    try {
      const payload = this.playerMemories.map((m) => ({
        id: m.id,
        timestamp: m.timestamp,
        episode: m.episode,
        type: m.type,
        description: m.description,
        characters: m.characters,
        importance: m.importance,
        tags: m.tags,
        isForgotten: m.isForgotten,
      }));
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // در صورت محدودیت فضای مرورگر، بدون خطا ادامه می‌دهد
    }
  }

  public load(): void {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const list = JSON.parse(raw) as MemoryData[];
      if (!Array.isArray(list)) return;
      this.playerMemories.length = 0;
      this.characterMemories.clear();
      this.sharedMemories.length = 0;
      for (const item of list) {
        this.addMemory(item);
      }
    } catch {
      // نادیده گرفتن داده ذخیره‌شده نامعتبر
    }
  }
}
