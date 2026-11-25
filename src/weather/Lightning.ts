import WEATHER_CONFIG from '@/config/weatherConfig';
import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';

interface BoltSegment {
  readonly a: Vec3;
  readonly b: Vec3;
  readonly thickness: number;
}

/**
 * یک شاخه کامل صاعقه (شامل تنه اصلی با ضخامت ۰.۵ متر و شاخه‌های فرعی ۰.۲ متر)
 */
export class LightningBolt {
  public readonly segments: Vec3[] = [];
  public readonly branchPoints: Vec3[] = [];
  public readonly segmentPairs: BoltSegment[] = [];
  public age = 0;
  public maxAge: number;
  public brightness: number;

  public constructor(maxAge: number = WEATHER_CONFIG.STORM.LIGHTNING_DURATION, brightness = WEATHER_CONFIG.STORM.LIGHTNING_BRIGHTNESS) {
    this.maxAge = maxAge;
    this.brightness = brightness;
  }

  public isExpired(): boolean {
    return this.age >= this.maxAge;
  }
}

const MAX_LIGHTNING_VERTS = 4200;

/**
 * مولد و رندرر هندسی رعد و برق با الگوریتم تقسیم میانی (Midpoint Displacement، ۶ تا ۸ تکرار) و شاخه‌های فرعی
 */
export class Lightning {
  public readonly bolts: LightningBolt[] = [];
  public flashIntensity = 0;
  public readonly flashColor: Vec3 = new Vec3(0.84, 0.91, 1.0);
  public active = false;

  private readonly vertexBuffer: Float32Array = new Float32Array(MAX_LIGHTNING_VERTS * 7);
  private vertexCount = 0;

  /**
   * تولید مسیر کامل رعد و برق از آسمان تا زمین با تقسیم میانی ۶ تا ۸ مرحله و شاخه‌های فرعی
   */
  public generateBolt(start: Vec3, end: Vec3): LightningBolt {
    const bolt = new LightningBolt(WEATHER_CONFIG.STORM.LIGHTNING_DURATION * (0.9 + Math.random() * 0.55));
    const subdivisions = 6 + Math.floor(Math.random() * 3); // ۶ تا ۸ بار تکرار

    let pairs: BoltSegment[] = [{ a: start.clone(), b: end.clone(), thickness: 0.5 }];
    let displacement = 10.0;

    for (let iter = 0; iter < subdivisions; iter++) {
      const nextPairs: BoltSegment[] = [];
      for (let i = 0; i < pairs.length; i++) {
        const seg = pairs[i];
        const mid = new Vec3(
          (seg.a.x + seg.b.x) * 0.5 + (Math.random() * 2 - 1) * displacement,
          (seg.a.y + seg.b.y) * 0.5,
          (seg.a.z + seg.b.z) * 0.5 + (Math.random() * 2 - 1) * displacement
        );
        nextPairs.push({ a: seg.a, b: mid, thickness: seg.thickness });
        nextPairs.push({ a: mid, b: seg.b, thickness: seg.thickness });

        // افزودن شاخه فرعی در نقاط تصادفی تنه اصلی (ضخامت ۰.۲ متر)
        if (seg.thickness >= 0.45 && iter >= 1 && iter <= 4 && Math.random() < 0.28) {
          bolt.branchPoints.push(mid.clone());
          const dir = seg.b.clone().sub(seg.a);
          const branchEnd = new Vec3(
            mid.x + dir.x * 0.7 + (Math.random() * 2 - 1) * 14,
            Math.max(4, mid.y - Math.abs(dir.y) * (0.7 + Math.random() * 0.8)),
            mid.z + dir.z * 0.7 + (Math.random() * 2 - 1) * 14
          );
          nextPairs.push({ a: mid.clone(), b: branchEnd, thickness: 0.2 });
        }
      }
      pairs = nextPairs;
      displacement *= 0.55;
    }

    for (let i = 0; i < pairs.length; i++) {
      bolt.segmentPairs.push(pairs[i]);
      bolt.segments.push(pairs[i].a);
    }
    if (pairs.length > 0) {
      bolt.segments.push(pairs[pairs.length - 1].b);
    }

    this.bolts.push(bolt);
    this.flashIntensity = Math.min(WEATHER_CONFIG.STORM.LIGHTNING_BRIGHTNESS, this.flashIntensity + 2.6);
    this.active = true;
    return bolt;
  }

  public update(dt: number): void {
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const bolt = this.bolts[i];
      bolt.age += dt;
      if (bolt.isExpired()) {
        this.bolts.splice(i, 1);
      }
    }

    // افت نمایی سریع فلش نور پس از صاعقه
    this.flashIntensity = Math.max(0, this.flashIntensity - dt * 11.5);
    this.active = this.bolts.length > 0 || this.flashIntensity > 0.02;
  }

  /** ساخت مثلث‌های بیلبورد سگمنت‌های صاعقه (7 float هر راس: x, y, z, brightness, width, side, ageRatio) */
  public packGeometry(): { vertices: Float32Array; vertexCount: number } {
    let vCount = 0;
    for (let b = 0; b < this.bolts.length; b++) {
      const bolt = this.bolts[b];
      const ageRatio = MathUtils.clamp(bolt.age / Math.max(0.01, bolt.maxAge), 0, 1);
      const flicker = 0.75 + Math.sin(bolt.age * 95) * 0.25;
      const bright = bolt.brightness * flicker;

      for (let i = 0; i < bolt.segmentPairs.length; i++) {
        if (vCount + 6 > MAX_LIGHTNING_VERTS) break;
        const seg = bolt.segmentPairs[i];
        const w = seg.thickness;

        // دو مثلث تشکیل‌دهنده نوار نورانی هر سگمنت صاعقه
        vCount = this.pushVert(vCount, seg.a, bright, w, -1, ageRatio);
        vCount = this.pushVert(vCount, seg.a, bright, w, 1, ageRatio);
        vCount = this.pushVert(vCount, seg.b, bright, w, 1, ageRatio);

        vCount = this.pushVert(vCount, seg.a, bright, w, -1, ageRatio);
        vCount = this.pushVert(vCount, seg.b, bright, w, 1, ageRatio);
        vCount = this.pushVert(vCount, seg.b, bright, w, -1, ageRatio);
      }
    }

    this.vertexCount = vCount;
    return { vertices: this.vertexBuffer, vertexCount: this.vertexCount };
  }

  private pushVert(idx: number, pos: Vec3, bright: number, width: number, side: number, ageRatio: number): number {
    const o = idx * 7;
    this.vertexBuffer[o] = pos.x;
    this.vertexBuffer[o + 1] = pos.y;
    this.vertexBuffer[o + 2] = pos.z;
    this.vertexBuffer[o + 3] = bright;
    this.vertexBuffer[o + 4] = width;
    this.vertexBuffer[o + 5] = side;
    this.vertexBuffer[o + 6] = ageRatio;
    return idx + 1;
  }

  public render(_renderPass?: GPURenderPassEncoder): void {
    // رندر صاعقه توسط WebGPUWeatherPass / WebGL2WeatherPass انجام می‌شود
  }

  /** شدت فلش فعلی نرمال‌شده (۰ تا ۱) برای نورپردازی صحنه و پس‌پردازش */
  public getFlashIntensity(): number {
    return MathUtils.clamp(this.flashIntensity / WEATHER_CONFIG.STORM.LIGHTNING_BRIGHTNESS, 0, 1);
  }

  public dispose(): void {
    this.bolts.length = 0;
    this.flashIntensity = 0;
    this.vertexCount = 0;
    this.active = false;
  }
}
