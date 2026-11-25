import { Noise } from '@/math/Noise';
import { SkinnedMeshBuilder } from '../CharacterMesh';
import { BONE_INDEX } from '../Skeleton';
import type { CharacterModel, CharacterType } from '../types';

export interface BaseAppearanceOptions {
  readonly type: CharacterType;
  readonly heightMeters: number;
  readonly shoulderScale: number;
  readonly torsoScale: number;
  readonly skinTone: 'young' | 'old' | 'male' | 'female';
  readonly shirtColor: string;
  readonly shirtPattern: 'solid' | 'striped' | 'collar' | 'firefighter' | 'coat' | 'graphic';
  readonly pantsColor: string;
  readonly hairColor: string;
  readonly eyeColor: string;
  readonly accentColor: string;
  readonly hasHairPhysics: boolean;
  readonly hasClothPhysics: boolean;
  readonly buildExtras?: (builder: SkinnedMeshBuilder) => void;
}

/**
 * کلاس پایه مدل‌سازی پروسیجرال بدن انسان و تولید تمام تکسچرهای پوست، لباس، مو و چشم (بدون فایل خارجی)
 */
export class BaseCharacter {
  /** ساخت سر (بیضی‌گون)، گردن استوانه‌ای، چشم‌ها، ابروها و دهان */
  public static buildHead(b: SkinnedMeshBuilder): void {
    const neck = BONE_INDEX.Neck;
    const head = BONE_INDEX.Head;
    const lEye = BONE_INDEX.LeftEye;
    const rEye = BONE_INDEX.RightEye;

    // گردن استوانه‌ای
    b.addTaperedCylinder(0, 1.49, 1.59, 0, 0.056, 0.05, 'skin', neck, head, 10, 2);
    // جمجمه و صورت کشیده
    b.addEllipsoid(0, 1.69, 0.005, 0.105, 0.128, 0.112, 'skin', head, 10, 14);
    // بینی ظریف
    b.addBox(0, 1.68, 0.112, 0.022, 0.036, 0.026, 'skin', head);
    // چشم‌های چپ و راست (کره سفید + عنبیه + مردمک)
    b.addEllipsoid(-0.036, 1.705, 0.095, 0.017, 0.014, 0.014, 'eye', lEye, 6, 8);
    b.addEllipsoid(0.036, 1.705, 0.095, 0.017, 0.014, 0.014, 'eye', rEye, 6, 8);
    // ابروها و خط دهان
    b.addBox(-0.036, 1.728, 0.102, 0.034, 0.008, 0.01, 'hair', BONE_INDEX.LeftBrow);
    b.addBox(0.036, 1.728, 0.102, 0.034, 0.008, 0.01, 'hair', BONE_INDEX.RightBrow);
    b.addBox(0, 1.632, 0.102, 0.038, 0.008, 0.009, 'accent', BONE_INDEX.Jaw, BONE_INDEX.Jaw, 0, 0);
  }

  /** ساخت تنه (قفسه سینه، شکم و لگن) با وزن‌دهی نرم بین Hips، Spine و Chest */
  public static buildBody(b: SkinnedMeshBuilder, torsoScale = 1.0): void {
    const w = torsoScale;
    // لگن
    b.addBox(0, 0.96, 0, 0.30 * w, 0.17, 0.19 * w, 'pants', BONE_INDEX.Hips);
    // شکم و کمر
    b.addBox(0, 1.13, 0, 0.28 * w, 0.2, 0.18 * w, 'shirt', BONE_INDEX.Spine, BONE_INDEX.Chest, 0.35);
    // قفسه سینه
    b.addBox(0, 1.35, 0.01, 0.34 * w, 0.27, 0.21 * w, 'shirt', BONE_INDEX.Chest, BONE_INDEX.Spine, 0.2);
  }

  /** ساخت بازوها، ساعدها و دست‌ها با انگشتان */
  public static buildArms(b: SkinnedMeshBuilder, shoulderScale = 1.0): void {
    const xOff = 0.21 * shoulderScale;
    // دست چپ
    b.addEllipsoid(-xOff, 1.44, 0, 0.068, 0.068, 0.068, 'shirt', BONE_INDEX.LeftUpperArm, 6, 8);
    b.addTaperedCylinder(-xOff, 1.18, 1.44, 0, 0.044, 0.056, 'shirt', BONE_INDEX.LeftLowerArm, BONE_INDEX.LeftUpperArm, 8, 3);
    b.addTaperedCylinder(-xOff, 0.94, 1.18, 0, 0.034, 0.043, 'shirt', BONE_INDEX.LeftHand, BONE_INDEX.LeftLowerArm, 8, 3);
    b.addBox(-xOff, 0.89, 0.01, 0.045, 0.085, 0.06, 'skin', BONE_INDEX.LeftHand);

    // دست راست
    b.addEllipsoid(xOff, 1.44, 0, 0.068, 0.068, 0.068, 'shirt', BONE_INDEX.RightUpperArm, 6, 8);
    b.addTaperedCylinder(xOff, 1.18, 1.44, 0, 0.044, 0.056, 'shirt', BONE_INDEX.RightLowerArm, BONE_INDEX.RightUpperArm, 8, 3);
    b.addTaperedCylinder(xOff, 0.94, 1.18, 0, 0.034, 0.043, 'shirt', BONE_INDEX.RightHand, BONE_INDEX.RightLowerArm, 8, 3);
    b.addBox(xOff, 0.89, 0.01, 0.045, 0.085, 0.06, 'skin', BONE_INDEX.RightHand);
  }

