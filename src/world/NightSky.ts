import type { MeshData } from '@/config/types';
import { Noise } from '@/math/Noise';
import { Vec3 } from '@/math/Vec3';
import { Renderer } from '@/renderer/Renderer';

/**
 * اطلاعات یک لایه ابر نازک شبانه و رد نوری موشک دوردست
 */
export interface CloudLayerInfo {
  readonly altitude: number;
  readonly speed: number;
  readonly opacity: number;
  offset: number;
}

/**
 * مدیریت آسمان شب: کره آسمان، بیش از ۲۰۰۰ ستاره، ماه و کرترها، کهکشان راه شیری، ابرهای متحرک و موشک‌های دوردست
 */
export class NightSky {
  public readonly starPositions: Float32Array;
  public readonly starCount: number;
  public readonly moonDirection: Vec3;
  public readonly clouds: CloudLayerInfo[] = [];

  public skyMesh: MeshData;
  public cloudTime = 0;
  public rocketActive = false;
  public rocketProgress = 0;

  private nextRocketTimer = 8;

  public constructor(starCount = 2200) {
    this.starCount = starCount;
    this.starPositions = new Float32Array(starCount * 4);
    this.moonDirection = new Vec3(-0.35, 0.72, -0.58).normalize();
    this.skyMesh = this.buildSkySphere();

    this.addStars(starCount);
    this.addMoon(this.moonDirection);
    this.addClouds(7);
  }

  /** ساخت کره آسمان با شعاع ۵۰۰ متر */
  public buildSkySphere(): MeshData {
    const geo = Renderer.buildSkySphereGeometry(500, 28, 36);
    const vertCount = geo.positions.length / 3;
    const normals = new Float32Array(geo.positions.length);
    const uvs = new Float32Array(vertCount * 2);

    for (let i = 0; i < vertCount; i++) {
      const o = i * 3;
      const x = geo.positions[o];
      const y = geo.positions[o + 1];
      const z = geo.positions[o + 2];
      const invLen = 1 / Math.max(1e-4, Math.hypot(x, y, z));
      normals[o] = -x * invLen;
      normals[o + 1] = -y * invLen;
      normals[o + 2] = -z * invLen;
      uvs[i * 2] = 0.5 + Math.atan2(z, x) / (Math.PI * 2);
      uvs[i * 2 + 1] = 0.5 - Math.asin(Math.max(-1, Math.min(1, y * invLen))) / Math.PI;
    }

    return {
      positions: geo.positions,
      normals,
      uvs,
      indices: geo.indices,
      vertexCount: vertCount,
      indexCount: geo.indexCount,
    };
  }

  /** تولید ۲۰۰۰+ نقطه ستاره روی کره ۵۰۰ متری با اندازه و درخشندگی متنوع */
  public addStars(count: number): void {
    const rng = Noise.random(9001);
    const limit = Math.min(count, this.starCount);
    const radius = 490;

    for (let i = 0; i < limit; i++) {
      const theta = rng() * Math.PI * 2;
      const cosPhi = 0.06 + rng() * 0.94; // فقط بالای افق
      const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));

      const o = i * 4;
      this.starPositions[o] = Math.cos(theta) * sinPhi * radius;
      this.starPositions[o + 1] = cosPhi * radius;
      this.starPositions[o + 2] = Math.sin(theta) * sinPhi * radius;
      this.starPositions[o + 3] = 0.5 + rng() * 2.5; // اندازه پیکسل و شدت درخشندگی
    }
  }

  /** تنظیم جهت قرارگیری قرص ماه در آسمان شب */
  public addMoon(position: Vec3): void {
    this.moonDirection.copy(position).normalize();
  }

  /** افزودن ۵ تا ۱۰ لایه ابر نازک شبانه با سرعت حرکت آهسته */
  public addClouds(count: number): void {
    this.clouds.length = 0;
    const clamped = Math.max(5, Math.min(10, count));
    const rng = Noise.random(4404);
    for (let i = 0; i < clamped; i++) {
      this.clouds.push({
        altitude: 110 + i * 24,
        speed: 0.004 + rng() * 0.008,
        opacity: 0.08 + rng() * 0.14,
        offset: rng() * 100,
      });
    }
  }

  /** به‌روزرسانی حرکت آرام ابرها، چشمک ستاره‌ها و احتمال عبور موشک دوردست */
  public update(dt: number): void {
    this.cloudTime += dt;
    for (const layer of this.clouds) {
      layer.offset += layer.speed * dt;
    }

    if (this.rocketActive) {
      this.rocketProgress += dt * 0.22;
      if (this.rocketProgress >= 1.0) {
        this.rocketActive = false;
        this.rocketProgress = 0;
        this.nextRocketTimer = 14 + Noise.hash(Math.floor(this.cloudTime * 10), 77) * 22;
      }
    } else {
      this.nextRocketTimer -= dt;
      if (this.nextRocketTimer <= 0) {
        this.rocketActive = true;
        this.rocketProgress = 0;
      }
    }
  }
}
