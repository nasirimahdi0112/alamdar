import type { Camera } from '@/renderer/Camera';

/**
 * ابزار دیباگ دوربین: خواندن مختصات دقیق، زاویه نگاه، FOV و جابه‌جایی سریع دوربین پرواز آزاد
 */
export class DebugCamera {
  private camera: Camera | null = null;

  public bind(camera: Camera): void {
    this.camera = camera;
  }

  public getTelemetryLine(): string {
    if (!this.camera) return 'دوربین متصل نیست';
    const p = this.camera.position;
    return `دوربین [${this.camera.mode}] · (${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}) · FOV ${Math.round(this.camera.fov)}°`;
  }

  public toggleFreeCam(): string {
    if (!this.camera) return 'دوربین در دسترس نیست.';
    const next = this.camera.toggleMode();
    return `حالت دوربین به ${next} تغییر یافت.`;
  }

  public dispose(): void {
    this.camera = null;
  }
}
