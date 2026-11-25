import { MSAA_SAMPLE_COUNT } from '@/config/constants';

/**
 * مجموعه چیدمان‌های BindGroup مشترک بین تمام پایپ‌لاین‌های WebGPU (شامل ۱۶ منبع نور شبانه)
 */
export interface PipelineLayouts {
  readonly globalLayout: GPUBindGroupLayout;
  readonly materialLayout: GPUBindGroupLayout;
  readonly clothStorageLayout: GPUBindGroupLayout;
}

/**
 * سازنده پایپ‌لاین‌های رندر WebGPU برای آسمان، زمین، خیابان، ساختمان‌ها، چراغ‌های Instanced و پرچم
 */
export class Pipeline {
  private readonly device: GPUDevice;
  private readonly format: GPUTextureFormat;

  public constructor(device: GPUDevice, format: GPUTextureFormat) {
    this.device = device;
    this.format = format;
  }

  /** ساخت چیدمان‌های BindGroup استاندارد شامل بافر ۱۶ نور فعال در @group(0) @binding(2) */
  public createSharedLayouts(): PipelineLayouts {
    const globalLayout = this.device.createBindGroupLayout({
      label: 'global-bind-group-layout',
      entries: [
        {
          binding: 0,
          visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
          buffer: { type: 'uniform' },
        },
        {
          binding: 1,
          visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
          buffer: { type: 'uniform' },
        },
        {
          binding: 2,
          visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
          buffer: { type: 'uniform' },
        },
      ],
    });

    const materialLayout = this.device.createBindGroupLayout({
      label: 'material-bind-group-layout',
      entries: [
        {
          binding: 0,
          visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
          buffer: { type: 'uniform' },
        },
        {
          binding: 1,
          visibility: GPUShaderStage.FRAGMENT,
          sampler: { type: 'filtering' },
        },
        {
          binding: 2,
          visibility: GPUShaderStage.FRAGMENT,
          texture: { sampleType: 'float' },
        },
      ],
    });

    const clothStorageLayout = this.device.createBindGroupLayout({
      label: 'cloth-storage-bind-group-layout',
      entries: [
        {
          binding: 0,
          visibility: GPUShaderStage.VERTEX,
          buffer: { type: 'read-only-storage' },
        },
      ],
    });

    return { globalLayout, materialLayout, clothStorageLayout };
  }

