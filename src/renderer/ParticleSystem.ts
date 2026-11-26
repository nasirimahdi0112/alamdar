import { Noise } from '@/math/Noise';
import { Vec3 } from '@/math/Vec3';

interface PooledParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  size: number;
}

/**
 * سیستم ذرات جوی شبانه (غبار معلق و ذرات نورانی اطراف چراغ‌های خیابان) با الگوی Object Pool بدون تخصیص حافظه در حلقه
 */
export class ParticleSystem {
  public readonly maxParticles: number;

  private readonly pool: PooledParticle[] = [];
  private readonly packedPositions: Float32Array;
  private activeCount = 0;
  private densityScale = 1.0;
  private rng = Noise.random(5151);

  public setDensityScale(scale: number): void {
    this.densityScale = Math.max(0.1, Math.min(1.0, scale));
  }

  public constructor(maxParticles = 180) {
    this.maxParticles = maxParticles;
    this.packedPositions = new Float32Array(maxParticles * 4);

    for (let i = 0; i < maxParticles; i++) {
      this.pool.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        life: 1,
        size: 0.08,
      });
    }
  }

  /** مقداردهی اولیه استخر ذرات پیرامون موقعیت دوربین */
  public seedAround(center: Vec3): void {
    for (let i = 0; i < this.pool.length; i++) {
      this.respawnParticle(this.pool[i], center);
      this.pool[i].age = this.rng() * this.pool[i].life;
    }
    this.packPositions();
  }

  /** به‌روزرسانی موقعیت ذرات در جهت باد و بازیافت ذرات دورشده از دوربین (بدون new) */
  public update(dt: number, cameraPosition: Vec3, windDirection: Vec3, windStrength: number): void {
    const windSpeed = 0.25 + windStrength * 0.22;
    const limit = Math.max(8, Math.round(this.pool.length * this.densityScale));
    let count = 0;

    for (let i = 0; i < limit; i++) {
      const p = this.pool[i];
      if (!p.active) {
        this.respawnParticle(p, cameraPosition);
      }

      p.age += dt;
      p.x += (p.vx + windDirection.x * windSpeed) * dt;
      p.y += (p.vy + Math.sin(p.age * 1.8 + i) * 0.08) * dt;
      p.z += (p.vz + windDirection.z * windSpeed) * dt;

      const dx = p.x - cameraPosition.x;
      const dz = p.z - cameraPosition.z;
      if (p.age >= p.life || p.y < 0.2 || p.y > 14 || dx * dx + dz * dz > 42 * 42) {
        this.respawnParticle(p, cameraPosition);
      }

      const fade = Math.sin(Math.min(1, p.age / p.life) * Math.PI);
      const o = count * 4;
      this.packedPositions[o] = p.x;
      this.packedPositions[o + 1] = p.y;
      this.packedPositions[o + 2] = p.z;
      this.packedPositions[o + 3] = p.size * fade;
      count++;
    }

    this.activeCount = count;
  }

  private respawnParticle(p: PooledParticle, center: Vec3): void {
    const angle = this.rng() * Math.PI * 2;
    const dist = 2 + this.rng() * 30;
    p.active = true;
    p.x = center.x + Math.cos(angle) * dist;
    p.y = 0.5 + this.rng() * 8.5;
    p.z = center.z + Math.sin(angle) * dist;
    p.vx = (this.rng() - 0.5) * 0.25;
    p.vy = (this.rng() - 0.3) * 0.14;
    p.vz = (this.rng() - 0.5) * 0.25;
    p.age = 0;
    p.life = 4 + this.rng() * 6;
    p.size = 0.04 + this.rng() * 0.07;
  }

  private packPositions(): void {
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      const o = i * 4;
      this.packedPositions[o] = p.x;
      this.packedPositions[o + 1] = p.y;
      this.packedPositions[o + 2] = p.z;
      this.packedPositions[o + 3] = p.size;
    }
    this.activeCount = this.pool.length;
  }

  public getPositionData(): Float32Array {
    return this.packedPositions;
  }

  public getActiveCount(): number {
    return this.activeCount;
  }
}
