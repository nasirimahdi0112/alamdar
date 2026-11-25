import type { Emotion } from '@/dialogue/types';
import type { CharacterId } from '@/narrative/types';

interface CachedLinesEntry {
  readonly text: string;
  readonly maxWidth: number;
  readonly lines: readonly string[];
}

/**
 * رندرر متن فارسی با شکستن خط هوشمند، پشتیبانی کامل از یونیکد، راست‌به‌چپ و نیم‌فاصله (ZWNJ)
 * همراه با کش خطوط شکسته‌شده برای عملکرد زیر ۵ میلی‌ثانیه
 */
export class TextRenderer {
  private readonly wrapCache: Map<string, CachedLinesEntry> = new Map();
  private readonly maxCacheSize = 256;

  /** شکستن هوشمند متن فارسی به خطوط با حفظ نیم‌فاصله و علائم نگارشی */
  public wrapPersianText(
    ctx: CanvasRenderingContext2D,
    text: string,
    maxWidth: number
  ): readonly string[] {
    const key = `${Math.round(maxWidth)}|${text}`;
    const cached = this.wrapCache.get(key);
    if (cached) return cached.lines;

    const words = text.split(/\s+/);
    const lines: string[] = [];
    let currentLine = '';

    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      if (!word) continue;
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth || !currentLine) {
        currentLine = candidate;
      } else {
        lines.push(currentLine);
        currentLine = word;
      }
    }
    if (currentLine) {
      lines.push(currentLine);
    }

    if (this.wrapCache.size >= this.maxCacheSize) {
      const firstKey = this.wrapCache.keys().next().value;
      if (firstKey !== undefined) {
        this.wrapCache.delete(firstKey);
      }
    }
    this.wrapCache.set(key, { text, maxWidth, lines });
    return lines;
  }

  public clearCache(): void {
    this.wrapCache.clear();
  }
}

/**
 * رندرر پرتره و افکت‌های بصری دیالوگ روی Canvas 2D
 */
export class PortraitRenderer {
  public drawBadge(ctx: CanvasRenderingContext2D, color: string, size: number): void {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, size - 4, size - 4);
    ctx.restore();
  }
}

export class EffectsRenderer {
  public drawCursor(ctx: CanvasRenderingContext2D, x: number, y: number, elapsed: number): void {
    const bob = Math.sin(elapsed * 6.5) * 3;
    ctx.save();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 4 + bob);
    ctx.lineTo(x + 6, y - 4 + bob);
    ctx.lineTo(x, y + 5 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

/**
 * رندرر اصلی سیستم دیالوگ با Canvas 2D و کش داخلی برای رندر سریع (< ۵ms) متن فارسی
 */
export class DialogueRenderer {
  public readonly textRenderer: TextRenderer;
  public readonly portraitRenderer: PortraitRenderer;
  public readonly effectsRenderer: EffectsRenderer;

  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private lastCursorTime = 0;

  public constructor() {
    this.textRenderer = new TextRenderer();
    this.portraitRenderer = new PortraitRenderer();
    this.effectsRenderer = new EffectsRenderer();
  }

  public async init(targetCanvas?: HTMLCanvasElement): Promise<void> {
    if (targetCanvas) {
      this.attachCanvas(targetCanvas);
    }
  }

  public attachCanvas(canvas: HTMLCanvasElement): void {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  /** رندر متن فارسی راست‌به‌چپ با شکستن خط هوشمند روی Canvas 2D */
  public renderText(text: string, x: number, y: number, maxWidth: number): void {
    const ctx = this.ctx;
    const canvas = this.canvas;
    if (!ctx || !canvas) return;

    ctx.save();
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.font = '500 18px "Vazirmatn", "Tahoma", system-ui, sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
    ctx.shadowBlur = 4;

    const lines = this.textRenderer.wrapPersianText(ctx, text, Math.max(120, maxWidth));
    const lineHeight = 31;
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], x, y + i * lineHeight, maxWidth);
    }
    ctx.restore();
  }

  /** رندر کاراکتربه‌کاراکتر متن تایپ‌شونده همراه با پاک‌سازی سریع بافر */
  public renderTypingEffect(text: string, progress: number, elapsed = 0): void {
    const ctx = this.ctx;
    const canvas = this.canvas;
    if (!ctx || !canvas) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = Math.max(200, canvas.clientWidth || 720);
    const cssH = Math.max(80, canvas.clientHeight || 112);
    const targetW = Math.floor(cssW * dpr);
    const targetH = Math.floor(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    const clamped = Math.max(0, Math.min(1, progress));
    const charCount = Math.floor(text.length * clamped);
    const visibleText = text.slice(0, charCount);

    this.renderText(visibleText, cssW - 6, 6, cssW - 14);
    this.lastCursorTime = elapsed;

    if (clamped >= 1) {
      this.renderCursor();
    }
  }

  public renderPortrait(_characterId: CharacterId, _emotion: Emotion): void {
    // رندر کامل پرتره توسط CharacterPortrait روی بوم ۲۵۶×۲۵۶ انجام می‌شود
  }

  public renderCursor(): void {
    if (!this.ctx || !this.canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssH = this.canvas.height / dpr;
    this.effectsRenderer.drawCursor(this.ctx, 14, cssH - 14, this.lastCursorTime);
  }

  public dispose(): void {
    this.textRenderer.clearCache();
    this.canvas = null;
    this.ctx = null;
  }
}
