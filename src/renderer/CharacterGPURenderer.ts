import type { CharacterRenderBatch, CharacterType, SkinnedMeshData } from '@/character/types';
import { MSAA_SAMPLE_COUNT } from '@/config/constants';
import { Mat4 } from '@/math/Mat4';
import { Vec3 } from '@/math/Vec3';
import type { BufferManager } from './BufferManager';
import type { PipelineLayouts } from './Pipeline';
import type { ShaderModule } from './ShaderModule';
import type { TextureManager } from './TextureManager';
import charFragWgsl from './shaders/character.frag.wgsl';
import charVertWgsl from './shaders/character.vert.wgsl';
import shadowVertWgsl from './shaders/shadow.vert.wgsl';
import skinningWgsl from './shaders/skinning.wgsl';

interface GpuCharMesh {
  readonly pos: GPUBuffer;
  readonly norm: GPUBuffer;
  readonly uv: GPUBuffer;
  readonly bIdx: GPUBuffer;
  readonly bWt: GPUBuffer;
  readonly mTag: GPUBuffer;
  readonly idx: GPUBuffer;
  readonly indexCount: number;
  readonly texView: GPUTextureView;
}

const SKIN_UBO_FLOATS = 16 + 4 + 64 * 16; // modelMatrix + params + 64 boneMatrices = 1044 floats

/**
 * زیرسیستم رندر WebGPU کاراکترها: پایپ‌لاین Skinned 64 استخوانی، پایپ‌لاین Instanced NPC و پایپ‌لاین Shadow Map
 */
export class CharacterGPURenderer {
  private readonly device: GPUDevice;
  private readonly bufferManager: BufferManager;
  private readonly textureManager: TextureManager;

  private skinnedPipeline: GPURenderPipeline | null = null;
  private npcInstPipeline: GPURenderPipeline | null = null;
  private shadowPipeline: GPURenderPipeline | null = null;

  private charBindLayout: GPUBindGroupLayout | null = null;
  private shadowCamLayout: GPUBindGroupLayout | null = null;
  private shadowCamUbo: GPUBuffer | null = null;
  private shadowCamBg: GPUBindGroup | null = null;
  private shadowDepthTex: GPUTexture | null = null;

  private skinUbo: GPUBuffer | null = null;
  private readonly skinPacked = new Float32Array(SKIN_UBO_FLOATS);
  private readonly meshCache: Map<CharacterType, GpuCharMesh> = new Map();
  private readonly bindGroupCache: Map<CharacterType, GPUBindGroup> = new Map();
  private readonly npcInstBufs: Map<CharacterType, { buf: GPUBuffer; capacity: number }> = new Map();
  private sampler: GPUSampler | null = null;

  public constructor(device: GPUDevice, bufferManager: BufferManager, textureManager: TextureManager) {
    this.device = device;
    this.bufferManager = bufferManager;
    this.textureManager = textureManager;
  }

  /** ساخت پایپ‌لاین‌های کاراکتر (Skinned، Instanced NPC و سایه عمق) با الصاق شیدر skinning.wgsl */
  public async init(
    shaderModule: ShaderModule,
    layouts: PipelineLayouts,
    sceneFormat: GPUTextureFormat
  ): Promise<void> {
    const vertWithSkin = `${skinningWgsl}\n${charVertWgsl}`;
    const shadowWithSkin = `${skinningWgsl}\n${shadowVertWgsl}`;

    const [vMod, fMod, sMod] = await Promise.all([
      shaderModule.compile('character.vert', vertWithSkin),
      shaderModule.compile('character.frag', charFragWgsl),
      shaderModule.compile('shadow.vert', shadowWithSkin),
    ]);

    this.charBindLayout = this.device.createBindGroupLayout({
      label: 'char-mat-layout',
      entries: [
        { binding: 0, visibility: GPUShaderStage.VERTEX, buffer: { type: 'uniform' } },
        { binding: 1, visibility: GPUShaderStage.FRAGMENT, sampler: { type: 'filtering' } },
        { binding: 2, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
      ],
    });

    this.shadowCamLayout = this.device.createBindGroupLayout({
      label: 'char-shadow-cam-layout',
      entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX, buffer: { type: 'uniform' } }],
    });

