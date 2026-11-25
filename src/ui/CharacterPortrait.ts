import DIALOGUE_CONFIG from '@/config/dialogueConfig';
import type { Emotion } from '@/dialogue/types';
import type { CharacterId } from '@/narrative/types';

interface PortraitPalette {
  readonly bgTop: string;
  readonly bgBot: string;
  readonly skin: string;
  readonly hair: string;
  readonly cloth: string;
  readonly scarf?: string;
  readonly hasBeard?: boolean;
  readonly hasGlasses?: boolean;
  readonly hasHelmet?: boolean;
  readonly isHoodie?: boolean;
}

const PORTRAIT_PALETTES: Readonly<Record<CharacterId, PortraitPalette>> = {
  SARA: { bgTop: '#4a1936', bgBot: '#160d1f', skin: '#f0c8a8', hair: '#231715', cloth: '#c2185b', scarf: '#f48fb1' },
  HAJREZA: { bgTop: '#3e2723', bgBot: '#140f0d', skin: '#deb08e', hair: '#cfd8dc', cloth: '#5d4037', hasBeard: true },
  MEHDI: { bgTop: '#4a1f10', bgBot: '#160d0b', skin: '#dca782', hair: '#1d1918', cloth: '#e65100', hasHelmet: true, hasBeard: true },
  FATEMEH: { bgTop: '#311b4e', bgBot: '#110b1c', skin: '#ecc2a2', hair: '#1c1518', cloth: '#4a148c', scarf: '#1e1b2e' },
  YOUSEF: { bgTop: '#0f3c4a', bgBot: '#09161e', skin: '#e6b894', hair: '#241b16', cloth: '#00838f', isHoodie: true },
  DRNOURI: { bgTop: '#263238', bgBot: '#0d1317', skin: '#e2b798', hair: '#90a4ae', cloth: '#455a64', hasGlasses: true, hasBeard: true },
  PLAYER: { bgTop: '#1e293b', bgBot: '#0f172a', skin: '#e5ba98', hair: '#1f1a18', cloth: '#334155' },
  NARRATOR: { bgTop: '#3b2c0a', bgBot: '#120e05', skin: '#e2c08d', hair: '#facc15', cloth: '#713f12' },
};

/**
 * نمایشگر پرتره پروسیجرال ۲۵۶×۲۵۶ شخصیت‌ها با ۶ حالت احساسی و انیمیشن حرکت دهان هنگام صحبت
 */
export class CharacterPortrait {
  private readonly frame: HTMLDivElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D | null;

  private currentCharacter: CharacterId = 'NARRATOR';
  private currentEmotion: Emotion = 'neutral';
  private talking = false;
  private animTime = 0;

  public constructor(parent: HTMLElement, size: number = DIALOGUE_CONFIG.DISPLAY.PORTRAIT_SIZE) {
    this.frame = document.createElement('div');
    this.frame.className = 'dlg-portrait-frame';

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'dlg-portrait-canvas';
    this.canvas.width = size;
    this.canvas.height = size;
    this.ctx = this.canvas.getContext('2d');

    this.frame.appendChild(this.canvas);
    parent.appendChild(this.frame);
  }

  public setCharacter(characterId: CharacterId, emotion: Emotion = 'neutral'): void {
    this.currentCharacter = characterId;
    this.currentEmotion = emotion;
    const cfg = DIALOGUE_CONFIG.CHARACTERS[characterId];
    this.frame.style.borderColor = cfg.color;
    this.frame.classList.toggle('hidden', cfg.portrait === 'none');
    this.draw();
  }

  public setTalking(talking: boolean): void {
    this.talking = talking;
  }

  public update(dt: number): void {
    this.animTime += dt;
    if (this.talking || Math.floor(this.animTime * 4) !== Math.floor((this.animTime - dt) * 4)) {
      this.draw();
    }
  }

