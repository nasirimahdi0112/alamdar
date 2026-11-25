import type { MeshData } from '@/config/types';
import WORLD_CONFIG from '@/config/worldConfig';
import { Noise } from '@/math/Noise';
import { Vec3 } from '@/math/Vec3';
import { BuildingMesh } from './BuildingMesh';
import type { LightSource } from './types';

/**
 * چراغ خیابان ۶ متری با پایه فلزی سیاه، بازوی افقی ۱ متری، حباب لامپ گرم و شبیه‌سازی نوسان برق
 */
export class StreetLamp {
  public readonly id: number;
  public readonly position: Vec3;
  public readonly direction: number;
  public readonly lightPosition: Vec3;

  private intensity: number = WORLD_CONFIG.LIGHTING.LAMP_INTENSITY;
  private readonly baseIntensity: number = WORLD_CONFIG.LIGHTING.LAMP_INTENSITY;
  private readonly canFlicker: boolean;
  private readonly permanentlyOff: boolean;
  private flickerTimer = 0;
  private nextFlickerTime = 15;
  private readonly noisePhase: number;
  private lightSourceId = -1;

  private static cachedPoleMesh: MeshData | null = null;
  private static cachedBulbMesh: MeshData | null = null;

  public constructor(id: number, position: Vec3, direction: number, seed = 100) {
    this.id = id;
    this.position = position.clone();
    this.direction = direction;

    const armX = Math.cos(direction) * 1.05;
    const armZ = -Math.sin(direction) * 1.05;
    this.lightPosition = new Vec3(
      position.x + armX,
      position.y + WORLD_CONFIG.LIGHTING.LAMP_HEIGHT - 0.14,
      position.z + armZ
    );

    const rng = Noise.random(seed + id * 31);
    this.canFlicker = rng() < 0.05; // ۵٪ چراغ‌ها نوسان برق دارند
    this.permanentlyOff = !this.canFlicker && rng() < 0.015; // تعداد بسیار کمی خاموش
    this.nextFlickerTime = 10 + rng() * 20;
    this.noisePhase = rng() * 100;
    if (this.permanentlyOff) {
      this.intensity = 0;
    }
  }

  /** ساخت یا بازیابی مش کش‌شده پایه فلزی و بازوی افقی چراغ (برای Instanced Rendering) */
  public static getSharedPoleMesh(): MeshData {
    if (StreetLamp.cachedPoleMesh) {
      return StreetLamp.cachedPoleMesh;
    }
    const h = WORLD_CONFIG.LIGHTING.LAMP_HEIGHT;
    const b = new BuildingMesh();
    // پایه سنگی/فلزی ضخیم‌تر در پایین تیر چراغ
    b.addCylinder(0, 0, 0, 0.19, 0.14, 0.75, 8, 0);
    // بدنه استوانه‌ای اصلی ۶ متری (شعاع ۰.۱ متر)
    b.addCylinder(0, 0.75, 0, 0.1, 0.075, h - 0.75, 8, 0);
    // اتصال و پیچ بالای تیر
    b.addBox(0, h - 0.05, 0, 0.22, 0.16, 0.22, 1.0, 0);
    // بازوی افقی ۱ متری
    b.addBox(0.55, h - 0.04, 0, 1.1, 0.08, 0.09, 1.0, 0);
    // کلاهک فلزی بالای حباب لامپ
    b.addBox(1.05, h - 0.05, 0, 0.44, 0.09, 0.28, 1.0, 0);

    StreetLamp.cachedPoleMesh = b.build();
    return StreetLamp.cachedPoleMesh;
  }

  /** ساخت یا بازیابی مش کش‌شده حباب لامپ نورانی (برای رندر با emissive و بلوم) */
  public static getSharedBulbMesh(): MeshData {
    if (StreetLamp.cachedBulbMesh) {
      return StreetLamp.cachedBulbMesh;
    }
    const h = WORLD_CONFIG.LIGHTING.LAMP_HEIGHT;
    const b = new BuildingMesh();
    b.addDome(1.05, h - 0.14, 0, 0.16, 0.85, 5, 10, true, 1.0);
    StreetLamp.cachedBulbMesh = b.build();
    return StreetLamp.cachedBulbMesh;
  }

  /** بازگرداندن مش کامل یک چراغ (پایه + لامپ) */
  public buildMesh(): MeshData {
    return BuildingMesh.mergeMeshes([
      StreetLamp.getSharedPoleMesh(),
      StreetLamp.getSharedBulbMesh(),
    ]);
  }

  /** تولید ساختار LightSource جهت ثبت در LightingSystem */
  public getLightData(): LightSource {
    return {
      id: this.lightSourceId,
      type: 'point',
      position: this.lightPosition.clone(),
      direction: new Vec3(0, -1, 0),
      color: WORLD_CONFIG.LIGHTING.LAMP_COLOR,
      intensity: this.intensity,
      radius: WORLD_CONFIG.LIGHTING.LAMP_RADIUS,
      baseIntensity: this.baseIntensity,
      active: !this.permanentlyOff,
    };
  }

  /** تنظیم شناسه منبع نور ثبت‌شده در سیستم نورپردازی */
  public setLightSourceId(id: number): void {
    this.lightSourceId = id;
  }

  public getLightSourceId(): number {
    return this.lightSourceId;
  }

  /** تغییر دستی شدت روشنایی چراغ */
  public setIntensity(value: number): void {
    this.intensity = Math.max(0, value);
  }

  /** دریافت شدت فعلی روشنایی برای شیدر حباب لامپ و سیستم نورپردازی */
  public getIntensity(): number {
    return this.intensity;
  }

  /** تحریک فوری یک چرخه چشمک و نوسان برق روی این چراغ */
  public flicker(): void {
    if (this.permanentlyOff) {
      return;
    }
    this.flickerTimer = 0.45;
  }

  /** به‌روزرسانی نوسان ملایم برق و چشمک‌های تصادفی در شب */
  public update(dt: number, elapsedTime: number): void {
    if (this.permanentlyOff) {
      this.intensity = 0;
      return;
    }

    // نوسان بسیار ملایم و پیوسته با نویز
    const subtleWave = 0.96 + 0.04 * Noise.perlin2D(elapsedTime * 0.7 + this.noisePhase, this.id * 0.3);

    if (this.canFlicker) {
      this.nextFlickerTime -= dt;
      if (this.nextFlickerTime <= 0) {
        this.flicker();
        this.nextFlickerTime = 10 + Noise.hash(this.id, Math.floor(elapsedTime)) * 20;
      }
    }

    if (this.flickerTimer > 0) {
      this.flickerTimer = Math.max(0, this.flickerTimer - dt);
      const pulse = Math.sin(this.flickerTimer * 48.0);
      const drop = pulse > 0.1 ? 0.18 : 0.85;
      this.intensity = this.baseIntensity * drop;
    } else {
      this.intensity = this.baseIntensity * subtleWave;
    }
  }
}
