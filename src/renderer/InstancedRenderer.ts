import CROWD_CONFIG from '@/config/crowdConfig';
import type { CrowdRenderBatch } from '@/crowd/types';
import { Mat4 } from '@/math/Mat4';
import { Vec3 } from '@/math/Vec3';
import crowdFragWgsl from './shaders/crowd.frag.wgsl';
import crowdShadowVertWgsl from './shaders/crowd_shadow.vert.wgsl';
import crowdVertWgsl from './shaders/crowd.vert.wgsl';
import impostorFragWgsl from './shaders/impostor.frag.wgsl';
import impostorVertWgsl from './shaders/impostor.vert.wgsl';

/** مش بسته‌بندی‌شده Interleaved (9 float = 36 بایت برای هر رأس: pos3, norm3, uv2, partTag1) */
export interface CrowdLodGeometry {
  readonly vertices: Float32Array;
  readonly indices: Uint32Array;
  readonly indexCount: number;
}

interface GpuLodMesh {
  readonly vb: GPUBuffer;
  readonly ib: GPUBuffer;
  readonly indexCount: number;
}

/**
 * سازنده هندسه‌های پروسیجرال ۳ سطح LOD (مدل کامل مفصلی، مدل متوسط و مدل ساده) برای استفاده مشترک WebGPU و WebGL2
 */
export function buildCrowdLodMeshes(): { lod0: CrowdLodGeometry; lod1: CrowdLodGeometry; lod2: CrowdLodGeometry } {
  const buildBox = (
    verts: number[],
    idxs: number[],
    cx: number, cy: number, cz: number,
    hx: number, hy: number, hz: number,
    partTag: number
  ): void => {
    const faces: ReadonlyArray<{ n: [number, number, number]; c: ReadonlyArray<[number, number, number]> }> = [
      { n: [0, 0, 1], c: [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]] },
      { n: [0, 0, -1], c: [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]] },
      { n: [1, 0, 0], c: [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]] },
      { n: [-1, 0, 0], c: [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]] },
      { n: [0, 1, 0], c: [[-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]] },
      { n: [0, -1, 0], c: [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]] },
    ];
    const uvs: ReadonlyArray<[number, number]> = [[0, 1], [1, 1], [1, 0], [0, 0]];
    for (let f = 0; f < faces.length; f++) {
      const base = verts.length / 9;
      const face = faces[f];
      for (let v = 0; v < 4; v++) {
        const pt = face.c[v];
        verts.push(
          cx + pt[0], cy + pt[1], cz + pt[2],
          face.n[0], face.n[1], face.n[2],
          uvs[v][0], uvs[v][1],
          partTag
        );
      }
      idxs.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  };

  // LOD0 (<۳۰ متر): مدل انسانی کامل با تفکیک سر، مو/روسری، بالاتنه، لگن، دو بازو، دو ساعد و دو پا
  const v0: number[] = []; const i0: number[] = [];
  buildBox(v0, i0, 0, 1.15, 0, 0.21, 0.28, 0.12, 0); // تنه
  buildBox(v0, i0, 0, 0.84, 0, 0.19, 0.10, 0.11, 0); // لگن
  buildBox(v0, i0, 0, 1.56, 0.01, 0.11, 0.12, 0.11, 1); // سر
  buildBox(v0, i0, 0, 1.64, -0.01, 0.12, 0.06, 0.12, 2); // مو / پوشش سر
  buildBox(v0, i0, -0.28, 1.24, 0, 0.065, 0.16, 0.065, 3); // بازو چپ
  buildBox(v0, i0, -0.29, 0.94, 0.02, 0.055, 0.15, 0.055, 3); // ساعد چپ
  buildBox(v0, i0, 0.28, 1.24, 0, 0.065, 0.16, 0.065, 4); // بازو راست
  buildBox(v0, i0, 0.29, 0.94, 0.02, 0.055, 0.15, 0.055, 4); // ساعد راست
  buildBox(v0, i0, -0.10, 0.42, 0, 0.075, 0.42, 0.075, 5); // پای چپ
  buildBox(v0, i0, 0.10, 0.42, 0, 0.075, 0.42, 0.075, 6); // پای راست

  // LOD1 (۳۰ تا ۸۰ متر): مدل متوسط ۵ بخشی با حفظ انیمیشن دست‌ها و پاها
  const v1: number[] = []; const i1: number[] = [];
  buildBox(v1, i1, 0, 1.10, 0, 0.21, 0.34, 0.12, 0); // تنه یکپارچه
  buildBox(v1, i1, 0, 1.58, 0, 0.115, 0.13, 0.115, 1); // سر
  buildBox(v1, i1, -0.28, 1.12, 0, 0.06, 0.28, 0.06, 3); // دست چپ
  buildBox(v1, i1, 0.28, 1.12, 0, 0.06, 0.28, 0.06, 4); // دست راست
  buildBox(v1, i1, -0.10, 0.39, 0, 0.08, 0.39, 0.08, 5); // پای چپ
  buildBox(v1, i1, 0.10, 0.39, 0, 0.08, 0.39, 0.08, 6); // پای راست

  // LOD2 (۸۰ تا ۱۵۰ متر): سیلوت سبک ۳ بخشی بسیار سریع برای هزاران نفر
  const v2: number[] = []; const i2: number[] = [];
  buildBox(v2, i2, 0, 1.05, 0, 0.23, 0.40, 0.13, 0); // بدنه
  buildBox(v2, i2, 0, 1.58, 0, 0.11, 0.13, 0.11, 1); // سر
  buildBox(v2, i2, 0, 0.36, 0, 0.17, 0.36, 0.11, 5); // پایین‌تنه

  return {
    lod0: { vertices: new Float32Array(v0), indices: new Uint32Array(i0), indexCount: i0.length },
    lod1: { vertices: new Float32Array(v1), indices: new Uint32Array(i1), indexCount: i1.length },
    lod2: { vertices: new Float32Array(v2), indices: new Uint32Array(i2), indexCount: i2.length },
  };
}

