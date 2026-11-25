import {
  FLAG_HEIGHT,
  FLAG_IMAGE_URL,
  FLAG_SEGMENTS_X,
  FLAG_SEGMENTS_Y,
  FLAG_WIDTH,
  POLE_HEIGHT,
  POLE_RADIUS,
} from '@/config/constants';
import { Mat4 } from '@/math/Mat4';
import { Vec3 } from '@/math/Vec3';
import { ClothSimulation } from '@/physics/ClothSimulation';
import type { Renderer } from '@/renderer/Renderer';
import { TextureManager } from '@/renderer/TextureManager';
import { Entity } from './Entity';
import { FlagPole } from './FlagPole';

/**
 * موجودیت پرچم ایران متصل به میله با شبیه‌سازی واقعی آیرودینامیک پارچه، بافت اصلی و قابلیت حمل توسط کاراکتر
 */
export class Flag extends Entity {
  public readonly cloth: ClothSimulation;
  public readonly pole: FlagPole;
  public readonly flagWidth: number = FLAG_WIDTH;
  public readonly flagHeight: number = FLAG_HEIGHT;
  public readonly segmentsX: number = FLAG_SEGMENTS_X;
  public readonly segmentsY: number = FLAG_SEGMENTS_Y;
  public readonly poleHeight: number = POLE_HEIGHT;
  public readonly textureCanvas: HTMLCanvasElement;

  private readonly basePosition: Vec3 = new Vec3(0, 0, 0);
  private readonly poleWorldMatrix: Mat4 = Mat4.identity();
  public wetness = 0;
  private carried = false;
  private carriedDuration = 0;
  private onPickupCallback: ((pos: Vec3) => void) | null = null;
  private onDropCallback: ((pos: Vec3) => void) | null = null;

  public constructor(pole?: FlagPole) {
    super('IranFlag');
    this.pole = pole ?? new FlagPole(this.poleHeight, POLE_RADIUS);

    // نقطه اتصال لبه بالایی پرچم دقیقاً به حلقه‌های میله ۵ متری
    const attachOrigin = new Vec3(POLE_RADIUS + 0.012, this.poleHeight - 0.06, 0);
    this.cloth = new ClothSimulation(
      this.flagWidth,
      this.flagHeight,
      this.segmentsX,
      this.segmentsY,
      attachOrigin
    );

    this.textureCanvas = this.generateFlagTexture();
  }

  /**
   * تولید تکسچر پروسیجرال پایه (به عنوان پشتیبان فوری پیش از بارگذاری تصویر اصلی)
   */
  public generateFlagTexture(): HTMLCanvasElement {
    return TextureManager.createProceduralFlagCanvas(1400, 800);
  }

