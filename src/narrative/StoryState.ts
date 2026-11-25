import type {
  CharacterId,
  EndingId,
  MemoryData,
  StoryItem,
  StoryQuest,
  StoryStateSnapshot,
} from './types';

interface SerializedStoryState {
  currentEpisode: number;
  currentAct: number;
  timeOfDay: number;
  crowdSize: number;
  morale: number;
  flags: [string, boolean][];
  variables: [string, number | string][];
  relationships: [CharacterId, number][];
  inventory: StoryItem[];
  quests: StoryQuest[];
  memories: MemoryData[];
  choicesMade: [string, string][];
  endingsProgress: [EndingId, number][];
  completedEpisodes: number[];
  unlockedDialogues: string[];
  playTime: number;
  lastSaveTime: number;
}

/**
 * نگهداری وضعیت کامل داستان، فلگ‌ها، متغیرها، روابط، موجودی، مأموریت‌ها، خاطرات و پیشرفت پایان‌بندی‌ها
 */
export class StoryState implements StoryStateSnapshot {
  public currentEpisode = 1;
  public currentAct = 1;
  public timeOfDay = 22.5; // شب اول (۱۰:۳۰ شب)
  public crowdSize = 50;
  public morale = 50;

  public readonly flags: Map<string, boolean> = new Map();
  public readonly variables: Map<string, number | string> = new Map();
  public readonly relationships: Map<CharacterId, number> = new Map();
  public readonly inventory: StoryItem[] = [];
  public readonly quests: StoryQuest[] = [];
  public readonly memories: MemoryData[] = [];
  public readonly choicesMade: Map<string, string> = new Map();
  public readonly endingsProgress: Map<EndingId, number> = new Map();
  public readonly completedEpisodes: Set<number> = new Set();
  public readonly unlockedDialogues: Set<string> = new Set();

  public playTime = 0;
  public lastSaveTime = 0;

  public constructor() {
    this.relationships.set('SARA', 35);
    this.relationships.set('HAJREZA', 25);
    this.relationships.set('MEHDI', 20);
    this.relationships.set('FATEMEH', 20);
    this.relationships.set('YOUSEF', 22);
    this.relationships.set('DRNOURI', 18);

    this.endingsProgress.set('ending_a', 20);
    this.endingsProgress.set('ending_b', 20);
    this.endingsProgress.set('ending_c', 10);
    this.endingsProgress.set('ending_secret', 0);

    // متغیرهای پایه اپیزود اول
    this.flags.set('سارا_بیرون_رفت', false);
    this.flags.set('سارا_پرچم_دید', false);
    this.flags.set('سارا_با_حاجرضا_ملاقات_کرد', false);
    this.flags.set('پرچم_حفظ_شده', true);
    this.variables.set('روحیه_سارا', 60);
  }

  public setFlag(name: string, value: boolean): void {
    this.flags.set(name, value);
  }

  public getFlag(name: string): boolean {
    return this.flags.get(name) ?? false;
  }

  public setVariable(name: string, value: number | string): void {
    this.variables.set(name, value);
  }

  public getVariable(name: string): number | string | undefined {
    return this.variables.get(name);
  }

  public setRelationship(characterId: CharacterId, value: number): void {
    const clamped = Math.max(0, Math.min(100, Math.round(value)));
    this.relationships.set(characterId, clamped);
  }

  public getRelationship(characterId: CharacterId): number {
    return this.relationships.get(characterId) ?? 0;
  }

  public addItem(item: StoryItem): void {
    if (!this.inventory.some((existing) => existing.id === item.id)) {
      this.inventory.push(item);
    }
  }

  public removeItem(item: StoryItem): void {
    const idx = this.inventory.findIndex((existing) => existing.id === item.id);
    if (idx >= 0) {
      this.inventory.splice(idx, 1);
    }
  }

  public hasItem(itemType: string): boolean {
    return this.inventory.some((item) => item.type === itemType || item.id === itemType);
  }

  public addQuest(quest: StoryQuest): void {
    if (!this.quests.some((q) => q.id === quest.id)) {
      this.quests.push({ ...quest });
    }
  }

  public completeQuest(questId: string): void {
    const quest = this.quests.find((q) => q.id === questId);
    if (quest) {
      quest.completed = true;
    }
  }

  public addMemory(memory: MemoryData): void {
    if (!this.memories.some((m) => m.id === memory.id)) {
      this.memories.push(memory);
    }
  }

  public getMemories(): MemoryData[] {
    return this.memories.filter((m) => !m.isForgotten);
  }

  public recordChoice(nodeId: string, choiceId: string): void {
    this.choicesMade.set(nodeId, choiceId);
  }

