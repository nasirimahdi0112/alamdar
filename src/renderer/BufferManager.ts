import { GPU_BUFFER_ALIGNMENT } from '@/config/constants';

/**
 * مدیریت ساخت، تراز ۲۵۶ بایتی، به‌روزرسانی و آزادسازی بافرهای WebGPU
 */
export class BufferManager {
  private readonly device: GPUDevice;
  private readonly managedBuffers: Set<GPUBuffer> = new Set();

  public constructor(device: GPUDevice) {
    this.device = device;
  }

  /**
   * گرد کردن اندازه بافر به مضرب ۲۵۶ بایت مطابق الزامات تراز WebGPU
   */
  public static alignSize(size: number, alignment = GPU_BUFFER_ALIGNMENT): number {
    return Math.ceil(Math.max(size, 4) / alignment) * alignment;
  }

  /** ساخت بافر رأس (Vertex Buffer) و کپی اولیه داده‌ها */
  public createVertexBuffer(
    data: Float32Array,
    usage: number = GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
    label = 'vertex-buffer'
  ): GPUBuffer {
    const byteLength = BufferManager.alignSize(data.byteLength, 4);
    const buffer = this.device.createBuffer({
      label,
      size: byteLength,
      usage,
    });
    this.device.queue.writeBuffer(buffer, 0, data.buffer, data.byteOffset, data.byteLength);
    this.managedBuffers.add(buffer);
    return buffer;
  }

  /** ساخت بافر اندیس (Index Buffer) */
  public createIndexBuffer(data: Uint32Array | Uint16Array, label = 'index-buffer'): GPUBuffer {
    const byteLength = BufferManager.alignSize(data.byteLength, 4);
    const buffer = this.device.createBuffer({
      label,
      size: byteLength,
      usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST,
    });
    this.device.queue.writeBuffer(buffer, 0, data.buffer, data.byteOffset, data.byteLength);
    this.managedBuffers.add(buffer);
    return buffer;
  }

  /** ساخت بافر یونیفرم (Uniform Buffer) با تراز ۲۵۶ بایتی */
  public createUniformBuffer(size: number, label = 'uniform-buffer'): GPUBuffer {
    const alignedSize = BufferManager.alignSize(size, GPU_BUFFER_ALIGNMENT);
    const buffer = this.device.createBuffer({
      label,
      size: alignedSize,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
    this.managedBuffers.add(buffer);
    return buffer;
  }

  /** ساخت بافر ذخیره‌سازی (Storage Buffer) برای انتقال داده‌های فیزیک پارچه به شیدر */
  public createStorageBuffer(size: number, label = 'storage-buffer'): GPUBuffer {
    const alignedSize = BufferManager.alignSize(size, 16);
    const buffer = this.device.createBuffer({
      label,
      size: alignedSize,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    });
    this.managedBuffers.add(buffer);
    return buffer;
  }

  /** به‌روزرسانی داده‌های یک بافر موجود روی GPU */
  public updateBuffer(
    buffer: GPUBuffer,
    data: Float32Array | Uint32Array | Uint16Array,
    offset = 0
  ): void {
    this.device.queue.writeBuffer(buffer, offset, data.buffer, data.byteOffset, data.byteLength);
  }

  /** آزادسازی کامل تمام بافرهای ایجادشده برای جلوگیری از نشت حافظه */
  public dispose(): void {
    for (const buffer of this.managedBuffers) {
      buffer.destroy();
    }
    this.managedBuffers.clear();
  }
}
