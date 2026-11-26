import type { JournalEntry } from './JournalEntry';
import type { JournalMapPin } from './types';

/**
 * استخراج و ترسیم نقشه مکان‌های ثبت‌شده در ژورنال بازیکن (JournalMap)
 */
export class JournalMap {
  /** استخراج تمام نقاط جغرافیایی دارای خاطره از فهرست ورودی‌های ژورنال */
  public extractPins(entries: readonly JournalEntry[]): JournalMapPin[] {
    const pins: JournalMapPin[] = [];
    for (const entry of entries) {
      if (!entry.location) continue;
      pins.push({
        entryId: entry.id,
        night: entry.night,
        title: entry.title,
        category: entry.category,
        location: entry.location.clone(),
      });
    }
    return pins;
  }

  /** رندر مینی‌نقشه مکان‌های خاطره‌انگیز داخل صفحه ژورنال */
  public renderToCanvas(canvas: HTMLCanvasElement, entries: readonly JournalEntry[]): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(26, 20, 14, 0.9)';
    ctx.fillRect(0, 0, w, h);

    // شبکه مختصات کاغذی
    ctx.strokeStyle = 'rgba(214, 178, 114, 0.16)';
    ctx.lineWidth = 1;
    for (let x = 24; x < w; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 24; y < h; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // میدان مرکزی
    const cx = w * 0.5;
    const cy = h * 0.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(243, 210, 122, 0.5)';
    ctx.stroke();

    const pins = this.extractPins(entries);
    const scale = Math.min(w, h) / 240;
    for (const pin of pins) {
      const px = Math.max(8, Math.min(w - 8, cx + pin.location.x * scale));
      const py = Math.max(8, Math.min(h - 8, cy + pin.location.z * scale));
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fillStyle = pin.category === 'event' ? '#ef4444' : pin.category === 'dialogue' ? '#60a5fa' : '#f3d27a';
      ctx.fill();
    }
  }
}