  public getChoice(nodeId: string): string | undefined {
    return this.choicesMade.get(nodeId);
  }

  public markEpisodeCompleted(episode: number): void {
    this.completedEpisodes.add(episode);
  }

  public isEpisodeCompleted(episode: number): boolean {
    return this.completedEpisodes.has(episode);
  }

  public unlockDialogue(dialogueId: string): void {
    this.unlockedDialogues.add(dialogueId);
  }

  public addEndingPoints(endingId: EndingId, delta: number): void {
    const prev = this.endingsProgress.get(endingId) ?? 0;
    this.endingsProgress.set(endingId, Math.max(0, Math.min(120, prev + delta)));
  }

  /** سریال‌سازی امن وضعیت داستان به رشته JSON برای ذخیره در localStorage */
  public save(): string {
    this.lastSaveTime = Date.now();
    const payload: SerializedStoryState = {
      currentEpisode: this.currentEpisode,
      currentAct: this.currentAct,
      timeOfDay: this.timeOfDay,
      crowdSize: this.crowdSize,
      morale: this.morale,
      flags: Array.from(this.flags.entries()),
      variables: Array.from(this.variables.entries()),
      relationships: Array.from(this.relationships.entries()),
      inventory: [...this.inventory],
      quests: this.quests.map((q) => ({ ...q })),
      memories: this.memories.map((m) => ({ ...m, characters: [...m.characters], tags: [...m.tags] })),
      choicesMade: Array.from(this.choicesMade.entries()),
      endingsProgress: Array.from(this.endingsProgress.entries()),
      completedEpisodes: Array.from(this.completedEpisodes.values()),
      unlockedDialogues: Array.from(this.unlockedDialogues.values()),
      playTime: this.playTime,
      lastSaveTime: this.lastSaveTime,
    };
    return JSON.stringify(payload);
  }

  /** بازیابی وضعیت داستان از رشته JSON ذخیره‌شده */
  public load(data: string): void {
    try {
      const parsed = JSON.parse(data) as Partial<SerializedStoryState>;
      if (typeof parsed.currentEpisode === 'number') this.currentEpisode = parsed.currentEpisode;
      if (typeof parsed.currentAct === 'number') this.currentAct = parsed.currentAct;
      if (typeof parsed.timeOfDay === 'number') this.timeOfDay = parsed.timeOfDay;
      if (typeof parsed.crowdSize === 'number') this.crowdSize = parsed.crowdSize;
      if (typeof parsed.morale === 'number') this.morale = parsed.morale;
      if (typeof parsed.playTime === 'number') this.playTime = parsed.playTime;
      if (typeof parsed.lastSaveTime === 'number') this.lastSaveTime = parsed.lastSaveTime;

      if (Array.isArray(parsed.flags)) {
        this.flags.clear();
        for (const [k, v] of parsed.flags) this.flags.set(k, Boolean(v));
      }
      if (Array.isArray(parsed.variables)) {
        this.variables.clear();
        for (const [k, v] of parsed.variables) this.variables.set(k, v);
      }
      if (Array.isArray(parsed.relationships)) {
        this.relationships.clear();
        for (const [k, v] of parsed.relationships) this.relationships.set(k, v);
      }
      if (Array.isArray(parsed.inventory)) {
        this.inventory.length = 0;
        this.inventory.push(...parsed.inventory);
      }
      if (Array.isArray(parsed.quests)) {
        this.quests.length = 0;
        this.quests.push(...parsed.quests);
      }
      if (Array.isArray(parsed.memories)) {
        this.memories.length = 0;
        this.memories.push(...parsed.memories);
      }
      if (Array.isArray(parsed.choicesMade)) {
        this.choicesMade.clear();
        for (const [k, v] of parsed.choicesMade) this.choicesMade.set(k, v);
      }
      if (Array.isArray(parsed.endingsProgress)) {
        this.endingsProgress.clear();
        for (const [k, v] of parsed.endingsProgress) this.endingsProgress.set(k, v);
      }
      if (Array.isArray(parsed.completedEpisodes)) {
        this.completedEpisodes.clear();
        for (const ep of parsed.completedEpisodes) this.completedEpisodes.add(ep);
      }
      if (Array.isArray(parsed.unlockedDialogues)) {
        this.unlockedDialogues.clear();
        for (const d of parsed.unlockedDialogues) this.unlockedDialogues.add(d);
      }
    } catch {
      // اگر داده ذخیره‌شده خراب باشد، وضعیت پیش‌فرض ایمن حفظ می‌شود
    }
  }

  /** ساخت کپی مستقل از وضعیت داستان */
  public clone(): StoryState {
    const copy = new StoryState();
    copy.load(this.save());
    return copy;
  }
}