  /** ساخت پاها (ران، ساق و کفش) */
  public static buildLegs(b: SkinnedMeshBuilder, shoulderScale = 1.0): void {
    const lx = -0.1 * Math.min(shoulderScale, 1.1);
    const rx = 0.1 * Math.min(shoulderScale, 1.1);

    // پای چپ
    b.addTaperedCylinder(lx, 0.48, 0.91, 0, 0.062, 0.084, 'pants', BONE_INDEX.LeftLowerLeg, BONE_INDEX.LeftUpperLeg, 10, 3);
    b.addTaperedCylinder(lx, 0.08, 0.48, 0, 0.048, 0.06, 'pants', BONE_INDEX.LeftFoot, BONE_INDEX.LeftLowerLeg, 10, 3);
    b.addBox(lx, 0.045, 0.045, 0.09, 0.08, 0.21, 'accent', BONE_INDEX.LeftFoot, BONE_INDEX.LeftToes, 0.25, 1);

    // پای راست
    b.addTaperedCylinder(rx, 0.48, 0.91, 0, 0.062, 0.084, 'pants', BONE_INDEX.RightLowerLeg, BONE_INDEX.RightUpperLeg, 10, 3);
    b.addTaperedCylinder(rx, 0.08, 0.48, 0, 0.048, 0.06, 'pants', BONE_INDEX.RightFoot, BONE_INDEX.RightLowerLeg, 10, 3);
    b.addBox(rx, 0.045, 0.045, 0.09, 0.08, 0.21, 'accent', BONE_INDEX.RightFoot, BONE_INDEX.RightToes, 0.25, 1);
  }

  /** تولید پروسیجرال تکسچر پوست صورت (512×512) با تن پوست ایرانی و چین‌وچروک اختیاری برای سالمند */
  public static createSkinTexture(type: 'young' | 'old' | 'male' | 'female'): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    if (!ctx) return c;

    const baseColors: Record<typeof type, readonly [number, number, number]> = {
      young: [228, 186, 152],
      female: [232, 192, 160],
      male: [212, 168, 134],
      old: [204, 164, 132],
    };
    const [br, bg, bb] = baseColors[type];
    ctx.fillStyle = `rgb(${br},${bg},${bb})`;
    ctx.fillRect(0, 0, 512, 512);

    // سایه‌های طبیعی گونه‌ها و نویز ریز پوست
    const grad = ctx.createRadialGradient(256, 230, 30, 256, 256, 256);
    grad.addColorStop(0, 'rgba(255, 224, 198, 0.22)');
    grad.addColorStop(0.65, 'rgba(180, 120, 90, 0.06)');
    grad.addColorStop(1, 'rgba(110, 72, 52, 0.25)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    for (let y = 0; y < 512; y += 8) {
      for (let x = 0; x < 512; x += 8) {
        const n = (Noise.perlin2D(x * 0.05, y * 0.05) - 0.5) * 14;
        ctx.fillStyle = n > 0 ? `rgba(255,235,215,${n * 0.008})` : `rgba(95,60,40,${-n * 0.008})`;
        ctx.fillRect(x, y, 8, 8);
      }
    }