    const baseVertexBuffers: GPUVertexBufferLayout[] = [
      { arrayStride: 12, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }] },
      { arrayStride: 12, attributes: [{ shaderLocation: 1, offset: 0, format: 'float32x3' }] },
      { arrayStride: 8, attributes: [{ shaderLocation: 2, offset: 0, format: 'float32x2' }] },
      { arrayStride: 16, attributes: [{ shaderLocation: 3, offset: 0, format: 'float32x4' }] },
      { arrayStride: 16, attributes: [{ shaderLocation: 4, offset: 0, format: 'float32x4' }] },
      { arrayStride: 4, attributes: [{ shaderLocation: 5, offset: 0, format: 'float32' }] },
    ];

    const pipeLayout = this.device.createPipelineLayout({
      bindGroupLayouts: [layouts.globalLayout, this.charBindLayout],
    });

    this.skinnedPipeline = this.device.createRenderPipeline({
      label: 'character-skinned-pipeline',
      layout: pipeLayout,
      vertex: { module: vMod, entryPoint: 'main', buffers: baseVertexBuffers },
      fragment: { module: fMod, entryPoint: 'main', targets: [{ format: sceneFormat }] },
      primitive: { topology: 'triangle-list', cullMode: 'none' },
      depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' },
      multisample: { count: MSAA_SAMPLE_COUNT },
    });

    this.npcInstPipeline = this.device.createRenderPipeline({
      label: 'character-npc-instanced-pipeline',
      layout: pipeLayout,
      vertex: {
        module: vMod,
        entryPoint: 'main_npc_instanced',
        buffers: [
          ...baseVertexBuffers,
          {
            arrayStride: 32,
            stepMode: 'instance',
            attributes: [
              { shaderLocation: 6, offset: 0, format: 'float32x4' },
              { shaderLocation: 7, offset: 16, format: 'float32x4' },
            ],
          },
        ],
      },
      fragment: { module: fMod, entryPoint: 'main', targets: [{ format: sceneFormat }] },
      primitive: { topology: 'triangle-list', cullMode: 'none' },
      depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' },
      multisample: { count: MSAA_SAMPLE_COUNT },
    });

    // پایپ‌لاین Shadow Map کاراکتر (عمق ۱۰۲۴×۱۰۲۴)
    this.shadowPipeline = this.device.createRenderPipeline({
      label: 'character-shadow-pipeline',
      layout: this.device.createPipelineLayout({
        bindGroupLayouts: [this.shadowCamLayout, this.charBindLayout],
      }),
      vertex: {
        module: sMod,
        entryPoint: 'main',
        buffers: [
          { arrayStride: 12, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }] },
          { arrayStride: 16, attributes: [{ shaderLocation: 3, offset: 0, format: 'float32x4' }] },
          { arrayStride: 16, attributes: [{ shaderLocation: 4, offset: 0, format: 'float32x4' }] },
        ],
      },
      primitive: { topology: 'triangle-list', cullMode: 'none' },
      depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' },
    });

    this.skinUbo = this.bufferManager.createUniformBuffer(this.skinPacked.byteLength, 'char-skin-ubo');
    this.shadowCamUbo = this.bufferManager.createUniformBuffer(64, 'char-shadow-cam-ubo');
    this.shadowCamBg = this.device.createBindGroup({
      label: 'char-shadow-cam-bg',
      layout: this.shadowCamLayout,
      entries: [{ binding: 0, resource: { buffer: this.shadowCamUbo } }],
    });
    this.shadowDepthTex = this.device.createTexture({
      label: 'char-shadow-depth',
      size: [1024, 1024, 1],
      format: 'depth24plus',
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    });
    this.sampler = this.textureManager.getOrCreateSampler('char-lin', {
      addressModeU: 'clamp-to-edge',
      addressModeV: 'clamp-to-edge',
      magFilter: 'linear',
      minFilter: 'linear',
    });
  }

  private ensureMesh(type: CharacterType, mesh: SkinnedMeshData, atlas: HTMLCanvasElement): GpuCharMesh {
    const cached = this.meshCache.get(type);
    if (cached) return cached;

    const tex = this.textureManager.createFromCanvas(atlas, `char-atlas-${type}`);
    const entry: GpuCharMesh = {
      pos: this.bufferManager.createVertexBuffer(mesh.positions, undefined, `cp-${type}`),
      norm: this.bufferManager.createVertexBuffer(mesh.normals, undefined, `cn-${type}`),
      uv: this.bufferManager.createVertexBuffer(mesh.uvs, undefined, `cu-${type}`),
      bIdx: this.bufferManager.createVertexBuffer(mesh.boneIndices, undefined, `cbi-${type}`),
      bWt: this.bufferManager.createVertexBuffer(mesh.boneWeights, undefined, `cbw-${type}`),
      mTag: this.bufferManager.createVertexBuffer(mesh.materialTags, undefined, `cmt-${type}`),
      idx: this.bufferManager.createIndexBuffer(mesh.indices, `ci-${type}`),
      indexCount: mesh.indexCount,
      texView: tex.createView(),
    };
    this.meshCache.set(type, entry);

    if (this.charBindLayout && this.skinUbo && this.sampler) {
      const bg = this.device.createBindGroup({
        label: `char-bg-${type}`,
        layout: this.charBindLayout,
        entries: [
          { binding: 0, resource: { buffer: this.skinUbo } },
          { binding: 1, resource: this.sampler },
          { binding: 2, resource: entry.texView },
        ],
      });
      this.bindGroupCache.set(type, bg);
    }
    return entry;
  }

  /** اجرای پاس Shadow Map برای کاراکتر فعال جهت تولید سایه دقیق */
  public renderShadowPass(encoder: GPUCommandEncoder, batch: CharacterRenderBatch, lightDir: Vec3): void {
    if (!this.shadowPipeline || !this.shadowDepthTex || !this.shadowCamUbo || !this.shadowCamBg || !this.skinUbo) {
      return;
    }
    const unit = batch.activeCharacters[0];
    if (!unit) return;

    const gpuMesh = this.ensureMesh(unit.type, unit.meshData, unit.atlasTexture);
    const bg = this.bindGroupCache.get(unit.type);
    if (!bg) return;

    // به‌روزرسانی بافر استخوان‌های بازیکن قبل از پاس سایه
    this.skinPacked.set(unit.modelMatrix, 0);
    this.skinPacked[16] = 0;
    this.skinPacked.set(unit.boneMatrices, 20);
    this.bufferManager.updateBuffer(this.skinUbo, this.skinPacked);

    const cx = unit.modelMatrix[12];
    const cy = unit.modelMatrix[13];
    const cz = unit.modelMatrix[14];
    const eye = new Vec3(cx + lightDir.x * 22, cy + Math.max(12, lightDir.y * 22), cz + lightDir.z * 22);
    const lvp = Mat4.perspective(0.75, 1.0, 2.0, 60.0, true).multiply(Mat4.lookAt(eye, new Vec3(cx, cy + 1, cz), Vec3.up()));
    this.bufferManager.updateBuffer(this.shadowCamUbo, lvp.toArray());

    const shadowPass = encoder.beginRenderPass({
      colorAttachments: [],
      depthStencilAttachment: {
        view: this.shadowDepthTex.createView(),
        depthClearValue: 1.0,
        depthLoadOp: 'clear',
        depthStoreOp: 'store',
      },
    });
    shadowPass.setPipeline(this.shadowPipeline);
    shadowPass.setBindGroup(0, this.shadowCamBg);
    shadowPass.setBindGroup(1, bg);
    shadowPass.setVertexBuffer(0, gpuMesh.pos);
    shadowPass.setVertexBuffer(1, gpuMesh.bIdx);
    shadowPass.setVertexBuffer(2, gpuMesh.bWt);
    shadowPass.setIndexBuffer(gpuMesh.idx, 'uint32');
    shadowPass.drawIndexed(gpuMesh.indexCount);
    shadowPass.end();
  }

  /** رندر کاراکتر بازیکن (Skinned 64 استخوان) و تمام NPCهای شهر (Instanced Rendering) */
  public renderMainPass(
    pass: GPURenderPassEncoder,
    globalBindGroup: GPUBindGroup,
    batch: CharacterRenderBatch
  ): void {
    if (!this.skinnedPipeline || !this.npcInstPipeline || !this.skinUbo) return;

    // ۱. کاراکتر فعال بازیکن با Skinning کامل
    if (batch.activeCharacters.length > 0) {
      pass.setPipeline(this.skinnedPipeline);
      pass.setBindGroup(0, globalBindGroup);

      for (const unit of batch.activeCharacters) {
        const gpuMesh = this.ensureMesh(unit.type, unit.meshData, unit.atlasTexture);
        const bg = this.bindGroupCache.get(unit.type);
        if (!bg) continue;

        this.skinPacked.set(unit.modelMatrix, 0);
        this.skinPacked[16] = 0;
        this.skinPacked.set(unit.boneMatrices, 20);
        this.bufferManager.updateBuffer(this.skinUbo, this.skinPacked);

        pass.setBindGroup(1, bg);
        pass.setVertexBuffer(0, gpuMesh.pos);
        pass.setVertexBuffer(1, gpuMesh.norm);
        pass.setVertexBuffer(2, gpuMesh.uv);
        pass.setVertexBuffer(3, gpuMesh.bIdx);
        pass.setVertexBuffer(4, gpuMesh.bWt);
        pass.setVertexBuffer(5, gpuMesh.mTag);
        pass.setIndexBuffer(gpuMesh.idx, 'uint32');
        pass.drawIndexed(gpuMesh.indexCount);
      }
    }

    // ۲. NPCهای خیابان با Instanced Rendering
    if (batch.npcBatches.length > 0) {
      pass.setPipeline(this.npcInstPipeline);
      pass.setBindGroup(0, globalBindGroup);

      for (const nb of batch.npcBatches) {
        if (nb.count <= 0) continue;
        const gpuMesh = this.ensureMesh(nb.type, nb.meshData, nb.atlasTexture);
        const bg = this.bindGroupCache.get(nb.type);
        if (!bg) continue;

        let instEntry = this.npcInstBufs.get(nb.type);
        if (!instEntry || instEntry.capacity < nb.instances.byteLength) {
          instEntry?.buf.destroy();
          const buf = this.bufferManager.createVertexBuffer(nb.instances, undefined, `npc-inst-${nb.type}`);
          instEntry = { buf, capacity: nb.instances.byteLength };
          this.npcInstBufs.set(nb.type, instEntry);
        } else {
          this.bufferManager.updateBuffer(instEntry.buf, nb.instances);
        }

        pass.setBindGroup(1, bg);
        pass.setVertexBuffer(0, gpuMesh.pos);
        pass.setVertexBuffer(1, gpuMesh.norm);
        pass.setVertexBuffer(2, gpuMesh.uv);
        pass.setVertexBuffer(3, gpuMesh.bIdx);
        pass.setVertexBuffer(4, gpuMesh.bWt);
        pass.setVertexBuffer(5, gpuMesh.mTag);
        pass.setVertexBuffer(6, instEntry.buf);
        pass.setIndexBuffer(gpuMesh.idx, 'uint32');
        pass.drawIndexed(gpuMesh.indexCount, nb.count);
      }
    }
  }

  public dispose(): void {
    this.shadowDepthTex?.destroy();
    for (const m of this.meshCache.values()) {
      m.pos.destroy(); m.norm.destroy(); m.uv.destroy();
      m.bIdx.destroy(); m.bWt.destroy(); m.mTag.destroy(); m.idx.destroy();
    }
    for (const ib of this.npcInstBufs.values()) {
      ib.buf.destroy();
    }
    this.meshCache.clear();
    this.bindGroupCache.clear();
    this.npcInstBufs.clear();
  }
}
