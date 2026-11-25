import { StoryNode } from './StoryNode';
import type { StoryStateSnapshot } from './types';

/**
 * گراف کلان داستان برای نمایش ساختار پرده‌ها، اپیزودها، شاخه‌های کلیدی و مسیرهای پایان‌بندی
 */
export class StoryGraph {
  public readonly nodes: Map<string, StoryNode> = new Map();
  public readonly edges: Map<string, string[]> = new Map();
  public rootNodeId = 'ep_01';

  public addNode(node: StoryNode): void {
    this.nodes.set(node.id, node);
    if (!this.edges.has(node.id)) {
      this.edges.set(node.id, []);
    }
  }

  public addEdge(fromId: string, toId: string): void {
    let list = this.edges.get(fromId);
    if (!list) {
      list = [];
      this.edges.set(fromId, list);
    }
    if (!list.includes(toId)) {
      list.push(toId);
    }
  }

  public getNode(id: string): StoryNode | null {
    return this.nodes.get(id) ?? null;
  }

  /** گره‌هایی که پیش‌نیازهایشان در وضعیت فعلی داستان برآورده شده است */
  public getAvailableNodes(state: StoryStateSnapshot): StoryNode[] {
    const result: StoryNode[] = [];
    for (const node of this.nodes.values()) {
      if (node.arePrerequisitesMet(state)) {
        result.push(node);
      }
    }
    return result;
  }

  /** گره‌های بعدی قابل دسترس از گره جاری */
  public getNextNodes(currentId: string, state: StoryStateSnapshot): StoryNode[] {
    const nextIds = this.edges.get(currentId) ?? [];
    const result: StoryNode[] = [];
    for (const nextId of nextIds) {
      const node = this.nodes.get(nextId);
      if (node && node.arePrerequisitesMet(state)) {
        result.push(node);
      }
    }
    return result;
  }

  /** یافتن کوتاه‌ترین مسیر بین دو گره داستان با الگوریتم BFS */
  public getPath(startId: string, endId: string): string[] | null {
    if (!this.nodes.has(startId) || !this.nodes.has(endId)) return null;
    const queue: string[][] = [[startId]];
    const visited = new Set<string>([startId]);

    while (queue.length > 0) {
      const path = queue.shift()!;
      const curr = path[path.length - 1];
      if (curr === endId) return path;

      const neighbors = this.edges.get(curr) ?? [];
      for (const next of neighbors) {
        if (!visited.has(next)) {
          visited.add(next);
          queue.push([...path, next]);
        }
      }
    }
    return null;
  }

  /** بررسی صحت ساختاری گراف داستان و دسترسی‌پذیری از ریشه */
  public validate(): boolean {
    if (!this.nodes.has(this.rootNodeId)) return false;
    for (const [from, targets] of this.edges.entries()) {
      if (!this.nodes.has(from)) return false;
      for (const t of targets) {
        if (!this.nodes.has(t)) return false;
      }
    }
    return true;
  }

  /** تخمین مجموع زمان بازی (دقیقه) بر اساس گره‌های داستانی */
  public getEstimatedPlaytime(): number {
    let minutes = 0;
    for (const node of this.nodes.values()) {
      if (node.type === 'episode') minutes += 45;
      else if (node.type === 'scene') minutes += 12;
      else if (node.type === 'ending') minutes += 15;
    }
    return minutes;
  }
}
