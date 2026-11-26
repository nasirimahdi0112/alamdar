import type { MemoryEntry } from './MemoryEntry';

/**
 * گره منفرد در گراف حافظه شهر که یک خاطره و اتصالات آن را نگهداری می‌کند
 */
export class MemoryNode {
  public readonly id: string;
  public readonly entry: MemoryEntry;
  public readonly connections: string[];
  public importance: number;

  public constructor(entry: MemoryEntry) {
    this.id = entry.id;
    this.entry = entry;
    this.connections = [...entry.linkedMemories];
    this.importance = entry.importance;
  }

  /** افزودن اتصال به گره همسایه در گراف حافظه */
  public addConnection(targetId: string): void {
    if (targetId !== this.id && !this.connections.includes(targetId)) {
      this.connections.push(targetId);
    }
  }

  /** حذف اتصال از گره همسایه */
  public removeConnection(targetId: string): void {
    const idx = this.connections.indexOf(targetId);
    if (idx !== -1) {
      this.connections.splice(idx, 1);
    }
  }

  /** درجه اتصال (تعداد پیوندهای این خاطره با سایر خاطرات) */
  public getDegree(): number {
    return this.connections.length;
  }
}
