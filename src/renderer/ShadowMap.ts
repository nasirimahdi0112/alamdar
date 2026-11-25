import { Mat4 } from '@/math/Mat4';
import { Vec3 } from '@/math/Vec3';

/**
 * نقشه سایه جهت‌دار (Shadow Map) با وضوح ۲۰۴۸×۲۰۴۸ برای نور ماه و پشتیبانی از فیلتر نرم PCF و Cascade
 */
export class ShadowMap {
  public readonly resolution: number;
  public readonly cascadeSplits: readonly number[] = [35, 110, 260];

  private depthTexture: GPUTexture | null = null;
  private depthView: GPUTextureView | null = null;
  private lightSpaceMatrix: Float32Array = new Float32Array(16);
  private readonly tempEye: Vec3 = new Vec3();
  private readonly tempTarget: Vec3 = new Vec3();
  private readonly tempUp: Vec3 = new Vec3(0, 1, 0);

  public constructor(resolution = 2048) {
    this.resolution = resolution;
    this.lightSpaceMatrix.set(Mat4.identity().toArray());
  }

  /** ایجاد تکسچر عمق ۲۰۴۸×۲۰۴۸ روی دستگاه WebGPU */
  public init(device: GPUDevice): void {
    this.dispose();
    this.depthTexture = device.createTexture({
      label: 'moon-shadow-map-2048',
      size: [this.resolution, this.resolution, 1],
      format: 'depth32float',
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    });
    this.depthView = this.depthTexture.createView({ label: 'moon-shadow-view' });
  }

  /** به‌روزرسانی ماتریس دید-تصویر نور ماه حول موقعیت فعلی بازیکن (Cascade اول) */
  public updateLightMatrix(focusPoint: Vec3, moonDirection: Vec3, orthoExtent = 55): Float32Array {
    this.tempTarget.copy(focusPoint);
    this.tempTarget.y = 0;
    this.tempEye.copy(this.tempTarget).addScaled(moonDirection, 90);

    const view = Mat4.lookAt(this.tempEye, this.tempTarget, this.tempUp);
    const proj = ShadowMap.createOrthographic(
      -orthoExtent,
      orthoExtent,
      -orthoExtent,
      orthoExtent,
      1.0,
      220.0
    );
    const combined = proj.multiply(view);
    this.lightSpaceMatrix.set(combined.toArray());
    return this.lightSpaceMatrix;
  }

  public getDepthView(): GPUTextureView | null {
    return this.depthView;
  }

  public getLightSpaceMatrix(): Float32Array {
    return this.lightSpaceMatrix;
  }

  /** ساخت ماتریس تصویر متعامد (Orthographic) با بازه عمق [0, 1] برای WebGPU */
  private static createOrthographic(
    left: number,
    right: number,
    bottom: number,
    top: number,
    near: number,
    far: number
  ): Mat4 {
    const m = Mat4.identity();
    const e = m.data;
    const lr = 1 / (left - right);
    const bt = 1 / (bottom - top);
    const nf = 1 / (near - far);

    e[0] = -2 * lr;
    e[5] = -2 * bt;
    e[10] = nf;
    e[12] = (left + right) * lr;
    e[13] = (top + bottom) * bt;
    e[14] = near * nf;
    e[15] = 1;
    return m;
  }

  public dispose(): void {
    this.depthTexture?.destroy();
    this.depthTexture = null;
    this.depthView = null;
  }
}
