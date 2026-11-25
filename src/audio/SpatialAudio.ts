import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import { ProceduralSound } from './ProceduralSound';

interface TrackedSpatialSource {
  readonly panner: PannerNode;
  readonly distanceFilter: BiquadFilterNode;
  readonly position: Vec3;
}

/**
 * مدیریت فضاسازی صوتی سه‌بعدی با PannerNode و فیلتر پایین‌گذر وابسته به فاصله
 */
export class SpatialAudio {
  private readonly audioCtx: AudioContext;
  private readonly sources: Map<string, TrackedSpatialSource> = new Map();
  private readonly listenerPosition: Vec3 = new Vec3(0, 3, 8);

  public constructor(audioCtx: AudioContext) {
    this.audioCtx = audioCtx;
  }

  /** ساخت گره PannerNode سه‌بعدی در موقعیت مشخص */
  public createPanner(position: Vec3, sourceId?: string): PannerNode {
    const panner = this.audioCtx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 1;
    panner.maxDistance = 50;
    panner.rolloffFactor = 1;

    this.applyPannerPosition(panner, position);

    if (sourceId) {
      const distanceFilter = this.audioCtx.createBiquadFilter();
      distanceFilter.type = 'lowpass';
      distanceFilter.frequency.value = 18000;
      distanceFilter.Q.value = 0.7;

      this.sources.set(sourceId, {
        panner,
        distanceFilter,
        position: position.clone(),
      });
      this.updateDistanceFilter(sourceId);
    }

    return panner;
  }

  /** دریافت فیلتر پایین‌گذر فاصله برای یک منبع ثبت‌شده جهت قرار دادن در زنجیره صوتی */
  public getDistanceFilter(sourceId: string): BiquadFilterNode | null {
    return this.sources.get(sourceId)?.distanceFilter ?? null;
  }

  /** به‌روزرسانی موقعیت و جهت شنونده (دوربین) در فضای سه‌بعدی */
  public updateListenerPosition(position: Vec3, forward: Vec3, up: Vec3): void {
    this.listenerPosition.copy(position);
    const listener = this.audioCtx.listener;
    const now = this.audioCtx.currentTime;

    if (listener.positionX) {
      listener.positionX.setTargetAtTime(position.x, now, 0.02);
      listener.positionY.setTargetAtTime(position.y, now, 0.02);
      listener.positionZ.setTargetAtTime(position.z, now, 0.02);
      listener.forwardX.setTargetAtTime(forward.x, now, 0.02);
      listener.forwardY.setTargetAtTime(forward.y, now, 0.02);
      listener.forwardZ.setTargetAtTime(forward.z, now, 0.02);
      listener.upX.setTargetAtTime(up.x, now, 0.02);
      listener.upY.setTargetAtTime(up.y, now, 0.02);
      listener.upZ.setTargetAtTime(up.z, now, 0.02);
    } else if (typeof listener.setPosition === 'function') {
      listener.setPosition(position.x, position.y, position.z);
      listener.setOrientation(forward.x, forward.y, forward.z, up.x, up.y, up.z);
    }

    for (const id of this.sources.keys()) {
      this.updateDistanceFilter(id);
    }
  }

  /** به‌روزرسانی موقعیت یک منبع صوتی ثبت‌شده */
  public updateSourcePosition(sourceId: string, position: Vec3): void {
    const entry = this.sources.get(sourceId);
    if (!entry) {
      return;
    }
    entry.position.copy(position);
    this.applyPannerPosition(entry.panner, position);
    this.updateDistanceFilter(sourceId);
  }

  /** حذف و قطع اتصال تمام گره‌های فضاسازی */
  public dispose(): void {
    for (const entry of this.sources.values()) {
      entry.panner.disconnect();
      entry.distanceFilter.disconnect();
    }
    this.sources.clear();
  }

  private applyPannerPosition(panner: PannerNode, position: Vec3): void {
    const now = this.audioCtx.currentTime;
    if (panner.positionX) {
      panner.positionX.setTargetAtTime(position.x, now, 0.02);
      panner.positionY.setTargetAtTime(position.y, now, 0.02);
      panner.positionZ.setTargetAtTime(position.z, now, 0.02);
    } else if (typeof panner.setPosition === 'function') {
      panner.setPosition(position.x, position.y, position.z);
    }
  }

  /** اعمال فیلتر پایین‌گذر بر اساس فاصله برای القای حس واقعی دوری صدا در هوا */
  private updateDistanceFilter(sourceId: string): void {
    const entry = this.sources.get(sourceId);
    if (!entry) {
      return;
    }
    const dist = this.listenerPosition.distance(entry.position);
    const t = MathUtils.clamp((dist - 1) / 49, 0, 1);
    const cutoff = MathUtils.lerp(18000, 1400, Math.pow(t, 0.75));
    ProceduralSound.smoothParam(entry.distanceFilter.frequency, cutoff, this.audioCtx.currentTime, 0.05);
  }
}
