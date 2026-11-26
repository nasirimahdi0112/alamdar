import { Vec3 } from '@/math/Vec3';
import type { JournalCategory, JournalEntryInit, SerializedJournalEntry } from './types';

let journalSeq = 1;

/**
 * یک ورودی نوشته‌شده در ژورنال شخصی علم‌دار
 */
export class JournalEntry {
  public readonly id: string;
  public readonly night: number;
  public readonly timestamp: number;
  public readonly category: Exclude<JournalCategory, 'all'>;
  public readonly title: string;
  public readonly content: string;
  public readonly location: Vec3 | null;
  public readonly characters: string[];
  public readonly mood: string;
  public isRead: boolean;

  public constructor(init: JournalEntryInit) {
    this.id = init.id ?? `jrn_${String(init.night).padStart(3, '0')}_${String(journalSeq++).padStart(4, '0')}`;
    this.night = Math.max(1, Math.round(init.night));
    this.timestamp = init.timestamp ?? Date.now();
    this.category = init.category;
    this.title = init.title;
    this.content = init.content;
    this.location = init.location ? init.location.clone() : null;
    this.characters = init.characters ? [...init.characters] : [];
    this.mood = init.mood ?? 'امیدوار';
    this.isRead = init.isRead ?? false;
  }

  public markRead(): void {
    this.isRead = true;
  }

  public serialize(): SerializedJournalEntry {
    return {
      id: this.id,
      night: this.night,
      timestamp: this.timestamp,
      category: this.category,
      title: this.title,
      content: this.content,
      location: this.location ? [this.location.x, this.location.y, this.location.z] : null,
      characters: [...this.characters],
      mood: this.mood,
      isRead: this.isRead,
    };
  }

  public static deserialize(data: SerializedJournalEntry): JournalEntry {
    return new JournalEntry({
      id: data.id,
      night: data.night,
      timestamp: data.timestamp,
      category: data.category,
      title: data.title,
      content: data.content,
      location: data.location ? new Vec3(data.location[0], data.location[1], data.location[2]) : null,
      characters: data.characters,
      mood: data.mood,
      isRead: data.isRead,
    });
  }
}