  /**
   * بارگذاری تصویر اصلی پرچم ایران و افزودن ریزبافت طبیعی پارچه و دوخت لبه میله روی بوم تکسچر
   */
  public async loadFlagImageTexture(url: string = FLAG_IMAGE_URL): Promise<void> {
    try {
      const image = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.decoding = 'sync';
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(`بارگذاری تصویر پرچم ناموفق بود: ${url}`));
        img.src = url;
      });
      if (typeof image.decode === 'function') {
        await image.decode().catch(() => undefined);
      }

      const ctx = this.textureCanvas.getContext('2d');
      if (!ctx) {
        return;
      }

      const w = this.textureCanvas.width;
      const h = this.textureCanvas.height;

      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(image, 0, 0, w, h);

      // نوار تقویت و دوخت پارچه در لبه چپ (محل اتصال به میله پرچم)
      const hoistGrad = ctx.createLinearGradient(0, 0, 26, 0);
      hoistGrad.addColorStop(0, 'rgba(10, 12, 18, 0.34)');
      hoistGrad.addColorStop(0.55, 'rgba(10, 12, 18, 0.1)');
      hoistGrad.addColorStop(1, 'rgba(10, 12, 18, 0)');
      ctx.fillStyle = hoistGrad;
      ctx.fillRect(0, 0, 26, h);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(20, 6);
      ctx.lineTo(20, h - 6);
      ctx.stroke();
      ctx.setLineDash([]);

      // دوخت بسیار ظریف در حاشیه بالا، پایین و لبه آزاد پرچم
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, w - 4, h - 4);

      // ریزبافت تار و پود پارچه برای شکست نور طبیعی روی سطح پرچم
      ctx.fillStyle = 'rgba(0, 0, 0, 0.032)';
      for (let y = 0; y < h; y += 3) {
        ctx.fillRect(0, y, w, 1);
      }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.022)';
      for (let x = 0; x < w; x += 3) {
        ctx.fillRect(x, 0, 1, h);
      }
    } catch {
      // در صورت عدم دسترسی به فایل، تکسچر پروسیجرال آماده باقی می‌ماند
    }
  }

  /** تنظیم وضعیت حمل پرچم و ارسال سیگنال به CrowdManager هنگام برداشته شدن یا کاشتن */
  public setCarried(carried: boolean): void {
    const prev = this.carried;
    this.carried = carried;
    if (carried && !prev && this.onPickupCallback) {
      this.onPickupCallback(this.basePosition.clone());
    } else if (!carried && prev && this.onDropCallback) {
      this.onDropCallback(this.basePosition.clone());
    }
  }

  public isBeingCarried(): boolean {
    return this.carried;
  }

  /** مجموع زمان حمل پرچم (ثانیه) برای مأموریت‌های پرچمی */
  public getCarriedDuration(): number {
    return this.carriedDuration;
  }

  public resetCarriedDuration(): void {
    this.carriedDuration = 0;
  }

  /** شدت تأثیر پرچم ایران روی روحیه و تجمع جمعیت (هنگام حمل و اهتزاز در باد شدیدتر می‌شود) */
  public getCrowdInfluence(): number {
    const windBoost = Math.min(0.4, this.cloth.windStrength * 0.05);
    return (this.carried ? 1.55 : 0.75) + windBoost;
  }

  public setOnPickupCallback(cb: (pos: Vec3) => void): void {
    this.onPickupCallback = cb;
  }

  public setOnDropCallback(cb: (pos: Vec3) => void): void {
    this.onDropCallback = cb;
  }

  /** موقعیت پایه میله پرچم روی زمین یا در دست کاراکتر */
  public getBasePosition(): Vec3 {
    return this.basePosition;
  }

  /** کاشتن میله پرچم به صورت عمودی در یک نقطه دلخواه روی زمین */
  public setPlantedPosition(pos: Vec3): void {
    this.basePosition.set(pos.x, 0, pos.z);
    this.poleWorldMatrix.setIdentity();
    this.poleWorldMatrix.data[12] = pos.x;
    this.poleWorldMatrix.data[13] = 0;
    this.poleWorldMatrix.data[14] = pos.z;

    const topOrigin = new Vec3(pos.x + POLE_RADIUS + 0.012, this.poleHeight - 0.06, pos.z);
    this.cloth.setAnchor(topOrigin, Vec3.up(), pos.x, pos.z);
  }

  /** به‌روزرسانی موقعیت و شیب میله پرچم هنگام حمل توسط دست راست کاراکتر */
  public setCarriedTransform(basePos: Vec3, yaw: number, tiltX: number, tiltZ: number): void {
    this.basePosition.copy(basePos);
    const tMat = Mat4.translation(basePos.x, basePos.y, basePos.z);
    const rY = Mat4.rotation(Vec3.up(), yaw);
    const rX = Mat4.rotation(Vec3.right(), tiltX);
    const rZ = Mat4.rotation(new Vec3(0, 0, 1), tiltZ);
    const sMat = Mat4.scale(0.85, 0.72, 0.85); // طول میله دستی متناسب با حمل کاراکتر (۳.۶ متر)

    this.poleWorldMatrix.setIdentity().multiply(tMat).multiply(rY).multiply(rX).multiply(rZ).multiply(sMat);

    // محاسبه بردار محور بالا و نقطه اتصال بالای پرچم در فضای جهانی
    const poleUp = this.poleWorldMatrix.transformDirection(Vec3.up()).normalize();
    const topAttachLocal = new Vec3(POLE_RADIUS + 0.014, this.poleHeight - 0.06, 0);
    const topWorld = this.poleWorldMatrix.transformPoint(topAttachLocal);
    this.cloth.setAnchor(topWorld, poleUp, basePos.x, basePos.z);
  }

  /** دریافت ماتریس مدل لحظه‌ای میله پرچم برای ارسال به GPU */
  public getPoleModelMatrix(): Float32Array {
    return this.poleWorldMatrix.toArray();
  }

  /** تنظیم شدت باد روی فیزیک پارچه */
  public setWindStrength(strength: number): void {
    this.cloth.setWindStrength(strength);
  }

  /** تغییر تصادفی جهت باد روی فیزیک پارچه */
  public randomizeWindDirection(): Vec3 {
    return this.cloth.randomizeWindDirection();
  }

  /** به‌روزرسانی میزان خیسی پرچم در باران/برف و خشک شدن تدریجی در هوای صاف */
  public updateWetness(dt: number, rainIntensity: number, snowIntensity: number, temperature = 10): void {
    const soakRate = rainIntensity * 0.14 + snowIntensity * 0.05;
    if (soakRate > 0.005) {
      this.wetness = Math.min(1, this.wetness + soakRate * dt);
    } else {
      const dryRate = 0.025 * Math.max(0.3, 0.5 + temperature * 0.05);
      this.wetness = Math.max(0, this.wetness - dryRate * dt);
    }
    this.cloth.setWetness(this.wetness);
  }

  /** ضریب تیرگی رنگ پارچه خیس برای شیدر پرچم (۰.۶۲ در حالت کاملاً خیس تا ۱ در حالت خشک) */
  public getWetColorMultiplier(): number {
    return 1.0 - this.wetness * 0.36;
  }

  /** به‌روزرسانی یک گام از فیزیک پارچه و ثبت زمان حمل پرچم */
  public update(dt: number): void {
    if (this.carried) {
      this.carriedDuration += dt;
    }
    this.cloth.update(dt);
  }

  /** آماده‌سازی میله و پارچه برای رندر در فریم جاری */
  public render(renderer: Renderer): void {
    this.pole.render(renderer);
  }

  public destroy(): void {
    this.visible = false;
  }
}
