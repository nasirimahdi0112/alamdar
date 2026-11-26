import NIGHT_CONFIG from '@/config/nightConfig';
import type { Vec3 } from '@/math/Vec3';
import { MemoryCategory } from './MemoryCategory';
import { MemoryDecay } from './MemoryDecay';
import { MemoryEntry } from './MemoryEntry';
import { MemoryGraph } from './MemoryGraph';
import { MemoryInfluence } from './MemoryInfluence';
import { MemoryPersistence } from './MemoryPersistence';
import { MemoryVisualization } from './MemoryVisualization';
import type { MemoryCategoryId, MemoryEntryInit, MemoryInfluenceReport } from './types';

/**
 * حافظه جامع شهر (CityMemory):
 * پشتیبانی از بیش از ۱۰۰۰ خاطره با دسته‌بندی هشت‌گانه، گراف ارتباطی، کش شبانه، جستجو و ذخیره خودکار هر ۶۰ ثانیه
 */
export class CityMemory {
  public readonly entries: MemoryEntry[] = [];
  public readonly graph: MemoryGraph;
  public readonly categories: Map<string, MemoryEntry[]> = new Map();
  public readonly persistence: MemoryPersistence;
  public readonly decay: MemoryDecay;
  public readonly influence: MemoryInfluence;
  public readonly visualization: MemoryVisualization;

  public readonly maxEntries: number;
  public currentNight = 1;

  private readonly nightCache: Map<number, MemoryEntry[]> = new Map();
  private onMemoryAdded: ((entry: MemoryEntry) => void) | null = null;
  private initialized = false;

  public constructor(maxEntries: number = NIGHT_CONFIG.MEMORY.MAX_ENTRIES) {
    this.maxEntries = Math.max(100, maxEntries);
    this.graph = new MemoryGraph();
    this.persistence = new MemoryPersistence();
    this.decay = new MemoryDecay(NIGHT_CONFIG.MEMORY.DECAY_ENABLED);
    this.influence = new MemoryInfluence();
    this.visualization = new MemoryVisualization();

    for (const cat of MemoryCategory.ALL_IDS) {
      this.categories.set(cat, []);
    }
  }

  public setOnMemoryAdded(cb: (entry: MemoryEntry) => void): void {
    this.onMemoryAdded = cb;
  }

  /** مقداردهی اولیه و بارگذاری تدریجی خاطرات ذخیره‌شده */
  public async init(): Promise<void> {
    if (this.initialized) return;
    this.persistence.init();
    this.load();
    this.initialized = true;
  }

  /** افزودن خاطره جدید با رعایت سقف ۱۰۰۰ خاطره و حذف کم‌اهمیت‌ترین در صورت تکمیل ظرفیت */
  public addMemory(entryOrInit: MemoryEntry | MemoryEntryInit): MemoryEntry {
    const entry = entryOrInit instanceof MemoryEntry ? entryOrInit : new MemoryEntry(entryOrInit);

    // بررسی سقف مجاز خاطرات هر شب
    const nightList = this.nightCache.get(entry.night);
    if (nightList && nightList.length >= NIGHT_CONFIG.MEMORY.MAX_ENTRIES_PER_NIGHT) {
      const lowestInNight = this.findLowestImportance(nightList);
      if (lowestInNight && lowestInNight.importance < entry.importance) {
        this.removeEntry(lowestInNight.id);
      } else if (lowestInNight) {
        return lowestInNight;
      }
    }

    // بررسی سقف کل خاطرات شهر
    if (this.entries.length >= this.maxEntries) {
      const lowest = this.findLowestImportance(this.entries);
      if (lowest) this.removeEntry(lowest.id);
    }

    this.entries.push(entry);
    const catList = this.categories.get(entry.category) ?? [];
    catList.push(entry);
    this.categories.set(entry.category, catList);

    const cachedNight = this.nightCache.get(entry.night) ?? [];
    cachedNight.push(entry);
    this.nightCache.set(entry.night, cachedNight);

    this.graph.addNode(entry);
    this.onMemoryAdded?.(entry);
    return entry;
  }

