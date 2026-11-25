import WEATHER_CONFIG from '@/config/weatherConfig';
import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';

/**
 * یک چاله آب روی سطح خیابان یا میدان با شعاع، عمق و فاز موج
 */
export class Puddle {
  public readonly position: Vec3 = new Vec3();
  public radius = 0.6;
  public depth = 0;
  public age = 0;
  public active = false;
  public ripplePhase = 0;
}

/**
 * سیستم شبیه‌سازی چاله‌های آب روی سطح شهر: تشکیل تدریجی در باران، گسترش و تبخیر در هوای صاف
 */
export class PuddleSystem {
  public readonly puddles: Puddle[] = [];
  public readonly maxPuddles: number;
  public formationRate: number;

  private spawnTimer = 0;
  private readonly gpuPacked: Float32Array;
  private readonly activeList: Puddle[] = [];

  public constructor(maxPuddles = 72) {
    this.maxPuddles = Math.max(12, maxPuddles);
    this.formationRate = 1 / Math.max(1, WEATHER_CONFIG.RAIN.PUDDLE_FORM_TIME);
    this.gpuPacked = new Float32Array(this.maxPuddles * 8);

    for (let i = 0; i < this.maxPuddles; i++) {
      this.puddles.push(new Puddle());
    }
  }

  public init(): void {
    // جایگذاری اولیه نقاط مستعد جمع‌شدن آب در میدان و خیابان‌های اصلی (غیرفعال در هوای صاف)
    for (let i = 0; i < this.maxPuddles; i++) {
      const p = this.puddles[i];
      p.active = false;
      p.depth = 0;
      p.age = 0;
      p.radius = 0.65 + (i % 7) * 0.28;
      p.ripplePhase = (i * 1.618) % (Math.PI * 2);
    }
    this.spawnTimer = 0;
  }

  /** تشکیل چاله‌های جدید در باران، بزرگ‌شدن تدریجی و تبخیر در هوای خشک */
  public update(dt: number, rainIntensity: number, focusPosition?: Vec3): void {
    const cx = focusPosition?.x ?? 0;
    const cz = focusPosition?.z ?? 0;

    if (rainIntensity > 0.08) {
      this.spawnTimer -= dt * (0.6 + rainIntensity * 2.4);
      if (this.spawnTimer <= 0) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 3.5 + Math.random() * 44.0;
        this.addPuddle(new Vec3(cx + Math.cos(angle) * dist, 0.018, cz + Math.sin(angle) * dist));
        this.spawnTimer = MathUtils.lerp(2.4, 0.45, rainIntensity);
      }
    }

    const growRate = this.formationRate * 2.8;
    const evapRate = WEATHER_CONFIG.RAIN.DRYING_RATE * 0.65;

    for (let i = 0; i < this.maxPuddles; i++) {
      const p = this.puddles[i];
      if (!p.active) continue;
      p.age += dt;
      if (rainIntensity > 0.05) {
        p.depth = Math.min(1.0, p.depth + growRate * rainIntensity * dt);
        p.radius = Math.min(3.4, p.radius + 0.06 * rainIntensity * dt);
      } else {
        p.depth = Math.max(0, p.depth - evapRate * dt);
        p.radius = Math.max(0.35, p.radius - 0.03 * dt);
        if (p.depth <= 0.01) {
          p.active = false;
        }
      }
    }
  }

  public addPuddle(position: Vec3): void {
    // یافتن اسلات آزاد
    for (let i = 0; i < this.maxPuddles; i++) {
      const p = this.puddles[i];
      if (!p.active) {
        p.position.set(position.x, 0.02, position.z);
        p.radius = 0.8 + Math.random() * 1.4;
        p.depth = 0.12;
        p.age = 0;
        p.ripplePhase = Math.random() * Math.PI * 2;
        p.active = true;
        return;
      }
    }
  }

  public getPuddles(): Puddle[] {
    this.activeList.length = 0;
    for (let i = 0; i < this.maxPuddles; i++) {
      if (this.puddles[i].active) {
        this.activeList.push(this.puddles[i]);
      }
    }
    return this.activeList;
  }

  /** بسته‌بندی چاله‌های فعال برای GPU Instancing */
  public packInstances(globalWetness: number): { data: Float32Array; count: number } {
    let out = 0;
    for (let i = 0; i < this.maxPuddles; i++) {
      const p = this.puddles[i];
      if (!p.active || p.depth <= 0.01) continue;
      const o = out * 8;
      this.gpuPacked[o] = p.position.x;
      this.gpuPacked[o + 1] = p.position.y;
      this.gpuPacked[o + 2] = p.position.z;
      this.gpuPacked[o + 3] = p.radius;
      this.gpuPacked[o + 4] = p.depth;
      this.gpuPacked[o + 5] = p.ripplePhase;
      this.gpuPacked[o + 6] = globalWetness;
      this.gpuPacked[o + 7] = 0;
      out += 1;
    }
    return { data: this.gpuPacked, count: out };
  }

  public render(_renderPass?: GPURenderPassEncoder): void {
    // رندر چاله‌ها با بازتاب و موج توسط WebGPUWeatherPass / WebGL2WeatherPass انجام می‌شود
  }

  public dispose(): void {
    for (let i = 0; i < this.maxPuddles; i++) {
      this.puddles[i].active = false;
      this.puddles[i].depth = 0;
    }
  }
}
