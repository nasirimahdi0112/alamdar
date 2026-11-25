import type { CrowdEntity } from '@/crowd/CrowdEntity';
import type { CrowdAppearance, ImpostorData } from '@/crowd/types';

/**
 * سیستم تولید و مدیریت بیلبوردهای ۲ بعدی (Impostor Atlas) برای رندر افراد دورتر از ۱۵۰ متر:
 * ۸ زاویه دید (هر ۴۵ درجه) × ۴ حالت انیمیشن (idle، walk، chant، celebrate) = ۳۲ فریم آماده در اطلس
 */
export class CrowdImpostorSystem {
  public static readonly ANGLE_COUNT = 8;
  public static readonly ANIM_COUNT = 4;
  /** اندازه منطقی مرجع اطلس (۸۱۹۲) و اندازه فیزیکی بهینه GPU (۲۰۴۸×۱۰۲۴ برای سازگاری تمام کارت‌های گرافیک) */
  public readonly logicalAtlasSize = 8192;
  public readonly atlasCanvas: HTMLCanvasElement;

  private readonly cellWidth = 256;
  private readonly cellHeight = 256;
  private readonly textureCache: Map<string, HTMLCanvasElement> = new Map();
  private initialized = false;

  public constructor() {
    this.atlasCanvas = document.createElement('canvas');
    this.atlasCanvas.width = CrowdImpostorSystem.ANGLE_COUNT * this.cellWidth; // 2048
    this.atlasCanvas.height = CrowdImpostorSystem.ANIM_COUNT * this.cellHeight; // 1024
  }

  /** رندر پروسیجرال ۸ زاویه × ۴ انیمیشن درون تکسچر اطلس اصلی */
  public async init(): Promise<void> {
    if (this.initialized) return;
    const ctx = this.atlasCanvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, this.atlasCanvas.width, this.atlasCanvas.height);

    const anims: readonly ('idle' | 'walk' | 'chant' | 'celebrate')[] = ['idle', 'walk', 'chant', 'celebrate'];
    for (let animIdx = 0; animIdx < anims.length; animIdx++) {
      for (let angleIdx = 0; angleIdx < CrowdImpostorSystem.ANGLE_COUNT; angleIdx++) {
        const ox = angleIdx * this.cellWidth;
        const oy = animIdx * this.cellHeight;
        this.drawImpostorCell(ctx, ox, oy, this.cellWidth, this.cellHeight, angleIdx, anims[animIdx]);
      }
    }