  /** به‌روزرسانی شماره شب فعلی و ذخیره خودکار ۶۰ ثانیه‌ای */
  public tick(currentNight: number): void {
    if (currentNight !== this.currentNight) {
      this.currentNight = currentNight;
      this.decay.evaluate(this.entries, currentNight);
    }
    this.persistence.autoSave(this.entries);
  }

  /** دریافت خاطرات (همه یا بر اساس دسته) */
  public getMemories(category?: string): MemoryEntry[] {
    if (!category || category === 'ALL' || category === 'all') {
      return [...this.entries];
    }
    const key: MemoryCategoryId = MemoryCategory.normalize(category);
    return [...(this.categories.get(key) ?? [])];
  }

  /** دریافت خاطرات یک شب خاص از کش با پیچیدگی O(1) */
  public getMemoriesByNight(night: number): MemoryEntry[] {
    return [...(this.nightCache.get(night) ?? [])];
  }

  public getMemoriesByImportance(minImportance: number): MemoryEntry[] {
    return this.entries.filter((e) => e.importance >= minImportance);
  }

  public getMemoriesByLocation(position: Vec3, radius: number): MemoryEntry[] {
    const rSq = radius * radius;
    return this.entries.filter((e) => {
      if (!e.location) return false;
      const dx = e.location.x - position.x;
      const dz = e.location.z - position.z;
      return dx * dx + dz * dz <= rSq;
    });
  }

  public getMemoriesByCharacter(characterId: string): MemoryEntry[] {
    const needle = characterId.toLowerCase();
    return this.entries.filter((e) => e.characters.some((c) => c.toLowerCase().includes(needle)));
  }

  public searchMemories(query: string): MemoryEntry[] {
    const q = query.trim().toLowerCase();
    if (!q) return [...this.entries];
    return this.entries.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        e.tags.some((t) => t.toLowerCase().includes(q)) ||
        e.characters.some((c) => c.toLowerCase().includes(q))
    );
  }

  public getTotalMemories(): number {
    return this.entries.length;
  }

  public getMemoryCount(category: string): number {
    const key = MemoryCategory.normalize(category);
    return this.categories.get(key)?.length ?? 0;
  }

  public getInfluenceReport(): MemoryInfluenceReport {
    return this.influence.analyze(this.entries, this.currentNight);
  }

  public save(): void {
    this.persistence.save(this.entries);
  }

  public load(): void {
    const loaded = this.persistence.load();
    this.clearIndexes();
    for (const item of loaded) {
      this.entries.push(item);
      const catList = this.categories.get(item.category) ?? [];
      catList.push(item);
      this.categories.set(item.category, catList);

      const nList = this.nightCache.get(item.night) ?? [];
      nList.push(item);
      this.nightCache.set(item.night, nList);

      this.graph.addNode(item);
    }
  }

  public dispose(): void {
    this.save();
    this.clearIndexes();
    this.graph.dispose();
    this.persistence.dispose();
    this.initialized = false;
  }

  private findLowestImportance(list: readonly MemoryEntry[]): MemoryEntry | null {
    if (list.length === 0) return null;
    let lowest = list[0];
    for (let i = 1; i < list.length; i++) {
      const candidate = list[i];
      if (candidate.importance < lowest.importance) {
        lowest = candidate;
      }
    }
    return lowest;
  }

  private removeEntry(id: string): void {
    const idx = this.entries.findIndex((e) => e.id === id);
    if (idx === -1) return;
    const [removed] = this.entries.splice(idx, 1);

    const catList = this.categories.get(removed.category);
    if (catList) {
      const cIdx = catList.findIndex((e) => e.id === id);
      if (cIdx !== -1) catList.splice(cIdx, 1);
    }

    const nList = this.nightCache.get(removed.night);
    if (nList) {
      const nIdx = nList.findIndex((e) => e.id === id);
      if (nIdx !== -1) nList.splice(nIdx, 1);
    }

    this.graph.removeNode(id);
  }

  private clearIndexes(): void {
    this.entries.length = 0;
    this.nightCache.clear();
    for (const cat of MemoryCategory.ALL_IDS) {
      this.categories.set(cat, []);
    }
  }
}
