import type { Vec3 } from '@/math/Vec3';

interface ActiveAudioChannel {
  readonly id: number;
  readonly priority: number;
  readonly position: Vec3;
  readonly startedAt: number;
  readonly maxDistance: number;
  readonly stopFn?: () => void;
}

/**
 * بهینه‌ساز صدا: Distance Culling صداهای دور، اولویت‌بندی، Voice Stealing و مدیریت سقف کانال‌های همزمان
 */
export class AudioOptimizer {
  private maxChannels: number;
  private priorityLevels = 5;
  private distanceAttenuation = true;
  private readonly channels: Map<number, ActiveAudioChannel> = new Map();
  private nextChannelId = 1;
  private culledCount = 0;
  private stolenCount = 0;

  public constructor(maxChannels = 32) {
    this.maxChannels = Math.max(8, Math.min(128, maxChannels));
  }

  public init(): void {
    this.channels.clear();
    this.culledCount = 0;
    this.stolenCount = 0;
  }

  /** حذف کانال‌های صوتی خارج از شعاع شنیداری دوربین */
  public update(cameraPosition: Vec3): void {
    if (!this.distanceAttenuation || this.channels.size === 0) return;
    const toRemove: number[] = [];
    this.channels.forEach((ch, id) => {
      const dx = ch.position.x - cameraPosition.x;
      const dy = ch.position.y - cameraPosition.y;
      const dz = ch.position.z - cameraPosition.z;
      if (dx * dx + dy * dy + dz * dz > ch.maxDistance * ch.maxDistance) {
        toRemove.push(id);
      }
    });
    for (let i = 0; i < toRemove.length; i++) {
      this.stopSound(toRemove[i]);
      this.culledCount++;
    }
  }

  /**
   * رزرو کانال برای پخش صدا با اولویت (۱ تا ۵).
   * در صورت پر بودن کانال‌ها، کم‌اولویت‌ترین (و قدیمی‌ترین) صدا متوقف می‌شود (Voice Stealing).
   */
  public playSound(
    _sound: AudioBuffer | null,
    priority: number,
    position: Vec3,
    maxDistance = 120,
    stopFn?: () => void
  ): number {
    const clampedPrio = Math.max(1, Math.min(this.priorityLevels, Math.round(priority)));
    if (this.channels.size >= this.maxChannels) {
      let victim: ActiveAudioChannel | null = null;
      this.channels.forEach((ch) => {
        if (!victim || ch.priority < victim.priority || (ch.priority === victim.priority && ch.startedAt < victim.startedAt)) {
          victim = ch;
        }
      });
      if (!victim || (victim as ActiveAudioChannel).priority > clampedPrio) {
        this.culledCount++;
        return -1;
      }
      this.stopSound((victim as ActiveAudioChannel).id);
      this.stolenCount++;
    }

    const id = this.nextChannelId++;
    this.channels.set(id, {
      id,
      priority: clampedPrio,
      position: position.clone(),
      startedAt: performance.now(),
      maxDistance,
      stopFn,
    });
    return id;
  }

  private readonly timers: Set<number> = new Set();

  /** ثبت یک لایه صوتی پیوسته (مانند باد، پرچم، موسیقی، محیط شب یا جمعیت) */
  public registerBed(priority: number, position: Vec3, maxDistance = 10000): number {
    return this.playSound(null, priority, position, maxDistance);
  }

  /** ثبت یک افکت صوتی کوتاه با آزادسازی خودکار کانال پس از پایان پخش */
  public registerTransient(priority: number, position: Vec3, durationMs = 450, maxDistance = 120): number {
    const id = this.playSound(null, priority, position, maxDistance);
    if (id !== -1 && typeof window !== 'undefined') {
      const t = window.setTimeout(() => {
        this.timers.delete(t);
        this.stopSound(id);
      }, Math.max(80, durationMs));
      this.timers.add(t);
    }
    return id;
  }

  public stopSound(channelId: number): void {
    const ch = this.channels.get(channelId);
    if (!ch) return;
    ch.stopFn?.();
    this.channels.delete(channelId);
  }

  public getActiveChannels(): number {
    return this.channels.size;
  }

  public getMaxChannels(): number {
    return this.maxChannels;
  }

  public getStats(): { active: number; max: number; culled: number; stolen: number } {
    return { active: this.channels.size, max: this.maxChannels, culled: this.culledCount, stolen: this.stolenCount };
  }

  public dispose(): void {
    this.timers.forEach((t) => window.clearTimeout(t));
    this.timers.clear();
    this.channels.forEach((ch) => ch.stopFn?.());
    this.channels.clear();
  }
}