    if (type === 'old') {
      // خطوط چین و چروک طبیعی پیشانی و کنار چشم برای حاج‌رضا
      ctx.strokeStyle = 'rgba(105, 70, 50, 0.28)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(140, 110 + i * 16);
        ctx.quadraticCurveTo(256, 102 + i * 16, 372, 110 + i * 16);
        ctx.stroke();
      }
    }
    return c;
  }

  /** تولید پروسیجرال تکسچر لباس (256×256) با الگوهای راه‌راه، یقه، نوار بازتاب و دکمه */
  public static createClothingTexture(
    baseColor: string,
    pattern: BaseAppearanceOptions['shirtPattern'] = 'solid'
  ): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    if (!ctx) return c;

    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, 256, 256);

    // بافت ظریف پارچه
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (let y = 0; y < 256; y += 4) ctx.fillRect(0, y, 256, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.04)';
    for (let x = 0; x < 256; x += 4) ctx.fillRect(x, 0, 1, 256);

    if (pattern === 'collar') {
      // یقه سفید مدرسه و دکمه‌های منظم
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(0, 0, 256, 28);
      ctx.fillStyle = '#cbd5e1';
      for (let y = 52; y < 220; y += 36) {
        ctx.beginPath();
        ctx.arc(128, y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (pattern === 'firefighter') {
      // نوارهای بازتاب زرد-نقره‌ای لباس آتش‌نشانی
      ctx.fillStyle = '#fde047';
      ctx.fillRect(0, 86, 256, 24);
      ctx.fillRect(0, 184, 256, 24);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 94, 256, 8);
      ctx.fillRect(0, 192, 256, 8);
    } else if (pattern === 'coat') {
      // نمای کت قهوه‌ای و پیراهن سفید میانی دکتر نوری
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(102, 0, 52, 230);
      ctx.fillStyle = '#3f2c1f';
      ctx.fillRect(96, 0, 8, 256);
      ctx.fillRect(152, 0, 8, 256);
    } else if (pattern === 'graphic') {
      // طرح گرافیکی ساده روی تیشرت یوسف
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(58, 72, 140, 26);
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(78, 108, 100, 18);
    } else if (pattern === 'striped') {
      ctx.fillStyle = 'rgba(255,255,255,0.09)';
      for (let x = 0; x < 256; x += 18) ctx.fillRect(x, 0, 5, 256);
    }
    return c;
  }

  /** تولید پروسیجرال تکسچر مو (256×256) با تارهای مو و درخشش طبیعی */
  public static createHairTexture(color: string): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    if (!ctx) return c;

    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 256, 256);

    for (let x = 0; x < 256; x += 3) {
      const shade = Noise.hash(x, 11);
      ctx.fillStyle = shade > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.16)';
      ctx.fillRect(x, 0, 2, 256);
    }
    const shine = ctx.createLinearGradient(0, 60, 0, 160);
    shine.addColorStop(0, 'rgba(255,255,255,0)');
    shine.addColorStop(0.5, 'rgba(255,255,255,0.14)');
    shine.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = shine;
    ctx.fillRect(0, 60, 256, 100);
    return c;
  }

  /** تولید پروسیجرال تکسچر چشم (128×128): سفیدی، عنبیه رنگی و مردمک */
  public static createEyeTexture(color: string): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (!ctx) return c;

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 128, 128);
    // عنبیه
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(64, 64, 30, 0, Math.PI * 2);
    ctx.fill();
    // مردمک
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(64, 64, 15, 0, Math.PI * 2);
    ctx.fill();
    // نقطه نورانی چشم
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(54, 54, 6, 0, Math.PI * 2);
    ctx.fill();
    return c;
  }

  /** ترکیب تمام تکسچرها در یک اطلس واحد ۵۱۲×۵۱۲ برای رندر سریع تک‌درخواست روی GPU */
  public static buildCharacterModel(opts: BaseAppearanceOptions): CharacterModel {
    const heightScale = opts.heightMeters / 1.75;
    const builder = new SkinnedMeshBuilder(heightScale);

    BaseCharacter.buildHead(builder);
    BaseCharacter.buildBody(builder, opts.torsoScale);
    BaseCharacter.buildArms(builder, opts.shoulderScale);
    BaseCharacter.buildLegs(builder, opts.shoulderScale);
    if (opts.buildExtras) {
      opts.buildExtras(builder);
    }

    const skinTex = BaseCharacter.createSkinTexture(opts.skinTone);
    const shirtTex = BaseCharacter.createClothingTexture(opts.shirtColor, opts.shirtPattern);
    const pantsTex = BaseCharacter.createClothingTexture(opts.pantsColor, 'solid');
    const hairTex = BaseCharacter.createHairTexture(opts.hairColor);
    const eyeTex = BaseCharacter.createEyeTexture(opts.eyeColor);

    const atlas = document.createElement('canvas');
    atlas.width = 512;
    atlas.height = 512;
    const ctx = atlas.getContext('2d');
    if (ctx) {
      ctx.drawImage(skinTex, 0, 0, 256, 256); // skin
      ctx.drawImage(shirtTex, 256, 0, 256, 256); // shirt
      ctx.drawImage(pantsTex, 0, 256, 256, 256); // pants
      ctx.drawImage(hairTex, 256, 256, 128, 128); // hair
      ctx.drawImage(eyeTex, 384, 256, 128, 128); // eye
      // ناحیه accent (کفش، کیف، کلاه، بازتابنده‌ها)
      ctx.fillStyle = opts.accentColor;
      ctx.fillRect(256, 384, 256, 128);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(256, 384, 256, 26);
    }

    return {
      type: opts.type,
      meshData: builder.build(),
      atlasTexture: atlas,
      skinTexture: skinTex,
      clothingTexture: shirtTex,
      hairTexture: hairTex,
      eyeTexture: eyeTex,
      heightMeters: opts.heightMeters,
      hasHairPhysics: opts.hasHairPhysics,
      hasClothPhysics: opts.hasClothPhysics,
    };
  }
}
