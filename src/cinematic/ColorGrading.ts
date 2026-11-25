import CINEMATIC_CONFIG from '@/config/cinematicConfig';
import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import type { ColorPreset } from './types';

interface ColorPresetValues {
  readonly contrast: number;
  readonly saturation: number;
  readonly temperature: number;
  readonly tint: number;
  readonly shadows: readonly [number, number, number];
  readonly highlights: readonly [number, number, number];
}

const COLOR_PRESETS: Record<ColorPreset, ColorPresetValues> = {
  neutral: {
    contrast: 1.0,
    saturation: 1.0,
    temperature: 0,
    tint: 0,
    shadows: [0.02, 0.02, 0.04],
    highlights: [1.0, 1.0, 1.0],
  },
  // ۱. شب سرد: کنتراست ۱.۲، اشباع ۰.۸، دما -۱۰ (آبی)، سایه‌ها آبی تیره
  cold_night: {
    contrast: 1.2,
    saturation: 0.8,
    temperature: -10,
    tint: -2,
    shadows: [0.03, 0.06, 0.16],
    highlights: [0.88, 0.94, 1.05],
  },
  // ۲. حماسی: کنتراست ۱.۱، اشباع ۱.۱، دما +۵ (گرم)، هایلایت‌ها طلایی
  epic: {
    contrast: 1.1,
    saturation: 1.1,
    temperature: 5,
    tint: 1,
    shadows: [0.06, 0.05, 0.08],
    highlights: [1.08, 0.96, 0.78],
  },
  // ۳. غم‌انگیز: کنتراست ۰.۹، اشباع ۰.۷، دما -۵، سایه‌ها خاکستری
  sad: {
    contrast: 0.9,
    saturation: 0.7,
    temperature: -5,
    tint: 0,
    shadows: [0.08, 0.09, 0.1],
    highlights: [0.9, 0.92, 0.95],
  },
  // ۴. خاطره: کنتراست ۰.۸، اشباع ۰.۶، دما +۱۰ (سپیا)
  memory: {
    contrast: 0.8,
    saturation: 0.6,
    temperature: 10,
    tint: 4,
    shadows: [0.12, 0.09, 0.05],
    highlights: [1.05, 0.92, 0.72],
  },
  // ۵. طوفان: کنتراست ۱.۳، اشباع ۰.۹، دما -۱۵، سایه‌ها سبز تیره
  storm: {
    contrast: 1.3,
    saturation: 0.9,
    temperature: -15,
    tint: -6,
    shadows: [0.03, 0.1, 0.08],
    highlights: [0.84, 0.95, 0.94],
  },
};

/**
 * سیستم رنگ‌بندی سینمایی (ColorGrading): مدیریت کنتراست، اشباع، دما، سایه، هایلایت و ۵ پیش‌تنظیم هنری
 */
export class ColorGrading {
  public contrast: number = CINEMATIC_CONFIG.EFFECTS.COLOR_GRADING.CONTRAST;
  public saturation: number = CINEMATIC_CONFIG.EFFECTS.COLOR_GRADING.SATURATION;
  public temperature: number = CINEMATIC_CONFIG.EFFECTS.COLOR_GRADING.TEMPERATURE;
  public tint: number = CINEMATIC_CONFIG.EFFECTS.COLOR_GRADING.TINT;
  public readonly shadows: Vec3 = new Vec3(
    CINEMATIC_CONFIG.EFFECTS.COLOR_GRADING.SHADOWS[0],
    CINEMATIC_CONFIG.EFFECTS.COLOR_GRADING.SHADOWS[1],
    CINEMATIC_CONFIG.EFFECTS.COLOR_GRADING.SHADOWS[2]
  );
  public readonly highlights: Vec3 = new Vec3(
    CINEMATIC_CONFIG.EFFECTS.COLOR_GRADING.HIGHLIGHTS[0],
    CINEMATIC_CONFIG.EFFECTS.COLOR_GRADING.HIGHLIGHTS[1],
    CINEMATIC_CONFIG.EFFECTS.COLOR_GRADING.HIGHLIGHTS[2]
  );
  public readonly lift: Vec3 = new Vec3(0, 0, 0);
  public readonly gamma: Vec3 = new Vec3(1, 1, 1);
  public readonly gain: Vec3 = new Vec3(1, 1, 1);
  public isActive = true;