  /** ساخت پایپ‌لاین آسمان شب */
  public createSkyPipeline(
    vertexModule: GPUShaderModule,
    fragmentModule: GPUShaderModule,
    layouts: PipelineLayouts
  ): GPURenderPipeline {
    return this.device.createRenderPipeline({
      label: 'sky-pipeline',
      layout: this.device.createPipelineLayout({ bindGroupLayouts: [layouts.globalLayout] }),
      vertex: {
        module: vertexModule,
        entryPoint: 'main',
        buffers: [{ arrayStride: 12, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }] }],
      },
      fragment: { module: fragmentModule, entryPoint: 'main', targets: [{ format: this.format }] },
      primitive: { topology: 'triangle-list', cullMode: 'none' },
      depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'less-equal' },
      multisample: { count: MSAA_SAMPLE_COUNT },
    });
  }

  /** ساخت پایپ‌لاین زمین، میله پرچم و خیابان‌های آسفالت/پیاده‌رو */
  public createGroundPipeline(
    vertexModule: GPUShaderModule,
    fragmentModule: GPUShaderModule,
    layouts: PipelineLayouts,
    label = 'ground-pipeline'
  ): GPURenderPipeline {
    return this.device.createRenderPipeline({
      label,
      layout: this.device.createPipelineLayout({
        bindGroupLayouts: [layouts.globalLayout, layouts.materialLayout],
      }),
      vertex: {
        module: vertexModule,
        entryPoint: 'main',
        buffers: [
          { arrayStride: 12, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }] },
          { arrayStride: 12, attributes: [{ shaderLocation: 1, offset: 0, format: 'float32x3' }] },
          { arrayStride: 8, attributes: [{ shaderLocation: 2, offset: 0, format: 'float32x2' }] },
        ],
      },
      fragment: { module: fragmentModule, entryPoint: 'main', targets: [{ format: this.format }] },
      primitive: { topology: 'triangle-list', cullMode: 'none' },
      depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' },
      multisample: { count: MSAA_SAMPLE_COUNT },
    });
  }

  /** ساخت پایپ‌لاین ساختمان‌های شهری و پنجره‌های روشن (دارای ویژگی weight برای انکودینگ رنگ پنجره) */
  public createBuildingPipeline(
    vertexModule: GPUShaderModule,
    fragmentModule: GPUShaderModule,
    layouts: PipelineLayouts
  ): GPURenderPipeline {
    return this.device.createRenderPipeline({
      label: 'building-pipeline',
      layout: this.device.createPipelineLayout({
        bindGroupLayouts: [layouts.globalLayout, layouts.materialLayout],
      }),
      vertex: {
        module: vertexModule,
        entryPoint: 'main',
        buffers: [
          { arrayStride: 12, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }] },
          { arrayStride: 12, attributes: [{ shaderLocation: 1, offset: 0, format: 'float32x3' }] },
          { arrayStride: 8, attributes: [{ shaderLocation: 2, offset: 0, format: 'float32x2' }] },
          { arrayStride: 4, attributes: [{ shaderLocation: 3, offset: 0, format: 'float32' }] },
        ],
      },
      fragment: { module: fragmentModule, entryPoint: 'main', targets: [{ format: this.format }] },
      primitive: { topology: 'triangle-list', cullMode: 'back', frontFace: 'ccw' },
      depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' },
      multisample: { count: MSAA_SAMPLE_COUNT },
    });
  }

  /** ساخت پایپ‌لاین Instanced برای چراغ‌های خیابان و مبلمان شهری */
  public createLampInstancedPipeline(
    vertexModule: GPUShaderModule,
    fragmentModule: GPUShaderModule,
    layouts: PipelineLayouts
  ): GPURenderPipeline {
    return this.device.createRenderPipeline({
      label: 'lamp-instanced-pipeline',
      layout: this.device.createPipelineLayout({
        bindGroupLayouts: [layouts.globalLayout, layouts.materialLayout],
      }),
      vertex: {
        module: vertexModule,
        entryPoint: 'main',
        buffers: [
          { arrayStride: 12, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }] },
          { arrayStride: 12, attributes: [{ shaderLocation: 1, offset: 0, format: 'float32x3' }] },
          { arrayStride: 8, attributes: [{ shaderLocation: 2, offset: 0, format: 'float32x2' }] },
          { arrayStride: 4, attributes: [{ shaderLocation: 3, offset: 0, format: 'float32' }] },
          {
            arrayStride: 32,
            stepMode: 'instance',
            attributes: [
              { shaderLocation: 4, offset: 0, format: 'float32x4' },
              { shaderLocation: 5, offset: 16, format: 'float32x4' },
            ],
          },
        ],
      },
      fragment: { module: fragmentModule, entryPoint: 'main', targets: [{ format: this.format }] },
      primitive: { topology: 'triangle-list', cullMode: 'none' },
      depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' },
      multisample: { count: MSAA_SAMPLE_COUNT },
    });
  }

  /** ساخت پایپ‌لاین پرچم ایران با Alpha Blending و Storage Buffer فیزیک پارچه */
  public createFlagPipeline(
    vertexModule: GPUShaderModule,
    fragmentModule: GPUShaderModule,
    layouts: PipelineLayouts
  ): GPURenderPipeline {
    return this.device.createRenderPipeline({
      label: 'flag-pipeline',
      layout: this.device.createPipelineLayout({
        bindGroupLayouts: [layouts.globalLayout, layouts.materialLayout, layouts.clothStorageLayout],
      }),
      vertex: {
        module: vertexModule,
        entryPoint: 'main',
        buffers: [
          { arrayStride: 12, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }] },
          { arrayStride: 12, attributes: [{ shaderLocation: 1, offset: 0, format: 'float32x3' }] },
          { arrayStride: 8, attributes: [{ shaderLocation: 2, offset: 0, format: 'float32x2' }] },
          { arrayStride: 4, attributes: [{ shaderLocation: 3, offset: 0, format: 'float32' }] },
        ],
      },
      fragment: {
        module: fragmentModule,
        entryPoint: 'main',
        targets: [
          {
            format: this.format,
            blend: {
              color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha', operation: 'add' },
              alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
            },
          },
        ],
      },
      primitive: { topology: 'triangle-list', cullMode: 'none' },
      depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' },
      multisample: { count: MSAA_SAMPLE_COUNT },
    });
  }
}