    this.initialized = true;
  }

  /** تولید یا بازیابی تکسچر Impostor کش‌شده برای یک ظاهر و انیمیشن مشخص */
  public generateImpostorTexture(appearance: CrowdAppearance, animation: string): HTMLCanvasElement {
    const key = `${appearance.bodyType}_${appearance.clothingStyle}_${appearance.hasChador ? 'c' : 'n'}_${animation}`;
    const cached = this.textureCache.get(key);
    if (cached) return cached;

    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const animKind =
        animation.includes('chant')
          ? 'chant'
          : animation.includes('celebrate')
            ? 'celebrate'
            : animation.includes('walk') || animation.includes('march')
              ? 'walk'
              : 'idle';
      this.drawImpostorCell(ctx, 0, 0, 128, 128, 0, animKind);
    }
    this.textureCache.set(key, canvas);
    return canvas;
  }

  /** استخراج مستطیل UV متناظر با زاویه دید و حالت انیمیشن فرد برای شیدر بیلبورد */
  public getImpostorData(_appearance: CrowdAppearance, viewAngleRad: number, animIndex = 0): ImpostorData {
    const normAngle = ((viewAngleRad % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const angleIndex = Math.round((normAngle / (Math.PI * 2)) * CrowdImpostorSystem.ANGLE_COUNT) % CrowdImpostorSystem.ANGLE_COUNT;
    const clampedAnim = Math.max(0, Math.min(CrowdImpostorSystem.ANIM_COUNT - 1, animIndex));

    const uScale = 1 / CrowdImpostorSystem.ANGLE_COUNT;
    const vScale = 1 / CrowdImpostorSystem.ANIM_COUNT;
    return {
      angleIndex,
      animIndex: clampedAnim,
      uOffset: angleIndex * uScale,
      vOffset: clampedAnim * vScale,
      uScale,
      vScale,
    };
  }

  public update(): void {
    // اطلس پروسیجرال به‌صورت کامل تولید و کش شده است
  }

  /** پر کردن بافر Instance بیلبوردها (۱۲ float به ازای هر فرد دور) بدون تخصیص حافظه */
  public packImpostorInstances(
    entities: readonly CrowdEntity[],
    cameraX: number,
    cameraZ: number,
    outBuffer: Float32Array,
    maxCount: number
  ): number {
    let written = 0;
    for (let i = 0; i < entities.length && written < maxCount; i++) {
      const e = entities[i];
      const dx = cameraX - e.position.x;
      const dz = cameraZ - e.position.z;
      const toCamYaw = Math.atan2(dx, dz);
      const relAngle = toCamYaw - e.rotation;

      const animIdx =
        e.state === 'CHANTING'
          ? 2
          : e.state === 'CELEBRATING'
            ? 3
            : e.state === 'WANDERING' || e.state === 'FOLLOWING' || e.state === 'MARCHING' || e.state === 'DISPERSING'
              ? 1
              : 0;

      const uv = this.getImpostorData(e.appearance, relAngle, animIdx);
      const o = written * 12;
      const h = e.appearance.height;
      const w = h * (e.appearance.bodyType === 'heavy' ? 0.56 : e.appearance.bodyType === 'slim' ? 0.44 : 0.5);

      outBuffer[o] = e.position.x;
      outBuffer[o + 1] = e.position.y;
      outBuffer[o + 2] = e.position.z;
      outBuffer[o + 3] = w;
      outBuffer[o + 4] = h;
      outBuffer[o + 5] = uv.uOffset;
      outBuffer[o + 6] = uv.vOffset;
      outBuffer[o + 7] = uv.uScale;
      outBuffer[o + 8] = uv.vScale;
      outBuffer[o + 9] = e.appearance.clothingColor.x;
      outBuffer[o + 10] = e.appearance.clothingColor.y;
      outBuffer[o + 11] = e.appearance.clothingColor.z;
      written++;
    }
    return written;
  }

  public render(_renderPass?: GPURenderPassEncoder, _entities?: readonly CrowdEntity[]): void {
    // رسم واقعی بیلبوردها در پایپ‌لاین Impostor داخل InstancedRenderer و WebGL2CrowdPass انجام می‌شود
  }

  /** ترسیم یک فریم نیمرخ/تمام‌رخ انسان شبانه برای هر سلول از اطلس ۸×۴ */
  private drawImpostorCell(
    ctx: CanvasRenderingContext2D,
    ox: number,
    oy: number,
    w: number,
    h: number,
    angleIdx: number,
    anim: 'idle' | 'walk' | 'chant' | 'celebrate'
  ): void {
    ctx.save();
    ctx.translate(ox, oy);

    const cx = w * 0.5;
    const angle = (angleIdx / CrowdImpostorSystem.ANGLE_COUNT) * Math.PI * 2;
    const sideFactor = Math.abs(Math.sin(angle)); // ۰=رو/پشت، ۱=نیم‌رخ
    const bodyWidth = w * (0.28 - sideFactor * 0.08);
    const legSpread = anim === 'walk' ? w * (0.05 + sideFactor * 0.08) : w * 0.04;
    const jumpOff = anim === 'celebrate' ? -h * 0.05 : 0;

    // سایه نرم زیر پا
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx, h * 0.96, bodyWidth * 0.72, h * 0.03, 0, 0, Math.PI * 2);
    ctx.fill();

    // پاها (شلوار تیره)
    ctx.fillStyle = '#3c4252';
    ctx.fillRect(cx - bodyWidth * 0.36 - legSpread * 0.5, h * 0.55 + jumpOff, bodyWidth * 0.32, h * 0.39);
    ctx.fillRect(cx + bodyWidth * 0.04 + legSpread * 0.5, h * 0.55 + jumpOff, bodyWidth * 0.32, h * 0.39);

    // تنه و کت/مانتو (سفید-خاکستری روشن برای رنگ‌آمیزی تمیز با Tint در شیدر)
    const torsoGrad = ctx.createLinearGradient(cx - bodyWidth * 0.5, h * 0.24, cx + bodyWidth * 0.5, h * 0.58);
    torsoGrad.addColorStop(0, '#cfd6e4');
    torsoGrad.addColorStop(0.5, '#eef2fa');
    torsoGrad.addColorStop(1, '#9ea7ba');
    ctx.fillStyle = torsoGrad;
    ctx.beginPath();
    ctx.roundRect(cx - bodyWidth * 0.5, h * 0.24 + jumpOff, bodyWidth, h * 0.34, w * 0.06);
    ctx.fill();

    // دست‌ها (پایین در idle/walk و بالا در chant/celebrate)
    ctx.fillStyle = '#bcc4d4';
    const armW = w * 0.07;
    const armH = h * 0.24;
    if (anim === 'chant' || anim === 'celebrate') {
      ctx.fillRect(cx - bodyWidth * 0.65, h * 0.05 + jumpOff, armW, armH);
      ctx.fillRect(cx + bodyWidth * 0.65 - armW, h * 0.04 + jumpOff, armW, armH);
    } else {
      const swing = anim === 'walk' ? h * 0.03 : 0;
      ctx.fillRect(cx - bodyWidth * 0.64, h * 0.26 - swing + jumpOff, armW, armH);
      ctx.fillRect(cx + bodyWidth * 0.64 - armW, h * 0.26 + swing + jumpOff, armW, armH);
    }

    // سر و مو
    const headR = w * 0.095;
    ctx.fillStyle = '#d9b59a';
    ctx.beginPath();
    ctx.arc(cx, h * 0.165 + jumpOff, headR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#242228';
    ctx.beginPath();
    ctx.arc(cx, h * 0.145 + jumpOff, headR * 1.03, Math.PI, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  public dispose(): void {
    this.textureCache.clear();
  }
}