  private targetPreset: ColorPresetValues = COLOR_PRESETS.cold_night;

  public async init(): Promise<void> {
    this.applyPreset('cold_night');
  }

  /** انتقال نرم پارامترهای رنگ‌بندی به مقادیر هدف */
  public update(dt: number): void {
    const rate = Math.min(1, dt * 3.5);
    this.contrast = MathUtils.lerp(this.contrast, this.targetPreset.contrast, rate);
    this.saturation = MathUtils.lerp(this.saturation, this.targetPreset.saturation, rate);
    this.temperature = MathUtils.lerp(this.temperature, this.targetPreset.temperature, rate);
    this.tint = MathUtils.lerp(this.tint, this.targetPreset.tint, rate);
    this.shadows.x = MathUtils.lerp(this.shadows.x, this.targetPreset.shadows[0], rate);
    this.shadows.y = MathUtils.lerp(this.shadows.y, this.targetPreset.shadows[1], rate);
    this.shadows.z = MathUtils.lerp(this.shadows.z, this.targetPreset.shadows[2], rate);
    this.highlights.x = MathUtils.lerp(this.highlights.x, this.targetPreset.highlights[0], rate);
    this.highlights.y = MathUtils.lerp(this.highlights.y, this.targetPreset.highlights[1], rate);
    this.highlights.z = MathUtils.lerp(this.highlights.z, this.targetPreset.highlights[2], rate);
  }

  public setContrast(contrast: number): void {
    this.contrast = MathUtils.clamp(contrast, 0.5, 2.0);
    this.targetPreset = { ...this.targetPreset, contrast: this.contrast };
  }

  public setSaturation(saturation: number): void {
    this.saturation = MathUtils.clamp(saturation, 0, 2.0);
    this.targetPreset = { ...this.targetPreset, saturation: this.saturation };
  }

  public setTemperature(temperature: number): void {
    this.temperature = MathUtils.clamp(temperature, -30, 30);
    this.targetPreset = { ...this.targetPreset, temperature: this.temperature };
  }

  public setTint(tint: number): void {
    this.tint = MathUtils.clamp(tint, -20, 20);
    this.targetPreset = { ...this.targetPreset, tint: this.tint };
  }

  public setShadows(color: Vec3): void {
    this.shadows.copy(color);
    this.targetPreset = { ...this.targetPreset, shadows: [color.x, color.y, color.z] };
  }

  public setHighlights(color: Vec3): void {
    this.highlights.copy(color);
    this.targetPreset = { ...this.targetPreset, highlights: [color.x, color.y, color.z] };
  }

  /** اعمال یکی از ۵ پیش‌تنظیم رنگی (شب سرد، حماسی، غم‌انگیز، خاطره، طوفان) */
  public applyPreset(preset: ColorPreset): void {
    this.targetPreset = COLOR_PRESETS[preset];
  }

  /** ساخت رشته فیلتر CSS بهینه برای همگام‌سازی بوم اصلی بازی با رنگ‌بندی سینمایی */
  public getCssFilterString(): string {
    if (!this.isActive) return 'none';
    const sepia = this.temperature > 6 ? MathUtils.clamp((this.temperature - 5) * 0.035, 0, 0.42) : 0;
    const hue = this.tint * 0.8;
    return `contrast(${this.contrast.toFixed(2)}) saturate(${this.saturation.toFixed(2)}) sepia(${sepia.toFixed(2)}) hue-rotate(${hue.toFixed(1)}deg)`;
  }

  public render(_renderPass?: GPURenderPassEncoder): void {
    // اعمال در لایه کامپوزیتور و شیدر Tonemap
  }

  /** اعمال لایه ته‌رنگ سایه و دمای رنگی روی بوم پس‌پردازش */
  public renderOverlay(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    if (!this.isActive) return;
    ctx.save();
    if (Math.abs(this.temperature) > 1) {
      const warm = this.temperature > 0;
      const alpha = MathUtils.clamp(Math.abs(this.temperature) / 85, 0, 0.22);
      ctx.globalCompositeOperation = warm ? 'soft-light' : 'multiply';
      ctx.fillStyle = warm
        ? `rgba(255, 196, 120, ${alpha.toFixed(3)})`
        : `rgba(70, 120, 210, ${alpha.toFixed(3)})`;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
  }

  public dispose(): void {
    this.isActive = false;
  }
}