/**
 * رندرر GPU Instanced اختصاصی WebGPU برای ۱۰,۰۰۰+ نفر با LOD0/1/2، بیلبوردهای Impostor و پاس سایه نزدیک
 */
export class InstancedRenderer {
  public readonly maxInstances: number;

  private readonly device: GPUDevice;
  private readonly globalBindGroupLayout: GPUBindGroupLayout;
  private readonly colorFormat: GPUTextureFormat;
  private readonly sampleCount: number;

  private crowdPipeline: GPURenderPipeline | null = null;
  private shadowPipeline: GPURenderPipeline | null = null;
  private impostorPipeline: GPURenderPipeline | null = null;

  private lod0Mesh: GpuLodMesh | null = null;
  private lod1Mesh: GpuLodMesh | null = null;
  private lod2Mesh: GpuLodMesh | null = null;
  private quadVb: GPUBuffer | null = null;
  private quadIb: GPUBuffer | null = null;

  private lod0InstBuf: GPUBuffer | null = null;
  private lod1InstBuf: GPUBuffer | null = null;
  private lod2InstBuf: GPUBuffer | null = null;
  private shadowInstBuf: GPUBuffer | null = null;
  private impostorInstBuf: GPUBuffer | null = null;

  private shadowDepthTex: GPUTexture | null = null;
  private shadowLightUbo: GPUBuffer | null = null;
  private shadowBindGroup: GPUBindGroup | null = null;

  private impostorBindGroupLayout: GPUBindGroupLayout | null = null;
  private impostorBindGroup: GPUBindGroup | null = null;
  private impostorTex: GPUTexture | null = null;
  private impostorSampler: GPUSampler | null = null;
  private impostorUploaded = false;

  private readonly shadowMatrixBuf = new Float32Array(16);

  public constructor(
    device: GPUDevice,
    globalBindGroupLayout: GPUBindGroupLayout,
    colorFormat: GPUTextureFormat,
    sampleCount = 4,
    maxInstances: number = CROWD_CONFIG.RENDERING.MAX_VISIBLE
  ) {
    this.device = device;
    this.globalBindGroupLayout = globalBindGroupLayout;
    this.colorFormat = colorFormat;
    this.sampleCount = sampleCount;
    this.maxInstances = maxInstances;
  }