  /** متد کمکی استاتیک برای ترسیم پرتره کوچک در ردیاب روابط */
  public static renderMiniPortrait(
    canvas: HTMLCanvasElement,
    characterId: CharacterId,
    emotion: Emotion = 'happy'
  ): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    CharacterPortrait.paintPortrait(ctx, canvas.width, canvas.height, characterId, emotion, 0, false);
  }

  private draw(): void {
    if (!this.ctx) return;
    CharacterPortrait.paintPortrait(
      this.ctx,
      this.canvas.width,
      this.canvas.height,
      this.currentCharacter,
      this.currentEmotion,
      this.animTime,
      this.talking
    );
  }

  private static paintPortrait(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    characterId: CharacterId,
    emotion: Emotion,
    time: number,
    talking: boolean
  ): void {
    const p = PORTRAIT_PALETTES[characterId];
    const cx = w * 0.5;
    const bob = Math.sin(time * 2.2) * (h * 0.008);

    // پس‌زمینه گرادیانت شبانه با هاله نور ملایم
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, p.bgTop);
    bg.addColorStop(1, p.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // شانه‌ها و لباس شخصیت
    ctx.fillStyle = p.cloth;
    ctx.beginPath();
    ctx.ellipse(cx, h * 0.96 + bob, w * 0.36, h * 0.25, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    // هودی یوسف یا چادر/روسری فاطمه و سارا
    if (p.scarf) {
      ctx.fillStyle = p.scarf;
      ctx.beginPath();
      ctx.ellipse(cx, h * 0.52 + bob, w * 0.27, h * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // گردن
    ctx.fillStyle = p.skin;
    ctx.fillRect(cx - w * 0.06, h * 0.62 + bob, w * 0.12, h * 0.14);

    // سر و صورت
    ctx.fillStyle = p.skin;
    ctx.beginPath();
    ctx.ellipse(cx, h * 0.46 + bob, w * 0.18, h * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    // مو یا کلاه ایمنی آتش‌نشانی مهدی
    if (p.hasHelmet) {
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(cx, h * 0.36 + bob, w * 0.21, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(cx - w * 0.05, h * 0.23 + bob, w * 0.1, h * 0.06);
    } else if (!p.scarf) {
      ctx.fillStyle = p.hair;
      ctx.beginPath();
      ctx.arc(cx, h * 0.38 + bob, w * 0.19, Math.PI * 0.95, Math.PI * 2.05);
      ctx.fill();
    } else {
      // تارهای جلوی مو زیر شال
      ctx.fillStyle = p.hair;
      ctx.beginPath();
      ctx.arc(cx, h * 0.37 + bob, w * 0.15, Math.PI * 1.1, Math.PI * 1.9);
      ctx.fill();
    }

    // ریش برای حاج‌رضا، مهدی و دکتر نوری
    if (p.hasBeard) {
      ctx.fillStyle = characterId === 'HAJREZA' ? '#cfd8dc' : characterId === 'DRNOURI' ? '#78909c' : '#261e1b';
      ctx.beginPath();
      ctx.ellipse(cx, h * 0.6 + bob, w * 0.14, h * 0.09, 0, 0, Math.PI);
      ctx.fill();
    }

    // چشم‌ها و پلک زدن طبیعی
    const blink = Math.sin(time * 0.9) > 0.96;
    const eyeY = h * 0.44 + bob;
    const eyeOff = w * 0.072;
    ctx.fillStyle = '#18181b';
    if (blink) {
      ctx.fillRect(cx - eyeOff - 7, eyeY, 14, 2);
      ctx.fillRect(cx + eyeOff - 7, eyeY, 14, 2);
    } else {
      const eyeR = emotion === 'surprised' || emotion === 'fearful' ? w * 0.028 : w * 0.022;
      ctx.beginPath();
      ctx.arc(cx - eyeOff, eyeY, eyeR, 0, Math.PI * 2);
      ctx.arc(cx + eyeOff, eyeY, eyeR, 0, Math.PI * 2);
      ctx.fill();
    }

    // عینک دکتر نوری
    if (p.hasGlasses) {
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = Math.max(1.5, w * 0.012);
      ctx.strokeRect(cx - eyeOff - w * 0.05, eyeY - h * 0.035, w * 0.1, h * 0.07);
      ctx.strokeRect(cx + eyeOff - w * 0.05, eyeY - h * 0.035, w * 0.1, h * 0.07);
      ctx.beginPath();
      ctx.moveTo(cx - eyeOff + w * 0.05, eyeY);
      ctx.lineTo(cx + eyeOff - w * 0.05, eyeY);
      ctx.stroke();
    }

    // ابروها بر اساس ۶ حالت احساسی
    ctx.strokeStyle = p.hair;
    ctx.lineWidth = Math.max(2, w * 0.018);
    ctx.lineCap = 'round';
    const browY = eyeY - h * 0.055;
    const tilt =
      emotion === 'angry' ? 5 : emotion === 'sad' || emotion === 'fearful' ? -4 : emotion === 'surprised' ? -2 : 0;
    ctx.beginPath();
    ctx.moveTo(cx - eyeOff - w * 0.045, browY - tilt);
    ctx.lineTo(cx - eyeOff + w * 0.04, browY + tilt);
    ctx.moveTo(cx + eyeOff - w * 0.04, browY + tilt);
    ctx.lineTo(cx + eyeOff + w * 0.045, browY - tilt);
    ctx.stroke();

    // دهان با انیمیشن باز و بسته شدن هنگام صحبت
    const mouthY = h * 0.565 + bob;
    const talkOpen = talking ? Math.abs(Math.sin(time * 16)) * (h * 0.034) : 0;
    ctx.strokeStyle = '#6b2c2c';
    ctx.fillStyle = '#4c1d1d';
    ctx.lineWidth = Math.max(2, w * 0.014);

    if (talkOpen > 2.5) {
      ctx.beginPath();
      ctx.ellipse(cx, mouthY, w * 0.042, talkOpen, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      const curve = emotion === 'happy' ? 6 : emotion === 'sad' || emotion === 'fearful' ? -5 : 0;
      ctx.moveTo(cx - w * 0.045, mouthY);
      ctx.quadraticCurveTo(cx, mouthY + curve, cx + w * 0.045, mouthY);
      ctx.stroke();
    }
  }

  public dispose(): void {
    this.frame.remove();
  }
}
