import { Vec3 } from '@/math/Vec3';
import { ObjectPool } from './ObjectPool';
import type { PooledParticle } from './types';

/**
 * بهینه‌ساز سیستم ذرات: Object Pooling بدون تخصیص GC، حذف ذرات دور و کاهش جزئیات در فاصله
 */
export class ParticleOptimizer {
  private maxParticles: number;
  private readonly activeList: PooledParticle[] = [];
  private readonly particlePool: ObjectPool<PooledParticle>;
  private lodEnabled = true;
  private cullDistance = 180;
  private nextId = 1;

  public constructor(maxParticles = 50000) {
    this.maxParticles = Math.max(500, maxParticles);
    this.particlePool = new ObjectPool<PooledParticle>(
      () => ({
        id: this.nextId++,
        active: false,
        position: new Vec3(0, 0, 0),
        velocity: new Vec3(0, 0, 0),
        life: 0,
        maxLife: 1,
        size: 1,
        lodLevel: 0,
      }),
      (p) => {
        p.active = false;
        p.life = 0;
        p.maxLife = 1;
        p.size = 1;
        p.lodLevel = 0;
        p.position.set(0, 0, 0);
        p.velocity.set(0, 0, 0);
      },
      Math.min(500, this.maxParticles)
    );
  }

  public init(): void {
    this.particlePool.init();
  }

  public setMaxParticles(limit: number): void {
    this.maxParticles = Math.max(500, Math.round(limit));
    while (this.activeList.length > this.maxParticles) {
      const removed = this.activeList.pop();
      if (removed) this.particlePool.release(removed);
    }
  }

  public getMaxParticles(): number {
    return this.maxParticles;
  }

  /** حذف ذرات منقضی یا دورتر از شعاع دید و تنظیم سطح LOD ذرات باقی‌مانده */
  public update(cameraPosition: Vec3, dt = 0.016): void {
    const cullSq = this.cullDistance * this.cullDistance;
    const midSq = (this.cullDistance * 0.45) ** 2;

    for (let i = this.activeList.length - 1; i >= 0; i--) {
      const p = this.activeList[i];
      p.life += dt;
      p.position.x += p.velocity.x * dt;
      p.position.y += p.velocity.y * dt;
      p.position.z += p.velocity.z * dt;

      const dx = p.position.x - cameraPosition.x;
      const dy = p.position.y - cameraPosition.y;
      const dz = p.position.z - cameraPosition.z;
      const dSq = dx * dx + dy * dy + dz * dz;

      if (!p.active || p.life >= p.maxLife || dSq > cullSq) {
        this.activeList.splice(i, 1);
        this.particlePool.release(p);
      } else if (this.lodEnabled) {
        p.lodLevel = dSq > midSq ? 1 : 0;
      }
    }
  }

  public spawnParticle(): PooledParticle | null {
    if (this.activeList.length >= this.maxParticles) return null;
    const p = this.particlePool.acquire();
    p.active = true;
    p.life = 0;
    this.activeList.push(p);
    return p;
  }

  public killParticle(particle: PooledParticle): void {
    const idx = this.activeList.indexOf(particle);
    if (idx >= 0) {
      this.activeList.splice(idx, 1);
      this.particlePool.release(particle);
    }
  }

  public getActiveCount(): number {
    return this.activeList.length;
  }

  public dispose(): void {
    for (let i = 0; i < this.activeList.length; i++) {
      this.particlePool.release(this.activeList[i]);
    }
    this.activeList.length = 0;
    this.particlePool.dispose();
  }
}
