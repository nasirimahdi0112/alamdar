import type { DialogueEntry } from './types';

const STORAGE_KEY = 'alamdar_dialogue_history_v1';

/**
 * ثبت و بازیابی تاریخچه کامل دیالوگ‌های خوانده‌شده، انتخاب‌های انجام‌شده و درخت‌های تکمیل‌شده
 */
export class DialogueHistory {
  public readonly entries: DialogueEntry[] = [];
  public readonly choicesMade: Map<string, string> = new Map();
  public readonly treesCompleted: Set<string> = new Set();
  public totalLinesRead = 0;

  private readonly startTime = Date.now();
  private savedPlayTimeSec = 0;

  public addEntry(entry: DialogueEntry): void {
    this.entries.push(entry);
    this.totalLinesRead += 1;
    if (entry.choiceMade) {
      this.choicesMade.set(entry.nodeId, entry.choiceMade);
    }
    if (this.entries.length > 2500) {
      this.entries.shift();
    }
  }

  public markTreeCompleted(treeId: string): void {
    this.treesCompleted.add(treeId);
  }

  public getHistory(treeId?: string): DialogueEntry[] {
    if (!treeId) return [...this.entries];
    return this.entries.filter((e) => e.treeId === treeId);
  }

  public getChoicesMade(): Map<string, string> {
    return new Map(this.choicesMade);
  }

  public getTreesCompleted(): Set<string> {
    return new Set(this.treesCompleted);
  }

  public getTotalLinesRead(): number {
    return this.totalLinesRead;
  }

  public getPlayTime(): number {
    return this.savedPlayTimeSec + Math.floor((Date.now() - this.startTime) / 1000);
  }

  public save(): void {
    try {
      const payload = {
        entries: this.entries.slice(-400),
        choicesMade: Array.from(this.choicesMade.entries()),
        treesCompleted: Array.from(this.treesCompleted.values()),
        totalLinesRead: this.totalLinesRead,
        playTime: this.getPlayTime(),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // بدون خطا در صورت محدودیت حافظه مرورگر
    }
  }

  public load(): void {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        entries?: DialogueEntry[];
        choicesMade?: [string, string][];
        treesCompleted?: string[];
        totalLinesRead?: number;
        playTime?: number;
      };
      if (Array.isArray(parsed.entries)) {
        this.entries.length = 0;
        this.entries.push(...parsed.entries);
      }
      if (Array.isArray(parsed.choicesMade)) {
        this.choicesMade.clear();
        for (const [k, v] of parsed.choicesMade) this.choicesMade.set(k, v);
      }
      if (Array.isArray(parsed.treesCompleted)) {
        this.treesCompleted.clear();
        for (const id of parsed.treesCompleted) this.treesCompleted.add(id);
      }
      if (typeof parsed.totalLinesRead === 'number') this.totalLinesRead = parsed.totalLinesRead;
      if (typeof parsed.playTime === 'number') this.savedPlayTimeSec = parsed.playTime;
    } catch {
      // حفظ وضعیت پیش‌فرض
    }
  }
}
