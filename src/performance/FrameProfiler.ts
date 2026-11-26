/**
 * داده‌های کامل پروفایل یک فریم منفرد
 */
export class FrameData {
  public frameNumber = 0;
  public timestamp = 0;
  public totalTime = 0;
  public readonly sections: Map<string, number> = new Map();
  public drawCalls = 0;
  public triangles = 0;
  public memoryUsed = 0;
  public gpuTime = 0;
  public cpuTime = 0;

  public clear(frameNumber: number, timestamp: number): void {
    this.frameNumber = frameNumber;
    this.timestamp = timestamp;
    this.totalTime = 0;
    this.sections.clear();
    this.drawCalls = 0;
    this.triangles = 0;
    this.memoryUsed = 0;
    this.gpuTime = 0;
    this.cpuTime = 0;
  }
}

/**
 * پروفایلر فریم با بافر حلقوی از پیش تخصیص‌یافته برای محاسبه صدک‌های 1% Low و تفکیک بخش‌ها
 */
export class FrameProfiler {
  private readonly frameData: FrameData[] = [];
  private currentIndex = 0;
  private filledCount = 0;
  private frameCounter = 0;
  private readonly maxFrames: number;
  private frameStart = 0;

  public constructor(maxFrames = 300) {
    this.maxFrames = Math.max(30, maxFrames);
    for (let i = 0; i < this.maxFrames; i++) {
      this.frameData.push(new FrameData());
    }
  }

  public beginFrame(): void {
    this.frameStart = performance.now();
    this.frameCounter++;
    this.frameData[this.currentIndex].clear(this.frameCounter, this.frameStart);
  }

  public endFrame(
    drawCalls = 0,
    triangles = 0,
    memoryUsed = 0,
    gpuTime = 0,
    cpuTime = 0
  ): void {
    const f = this.frameData[this.currentIndex];
    f.totalTime = Math.max(0.1, performance.now() - this.frameStart);
    f.drawCalls = drawCalls;
    f.triangles = triangles;
    f.memoryUsed = memoryUsed;
    f.gpuTime = gpuTime;
    f.cpuTime = cpuTime;

    this.currentIndex = (this.currentIndex + 1) % this.maxFrames;
    if (this.filledCount < this.maxFrames) this.filledCount++;
  }

  public addSectionTime(name: string, time: number): void {
    const f = this.frameData[this.currentIndex];
    f.sections.set(name, (f.sections.get(name) ?? 0) + time);
  }

  public getCurrentFrame(): FrameData {
    const idx = (this.currentIndex - 1 + this.maxFrames) % this.maxFrames;
    return this.frameData[idx];
  }

  public getAverageFrameTime(frames = 60): number {
    const count = Math.min(this.filledCount, Math.max(1, frames));
    if (count === 0) return 16.67;
    let sum = 0;
    for (let i = 0; i < count; i++) {
      const idx = (this.currentIndex - 1 - i + this.maxFrames) % this.maxFrames;
      sum += this.frameData[idx].totalTime;
    }
    return sum / count;
  }

  /** محاسبه صدک زمان فریم (مثلاً percentile=99 برای 1% Low) */
  public getPercentileFrameTime(percentile = 99): number {
    if (this.filledCount === 0) return 16.67;
    const times: number[] = [];
    for (let i = 0; i < this.filledCount; i++) {
      const idx = (this.currentIndex - 1 - i + this.maxFrames) % this.maxFrames;
      times.push(this.frameData[idx].totalTime);
    }
    times.sort((a, b) => a - b);
    const rank = Math.min(times.length - 1, Math.max(0, Math.floor((percentile / 100) * times.length)));
    return times[rank];
  }

  public getFrameTimeGraph(limit = 120): number[] {
    const count = Math.min(this.filledCount, limit);
    const out: number[] = new Array(count);
    for (let i = 0; i < count; i++) {
      const idx = (this.currentIndex - count + i + this.maxFrames) % this.maxFrames;
      out[i] = this.frameData[idx].totalTime;
    }
    return out;
  }

  public getSectionBreakdown(): Map<string, number> {
    const current = this.getCurrentFrame();
    return new Map(current.sections);
  }

  public reset(): void {
    this.currentIndex = 0;
    this.filledCount = 0;
    this.frameCounter = 0;
  }

  public dispose(): void {
    this.frameData.length = 0;
  }
}
