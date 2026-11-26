import type { MemoryGraph } from './MemoryGraph';
import type { MemoryGraphData, MemoryVisualNode } from './types';

/**
 * رندر بصری گراف ارتباطی خاطرات روی بوم ۲بعدی داخل ژورنال حافظه
 */
export class MemoryVisualization {
  private cachedData: MemoryGraphData = { nodes: [], edges: [] };

  /** ترسیم گراف گره‌ها و یال‌های خاطرات روی Canvas 2D */
  public renderToCanvas(
    canvas: HTMLCanvasElement,
    graph: MemoryGraph,
    selectedId: string | null = null
  ): MemoryGraphData {
    const ctx = canvas.getContext('2d');
    const data = graph.visualize(48);
    this.cachedData = data;
    if (!ctx) return data;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // پس‌زمینه شبانه ظریف
    ctx.fillStyle = 'rgba(9, 14, 28, 0.92)';
    ctx.fillRect(0, 0, w, h);

    const nodeMap = new Map<string, MemoryVisualNode>();
    for (const n of data.nodes) {
      nodeMap.set(n.id, n);
    }

    // ترسیم یال‌های ارتباطی
    ctx.lineWidth = 1.2;
    for (const edge of data.edges) {
      const a = nodeMap.get(edge.from);
      const b = nodeMap.get(edge.to);
      if (!a || !b) continue;
      const highlighted = selectedId === a.id || selectedId === b.id;
      ctx.strokeStyle = highlighted ? 'rgba(243, 210, 122, 0.78)' : 'rgba(148, 163, 184, 0.26)';
      ctx.beginPath();
      ctx.moveTo(a.x * w, a.y * h);
      ctx.lineTo(b.x * w, b.y * h);
      ctx.stroke();
    }

    // ترسیم گره‌های خاطرات
    for (const n of data.nodes) {
      const px = n.x * w;
      const py = n.y * h;
      const isSelected = n.id === selectedId;

      ctx.beginPath();
      ctx.arc(px, py, isSelected ? n.radius + 3 : n.radius, 0, Math.PI * 2);
      ctx.fillStyle = n.color;
      ctx.fill();

      ctx.lineWidth = isSelected ? 2.4 : 1.2;
      ctx.strokeStyle = isSelected ? '#fef08a' : 'rgba(255, 255, 255, 0.45)';
      ctx.stroke();
    }

    return data;
  }

  /** یافتن گره نزدیک به نقطه کلیک کاربر روی بوم */
  public hitTest(canvas: HTMLCanvasElement, clientX: number, clientY: number): MemoryVisualNode | null {
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / Math.max(1, rect.width)) * canvas.width;
    const y = ((clientY - rect.top) / Math.max(1, rect.height)) * canvas.height;

    for (const n of this.cachedData.nodes) {
      const dx = n.x * canvas.width - x;
      const dy = n.y * canvas.height - y;
      if (dx * dx + dy * dy <= (n.radius + 6) * (n.radius + 6)) {
        return n;
      }
    }
    return null;
  }
}
