/**
 * ساختار مرکزی آمار لحظه‌ای عملکرد بازی برای HUD، هشدارها، کنسول دیباگ و بنچمارک
 */
export class PerformanceStats {
  public fps = 60;
  public frameTime = 16.67;
  public drawCalls = 0;
  public triangles = 0;
  public vertices = 0;
  public textures = 0;
  public buffers = 0;
  public memoryUsed = 0;
  public memoryTotal = 512;
  public textureMemoryMB = 0;
  public cpuUsage = 0;
  public gpuUsage = 0;
  public activeEntities = 0;
  public visibleEntities = 0;
  public activeParticles = 0;
  public maxParticles = 50000;
  public activeLights = 0;
  public audioChannels = 0;
  public maxAudioChannels = 32;
  public networkLatency = 0;

  public update(partial: Partial<PerformanceStats>): void {
    if (partial.fps !== undefined) this.fps = partial.fps;
    if (partial.frameTime !== undefined) this.frameTime = partial.frameTime;
    if (partial.drawCalls !== undefined) this.drawCalls = partial.drawCalls;
    if (partial.triangles !== undefined) this.triangles = partial.triangles;
    if (partial.vertices !== undefined) this.vertices = partial.vertices;
    if (partial.textures !== undefined) this.textures = partial.textures;
    if (partial.buffers !== undefined) this.buffers = partial.buffers;
    if (partial.memoryUsed !== undefined) this.memoryUsed = partial.memoryUsed;
    if (partial.memoryTotal !== undefined) this.memoryTotal = partial.memoryTotal;
    if (partial.textureMemoryMB !== undefined) this.textureMemoryMB = partial.textureMemoryMB;
    if (partial.cpuUsage !== undefined) this.cpuUsage = partial.cpuUsage;
    if (partial.gpuUsage !== undefined) this.gpuUsage = partial.gpuUsage;
    if (partial.activeEntities !== undefined) this.activeEntities = partial.activeEntities;
    if (partial.visibleEntities !== undefined) this.visibleEntities = partial.visibleEntities;
    if (partial.activeParticles !== undefined) this.activeParticles = partial.activeParticles;
    if (partial.maxParticles !== undefined) this.maxParticles = partial.maxParticles;
    if (partial.activeLights !== undefined) this.activeLights = partial.activeLights;
    if (partial.audioChannels !== undefined) this.audioChannels = partial.audioChannels;
    if (partial.maxAudioChannels !== undefined) this.maxAudioChannels = partial.maxAudioChannels;
    if (partial.networkLatency !== undefined) this.networkLatency = partial.networkLatency;
  }

  public getFPS(): number { return this.fps; }
  public getFrameTime(): number { return this.frameTime; }
  public getDrawCalls(): number { return this.drawCalls; }
  public getTriangleCount(): number { return this.triangles; }
  public getMemoryUsed(): number { return this.memoryUsed; }

  public getFormattedStats(): string {
    const triK = this.triangles >= 1000 ? `${(this.triangles / 1000).toFixed(1)}K` : String(this.triangles);
    return [
      `FPS: ${Math.round(this.fps)} (${this.frameTime.toFixed(1)}ms)`,
      `Draw Calls: ${this.drawCalls}`,
      `Triangles: ${triK}`,
      `Memory: ${Math.round(this.memoryUsed)}MB / ${Math.round(this.memoryTotal)}MB`,
      `CPU: ${Math.round(this.cpuUsage)}%`,
      `GPU: ${Math.round(this.gpuUsage)}%`,
      `Entities: ${this.visibleEntities} / ${this.activeEntities}`,
      `Particles: ${this.activeParticles} / ${this.maxParticles}`,
    ].join('\n');
  }

  public toJSON(): Record<string, number> {
    return {
      fps: Math.round(this.fps * 10) / 10,
      frameTime: Math.round(this.frameTime * 100) / 100,
      drawCalls: this.drawCalls,
      triangles: this.triangles,
      vertices: this.vertices,
      textures: this.textures,
      buffers: this.buffers,
      memoryUsed: Math.round(this.memoryUsed * 10) / 10,
      memoryTotal: Math.round(this.memoryTotal * 10) / 10,
      cpuUsage: Math.round(this.cpuUsage),
      gpuUsage: Math.round(this.gpuUsage),
      activeEntities: this.activeEntities,
      visibleEntities: this.visibleEntities,
      activeParticles: this.activeParticles,
      activeLights: this.activeLights,
      audioChannels: this.audioChannels,
    };
  }

  public dispose(): void {
    // داده ساده بدون مرجع خارجی
  }
}