  /** ایجاد مش‌های LOD، بافرهای Instance (۱۲۰ بایتی) و پایپ‌لاین‌های رندر، سایه و Impostor */
  public async init(): Promise<void> {
    const geoms = buildCrowdLodMeshes();
    this.lod0Mesh = this.uploadLodMesh(geoms.lod0, 'crowd-lod0');
    this.lod1Mesh = this.uploadLodMesh(geoms.lod1, 'crowd-lod1');
    this.lod2Mesh = this.uploadLodMesh(geoms.lod2, 'crowd-lod2');

    // مربع واحد بیلبورد Impostor
    const quadVerts = new Float32Array([
      -0.5, 0, 0, 1,
      0.5, 0, 1, 1,
      0.5, 1, 1, 0,
      -0.5, 1, 0, 0,
    ]);
    const quadIdxs = new Uint32Array([0, 1, 2, 0, 2, 3]);
    this.quadVb = this.createBuffer(quadVerts, GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST, 'crowd-quad-vb');
    this.quadIb = this.createBuffer(quadIdxs, GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST, 'crowd-quad-ib');

    // بافرهای پویای Instance با اندازه دقیق ۱۲۰ بایت به ازای هر نمونه
    const maxBytes = this.maxInstances * 120;
    this.lod0InstBuf = this.device.createBuffer({ label: 'crowd-lod0-inst', size: maxBytes, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
    this.lod1InstBuf = this.device.createBuffer({ label: 'crowd-lod1-inst', size: maxBytes, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
    this.lod2InstBuf = this.device.createBuffer({ label: 'crowd-lod2-inst', size: maxBytes, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
    this.shadowInstBuf = this.device.createBuffer({ label: 'crowd-shadow-inst', size: Math.min(2000, this.maxInstances) * 120, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
    this.impostorInstBuf = this.device.createBuffer({ label: 'crowd-imp-inst', size: this.maxInstances * 48, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });

    const vertexBuffers: GPUVertexBufferLayout[] = [
      {
        arrayStride: 36,
        stepMode: 'vertex',
        attributes: [
          { shaderLocation: 0, offset: 0, format: 'float32x3' },
          { shaderLocation: 1, offset: 12, format: 'float32x3' },
          { shaderLocation: 2, offset: 24, format: 'float32x2' },
          { shaderLocation: 3, offset: 32, format: 'float32' },
        ],
      },
      {
        arrayStride: 120,
        stepMode: 'instance',
        attributes: [
          { shaderLocation: 4, offset: 0, format: 'float32x4' },
          { shaderLocation: 5, offset: 16, format: 'float32x4' },
          { shaderLocation: 6, offset: 32, format: 'float32x4' },
          { shaderLocation: 7, offset: 48, format: 'float32x4' },
          { shaderLocation: 8, offset: 64, format: 'float32x4' },
          { shaderLocation: 9, offset: 80, format: 'float32x4' },
          { shaderLocation: 10, offset: 96, format: 'float32x3' },
          { shaderLocation: 11, offset: 108, format: 'float32x3' },
        ],
      },
    ];

    const crowdLayout = this.device.createPipelineLayout({ bindGroupLayouts: [this.globalBindGroupLayout] });
    this.crowdPipeline = this.device.createRenderPipeline({
      label: 'crowd-instanced-pipeline',
      layout: crowdLayout,
      vertex: {
        module: this.device.createShaderModule({ code: crowdVertWgsl }),
        entryPoint: 'main',
        buffers: vertexBuffers,
      },
      fragment: {
        module: this.device.createShaderModule({ code: crowdFragWgsl }),
        entryPoint: 'main',
        targets: [{ format: this.colorFormat }],
      },
      primitive: { topology: 'triangle-list', cullMode: 'back' },
      depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' },
      multisample: { count: this.sampleCount },
    });

    // پایپ‌لاین پاس عمق سایه برای افراد نزدیک (<۵۰ متر)
    const shadowBgl = this.device.createBindGroupLayout({
      entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX, buffer: { type: 'uniform' } }],
    });
    this.shadowLightUbo = this.device.createBuffer({ label: 'crowd-shadow-ubo', size: 64, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    this.shadowBindGroup = this.device.createBindGroup({ layout: shadowBgl, entries: [{ binding: 0, resource: { buffer: this.shadowLightUbo } }] });
    this.shadowDepthTex = this.device.createTexture({
      label: 'crowd-shadow-map',
      size: { width: 1024, height: 1024 },
      format: 'depth24plus',
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    });
    this.shadowPipeline = this.device.createRenderPipeline({
      label: 'crowd-shadow-pipeline',
      layout: this.device.createPipelineLayout({ bindGroupLayouts: [shadowBgl] }),
      vertex: {
        module: this.device.createShaderModule({ code: crowdShadowVertWgsl }),
        entryPoint: 'main',
        buffers: vertexBuffers,
      },
      primitive: { topology: 'triangle-list', cullMode: 'back' },
      depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' },
    });

    // پایپ‌لاین بیلبوردهای Impostor برای افراد دورتر از ۱۵۰ متر
    this.impostorBindGroupLayout = this.device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.FRAGMENT, sampler: { type: 'filtering' } },
        { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
      ],
    });
    this.impostorSampler = this.device.createSampler({ magFilter: 'linear', minFilter: 'linear' });
    this.impostorPipeline = this.device.createRenderPipeline({
      label: 'crowd-impostor-pipeline',
      layout: this.device.createPipelineLayout({ bindGroupLayouts: [this.globalBindGroupLayout, this.impostorBindGroupLayout] }),
      vertex: {
        module: this.device.createShaderModule({ code: impostorVertWgsl }),
        entryPoint: 'main',
        buffers: [
          {
            arrayStride: 16,
            stepMode: 'vertex',
            attributes: [
              { shaderLocation: 0, offset: 0, format: 'float32x2' },
              { shaderLocation: 1, offset: 8, format: 'float32x2' },
            ],
          },
          {
            arrayStride: 48,
            stepMode: 'instance',
            attributes: [
              { shaderLocation: 2, offset: 0, format: 'float32x3' },
              { shaderLocation: 3, offset: 12, format: 'float32x2' },
              { shaderLocation: 4, offset: 20, format: 'float32x4' },
              { shaderLocation: 5, offset: 36, format: 'float32x3' },
            ],
          },
        ],
      },
      fragment: {
        module: this.device.createShaderModule({ code: impostorFragWgsl }),
        entryPoint: 'main',
        targets: [{ format: this.colorFormat }],
      },
      primitive: { topology: 'triangle-list', cullMode: 'none' },
      depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' },
      multisample: { count: this.sampleCount },
    });
  }

  /** پاس عمق سایه فقط برای افراد نزدیک‌تر از ۵۰ متر */
  public renderShadowPass(encoder: GPUCommandEncoder, batch: CrowdRenderBatch, lightDir: Vec3): void {
    if (!this.shadowPipeline || !this.shadowDepthTex || !this.shadowBindGroup || !this.shadowLightUbo || !this.shadowInstBuf || !this.lod1Mesh) {
      return;
    }
    const count = Math.min(batch.shadowCount, 2000);
    if (count <= 0) return;

    const lPos = lightDir.clone().normalize().scale(42);
    const lView = Mat4.lookAt(lPos, new Vec3(0, 0, 0), Vec3.up());
    const lProj = Mat4.perspective(Math.PI * 0.35, 1, 5, 120, true);
    this.shadowMatrixBuf.set(lProj.multiply(lView).toArray());
    this.device.queue.writeBuffer(this.shadowLightUbo, 0, this.shadowMatrixBuf);
    this.device.queue.writeBuffer(this.shadowInstBuf, 0, batch.shadowData.subarray(0, count * 30));

    const pass = encoder.beginRenderPass({
      colorAttachments: [],
      depthStencilAttachment: {
        view: this.shadowDepthTex.createView(),
        depthClearValue: 1.0,
        depthLoadOp: 'clear',
        depthStoreOp: 'store',
      },
    });
    pass.setPipeline(this.shadowPipeline);
    pass.setBindGroup(0, this.shadowBindGroup);
    pass.setVertexBuffer(0, this.lod1Mesh.vb);
    pass.setVertexBuffer(1, this.shadowInstBuf);
    pass.setIndexBuffer(this.lod1Mesh.ib, 'uint32');
    pass.drawIndexed(this.lod1Mesh.indexCount, count);
    pass.end();
  }

  /** رندر تمام دسته‌های LOD0، LOD1، LOD2 و Impostors در پاس اصلی صحنه */
  public renderMainPass(pass: GPURenderPassEncoder, globalBindGroup: GPUBindGroup, batch: CrowdRenderBatch): void {
    if (!this.crowdPipeline) return;

    if (!this.impostorUploaded && batch.impostorAtlas && this.impostorBindGroupLayout && this.impostorSampler) {
      this.uploadImpostorAtlas(batch.impostorAtlas);
    }

    pass.setPipeline(this.crowdPipeline);
    pass.setBindGroup(0, globalBindGroup);

    this.drawLod(pass, this.lod0Mesh, this.lod0InstBuf, batch.lod0Data, batch.lod0Count);
    this.drawLod(pass, this.lod1Mesh, this.lod1InstBuf, batch.lod1Data, batch.lod1Count);
    this.drawLod(pass, this.lod2Mesh, this.lod2InstBuf, batch.lod2Data, batch.lod2Count);

    // رندر بیلبوردهای Impostor برای افراد ۱۵۰ تا ۳۰۰ متر
    if (
      batch.impostorCount > 0 &&
      this.impostorPipeline &&
      this.impostorBindGroup &&
      this.quadVb &&
      this.quadIb &&
      this.impostorInstBuf
    ) {
      const count = Math.min(batch.impostorCount, this.maxInstances);
      this.device.queue.writeBuffer(this.impostorInstBuf, 0, batch.impostorData.subarray(0, count * 12));
      pass.setPipeline(this.impostorPipeline);
      pass.setBindGroup(0, globalBindGroup);
      pass.setBindGroup(1, this.impostorBindGroup);
      pass.setVertexBuffer(0, this.quadVb);
      pass.setVertexBuffer(1, this.impostorInstBuf);
      pass.setIndexBuffer(this.quadIb, 'uint32');
      pass.drawIndexed(6, count);
    }
  }

  private drawLod(
    pass: GPURenderPassEncoder,
    mesh: GpuLodMesh | null,
    instBuf: GPUBuffer | null,
    data: Float32Array,
    rawCount: number
  ): void {
    const count = Math.min(rawCount, this.maxInstances);
    if (!mesh || !instBuf || count <= 0) return;
    this.device.queue.writeBuffer(instBuf, 0, data.subarray(0, count * 30));
    pass.setVertexBuffer(0, mesh.vb);
    pass.setVertexBuffer(1, instBuf);
    pass.setIndexBuffer(mesh.ib, 'uint32');
    pass.drawIndexed(mesh.indexCount, count);
  }

  private uploadLodMesh(geom: CrowdLodGeometry, label: string): GpuLodMesh {
    return {
      vb: this.createBuffer(geom.vertices, GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST, `${label}-vb`),
      ib: this.createBuffer(geom.indices, GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST, `${label}-ib`),
      indexCount: geom.indexCount,
    };
  }

  private createBuffer(data: Float32Array | Uint32Array, usage: number, label: string): GPUBuffer {
    const alignedSize = Math.ceil(Math.max(4, data.byteLength) / 4) * 4;
    const buf = this.device.createBuffer({ label, size: alignedSize, usage });
    this.device.queue.writeBuffer(buf, 0, data);
    return buf;
  }

  private uploadImpostorAtlas(canvas: HTMLCanvasElement): void {
    if (!this.impostorBindGroupLayout || !this.impostorSampler) return;
    this.impostorTex?.destroy();
    this.impostorTex = this.device.createTexture({
      label: 'crowd-impostor-atlas',
      size: { width: canvas.width, height: canvas.height },
      format: 'rgba8unorm',
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT,
    });
    this.device.queue.copyExternalImageToTexture(
      { source: canvas },
      { texture: this.impostorTex },
      { width: canvas.width, height: canvas.height }
    );
    this.impostorBindGroup = this.device.createBindGroup({
      layout: this.impostorBindGroupLayout,
      entries: [
        { binding: 0, resource: this.impostorSampler },
        { binding: 1, resource: this.impostorTex.createView() },
      ],
    });
    this.impostorUploaded = true;
  }

  public dispose(): void {
    this.lod0Mesh?.vb.destroy(); this.lod0Mesh?.ib.destroy();
    this.lod1Mesh?.vb.destroy(); this.lod1Mesh?.ib.destroy();
    this.lod2Mesh?.vb.destroy(); this.lod2Mesh?.ib.destroy();
    this.quadVb?.destroy(); this.quadIb?.destroy();
    this.lod0InstBuf?.destroy(); this.lod1InstBuf?.destroy(); this.lod2InstBuf?.destroy();
    this.shadowInstBuf?.destroy(); this.impostorInstBuf?.destroy();
    this.shadowDepthTex?.destroy(); this.shadowLightUbo?.destroy();
    this.impostorTex?.destroy();
    this.impostorUploaded = false;
  }
}
