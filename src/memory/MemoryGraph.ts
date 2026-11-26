import { MemoryCategory } from './MemoryCategory';
import type { MemoryEntry } from './MemoryEntry';
import { MemoryNode } from './MemoryNode';
import type { MemoryGraphData, MemoryVisualEdge, MemoryVisualNode } from './types';

/**
 * گراف ارتباطی خاطرات شهر (MemoryGraph):
 * کشف پیوندها، استخراج زنجیره خاطرات مرتبط و تولید داده برای مصورسازی بصری
 */
export class MemoryGraph {
  public readonly nodes: Map<string, MemoryNode> = new Map();
  public readonly edges: Map<string, string[]> = new Map();

  /** افزودن گره جدید و ایجاد پیوند خودکار با خاطرات هم‌شب یا هم‌شخصیت */
  public addNode(entry: MemoryEntry): void {
    const node = new MemoryNode(entry);
    this.nodes.set(entry.id, node);
    if (!this.edges.has(entry.id)) {
      this.edges.set(entry.id, []);
    }

    // ثبت پیوندهای صریح موجود در خاطره
    for (const linkedId of entry.linkedMemories) {
      if (this.nodes.has(linkedId)) {
        this.addEdge(entry.id, linkedId);
      }
    }

    // پیوند خودکار هوشمند با حداکثر ۳ خاطره مرتبط (هم‌شب، هم‌شخصیت یا برچسب مشترک)
    let autoLinks = 0;
    for (const other of this.nodes.values()) {
      if (other.id === entry.id || autoLinks >= 3) continue;
      const sameNight = other.entry.night === entry.night;
      const sharedChar =
        entry.characters.length > 0 &&
        entry.characters.some((c) => other.entry.characters.includes(c));
      const sharedTag =
        entry.tags.length > 0 && entry.tags.some((t) => other.entry.tags.includes(t));

      if (sharedChar || (sameNight && sharedTag)) {
        this.addEdge(entry.id, other.id);
        autoLinks++;
      }
    }
  }

  /** ایجاد یال دوطرفه بین دو خاطره */
  public addEdge(fromId: string, toId: string): void {
    if (fromId === toId) return;
    const fromNode = this.nodes.get(fromId);
    const toNode = this.nodes.get(toId);
    if (!fromNode || !toNode) return;

    fromNode.addConnection(toId);
    toNode.addConnection(fromId);
    fromNode.entry.linkTo(toId);
    toNode.entry.linkTo(fromId);

    const fromEdges = this.edges.get(fromId) ?? [];
    if (!fromEdges.includes(toId)) fromEdges.push(toId);
    this.edges.set(fromId, fromEdges);

    const toEdges = this.edges.get(toId) ?? [];
    if (!toEdges.includes(fromId)) toEdges.push(fromId);
    this.edges.set(toId, toEdges);
  }

  /** حذف گره و پاک‌سازی تمام یال‌های متصل */
  public removeNode(memoryId: string): void {
    const neighbors = this.edges.get(memoryId) ?? [];
    for (const nid of neighbors) {
      this.nodes.get(nid)?.removeConnection(memoryId);
      const list = this.edges.get(nid);
      if (list) {
        const idx = list.indexOf(memoryId);
        if (idx !== -1) list.splice(idx, 1);
      }
    }
    this.edges.delete(memoryId);
    this.nodes.delete(memoryId);
  }

  /** دریافت خاطرات مستقیماً متصل به یک خاطره */
  public getConnectedMemories(memoryId: string): MemoryEntry[] {
    const ids = this.edges.get(memoryId) ?? [];
    const result: MemoryEntry[] = [];
    for (const id of ids) {
      const node = this.nodes.get(id);
      if (node) result.push(node.entry);
    }
    return result;
  }

  /** استخراج زنجیره کامل خاطرات مرتبط (پیمایش BFS) */
  public getMemoryChain(memoryId: string, maxDepth = 4): MemoryEntry[] {
    if (!this.nodes.has(memoryId)) return [];
    const visited = new Set<string>([memoryId]);
    const queue: Array<{ id: string; depth: number }> = [{ id: memoryId, depth: 0 }];
    const chain: MemoryEntry[] = [];

    while (queue.length > 0) {
      const current = queue.shift();
      if (!current) break;
      const node = this.nodes.get(current.id);
      if (node) chain.push(node.entry);
      if (current.depth >= maxDepth) continue;

      const neighbors = this.edges.get(current.id) ?? [];
      for (const nextId of neighbors) {
        if (!visited.has(nextId)) {
          visited.add(nextId);
          queue.push({ id: nextId, depth: current.depth + 1 });
        }
      }
    }
    return chain;
  }

  /** دریافت مهم‌ترین خاطرات با بیشترین تعداد ارتباط در گراف */
  public getMostConnected(limit = 8): MemoryEntry[] {
    return Array.from(this.nodes.values())
      .sort((a, b) => b.getDegree() - a.getDegree() || b.importance - a.importance)
      .slice(0, limit)
      .map((n) => n.entry);
  }

  /** تولید چیدمان دایره‌ای-مارپیچی گره‌ها و یال‌ها برای نمایش بصری گراف حافظه */
  public visualize(maxNodes = 48): MemoryGraphData {
    const selected = Array.from(this.nodes.values())
      .sort((a, b) => b.importance - a.importance || b.entry.night - a.entry.night)
      .slice(0, maxNodes);

    const idSet = new Set(selected.map((n) => n.id));
    const nodes: MemoryVisualNode[] = [];
    const count = Math.max(1, selected.length);

    for (let i = 0; i < selected.length; i++) {
      const node = selected[i];
      const angle = (i / count) * Math.PI * 2;
      const ring = 0.28 + (i % 3) * 0.24;
      const cat = MemoryCategory.getInfo(node.entry.category);
      nodes.push({
        id: node.id,
        label: node.entry.title,
        category: node.entry.category,
        color: cat.color,
        importance: node.importance,
        night: node.entry.night,
        x: 0.5 + Math.cos(angle) * ring * 0.82,
        y: 0.5 + Math.sin(angle) * ring * 0.78,
        radius: 5 + node.importance * 2.2,
      });
    }

    const edges: MemoryVisualEdge[] = [];
    const seen = new Set<string>();
    for (const node of selected) {
      const neighbors = this.edges.get(node.id) ?? [];
      for (const target of neighbors) {
        if (!idSet.has(target)) continue;
        const pairKey = node.id < target ? `${node.id}|${target}` : `${target}|${node.id}`;
        if (seen.has(pairKey)) continue;
        seen.add(pairKey);
        edges.push({ from: node.id, to: target, weight: 1 });
      }
    }

    return { nodes, edges };
  }

  public dispose(): void {
    this.nodes.clear();
    this.edges.clear();
  }
}
