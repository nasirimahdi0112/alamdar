import { MSAA_SAMPLE_COUNT, NIGHT_LIGHTING } from '@/config/constants';
import type { GraphicsBackend, MeshData, RenderSceneData } from '@/config/types';
import { Mat4 } from '@/math/Mat4';
import { CullingSystem } from '@/optimization/CullingSystem';
import { DrawCallOptimizer } from '@/optimization/DrawCallOptimizer';
import { PostProcessing } from '@/world/PostProcessing';
import type { WorldRenderBatch } from '@/world/types';
import { BufferManager } from './BufferManager';
import type { Camera } from './Camera';
import { CharacterGPURenderer } from './CharacterGPURenderer';
import { InstancedRenderer } from './InstancedRenderer';
import { Pipeline, type PipelineLayouts } from './Pipeline';
import { type PostProcessOptions, Renderer } from './Renderer';
import { ShaderModule } from './ShaderModule';
import { ShadowMap } from './ShadowMap';
import { TextureManager } from './TextureManager';
import { WebGPUWeatherPass } from './WebGPUWeatherPass';
import buildingFragWgsl from './shaders/building.frag.wgsl';
import buildingVertWgsl from './shaders/building.vert.wgsl';
import flagFragWgsl from './shaders/flag.frag.wgsl';
import flagVertWgsl from './shaders/flag.vert.wgsl';
import groundFragWgsl from './shaders/ground.frag.wgsl';
import groundVertWgsl from './shaders/ground.vert.wgsl';
import lampFragWgsl from './shaders/lamp.frag.wgsl';
import lampVertWgsl from './shaders/lamp.vert.wgsl';
import skyFragWgsl from './shaders/sky.frag.wgsl';
import skyVertWgsl from './shaders/sky.vert.wgsl';
import streetFragWgsl from './shaders/street.frag.wgsl';
import streetVertWgsl from './shaders/street.vert.wgsl';

interface GpuMesh { readonly pos: GPUBuffer; readonly norm: GPUBuffer; readonly uv: GPUBuffer; readonly weight?: GPUBuffer; readonly idx: GPUBuffer; readonly indexCount: number; }
interface InstancedDraw { readonly mesh: GpuMesh; readonly instBuf: GPUBuffer; readonly count: number; readonly bindGroup: GPUBindGroup; }

const IDENTITY_MAT = Mat4.identity().toArray();
const SCENE_FORMAT: GPUTextureFormat = 'rgba8unorm';

/**
 * رندرر پیشرفته WebGPU با 4x MSAA، ۱۶ منبع نور شبانه، ساختمان‌ها، چراغ‌های Instanced، پرچم و پس‌پردازش Bloom+ACES
 */
export class WebGPURenderer extends Renderer {
  public readonly drawCallOptimizer = new DrawCallOptimizer();
  public readonly cullingSystem = new CullingSystem();
  private device: GPUDevice | null = null;
  private context: GPUCanvasContext | null = null;
  private bufferManager: BufferManager | null = null;
  private textureManager: TextureManager | null = null;
  private shaderModule: ShaderModule | null = null;
  private layouts: PipelineLayouts | null = null;
  private postProcessing: PostProcessing | null = null;
  private shadowMap: ShadowMap | null = null;
  private characterRenderer: CharacterGPURenderer | null = null;
  private crowdRenderer: InstancedRenderer | null = null;
  private weatherRenderer: WebGPUWeatherPass | null = null;
  private poleObjectUbo: GPUBuffer | null = null;
  private flagObjectUbo: GPUBuffer | null = null;

  private readonly pipelines: Partial<Record<'sky' | 'ground' | 'street' | 'building' | 'lamp' | 'flag', GPURenderPipeline>> = {};
  private msaaColorTex: GPUTexture | null = null;
  private sceneColorTex: GPUTexture | null = null;
  private depthTex: GPUTexture | null = null;

  private cameraUbo: GPUBuffer | null = null;
  private sceneUbo: GPUBuffer | null = null;
  private lightsUbo: GPUBuffer | null = null;
  private globalBindGroup: GPUBindGroup | null = null;

  private skyVb: GPUBuffer | null = null;
  private skyIb: GPUBuffer | null = null;
  private skyIndexCount = 0;

  private readonly meshes: Map<string, GpuMesh> = new Map();
  private readonly lastDynamicRefs: Map<string, MeshData> = new Map();
  private readonly matBindGroups: Map<string, GPUBindGroup> = new Map();

  private lampInstBuf: GPUBuffer | null = null;
  private lampCount = 0;
  private furnitureDraws: InstancedDraw[] = [];

  private flagBasePosBuf: GPUBuffer | null = null;
  private flagBaseNormBuf: GPUBuffer | null = null;
  private flagUvBuf: GPUBuffer | null = null;
  private flagWeightBuf: GPUBuffer | null = null;
  private flagIdxBuf: GPUBuffer | null = null;
  private flagIndexCount = 0;
  private flagPhysicsStorageBuf: GPUBuffer | null = null;
  private flagPhysicsPacked = new Float32Array(0);
  private flagPhysicsBindGroup: GPUBindGroup | null = null;

  private sceneUploaded = false;
  private worldUploaded = false;
  private readonly cameraData = new Float32Array(36);
  private readonly sceneData = new Float32Array(24);
  private readonly lightsData = new Float32Array(4 + 16 * 8);
  private readonly objectData = new Float32Array(20);

  public getBackendName(): GraphicsBackend { return 'WebGPU'; }

  public override setShadowQuality(level: number): void {
    super.setShadowQuality(level);
    if (this.device && this.shadowQuality > 0 && !this.shadowMap) {
      const res = [512, 512, 1024, 2048, 2048][this.shadowQuality] ?? 2048;
      this.shadowMap = new ShadowMap(res); this.shadowMap.init(this.device);
    } else if (this.shadowQuality === 0 && this.shadowMap) {
      this.shadowMap.dispose(); this.shadowMap = null;
    }
  }

  public override setPostProcessOptions(opts: Partial<PostProcessOptions>): void {
    super.setPostProcessOptions(opts);
    this.postProcessing?.setOptions(this.postOptions);
  }

  public override setCullingEnabled(enabled: boolean): void {
    this.cullingSystem.setEnabled(enabled);
  }

  public async init(canvas: HTMLCanvasElement): Promise<boolean> {
    if (!Renderer.isWebGPUSupported() || !navigator.gpu) return false;
    try {
      const adapter =
        (await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' })) ??
        (await navigator.gpu.requestAdapter());
      if (!adapter) return false;
      const device = await adapter.requestDevice({ label: 'alamdar-webgpu-device' });
      const rawContext = canvas.getContext('webgpu');
      if (!rawContext) { device.destroy(); return false; }

      const context = rawContext as unknown as GPUCanvasContext;
      const canvasFormat = navigator.gpu.getPreferredCanvasFormat();
      context.configure({ device, format: canvasFormat, alphaMode: 'opaque' });

      this.canvas = canvas;
      this.device = device;
      this.context = context;
      this.bufferManager = new BufferManager(device);
      this.textureManager = new TextureManager(device);
      this.shaderModule = new ShaderModule(device);

      const builder = new Pipeline(device, SCENE_FORMAT);
      this.layouts = builder.createSharedLayouts();

      const mods = await Promise.all([
        this.shaderModule.compile('sky.vert', skyVertWgsl),
        this.shaderModule.compile('sky.frag', skyFragWgsl),
        this.shaderModule.compile('ground.vert', groundVertWgsl),
        this.shaderModule.compile('ground.frag', groundFragWgsl),
        this.shaderModule.compile('street.vert', streetVertWgsl),
        this.shaderModule.compile('street.frag', streetFragWgsl),
        this.shaderModule.compile('building.vert', buildingVertWgsl),
        this.shaderModule.compile('building.frag', buildingFragWgsl),
        this.shaderModule.compile('lamp.vert', lampVertWgsl),
        this.shaderModule.compile('lamp.frag', lampFragWgsl),
        this.shaderModule.compile('flag.vert', flagVertWgsl),
        this.shaderModule.compile('flag.frag', flagFragWgsl),
      ]);

      this.pipelines.sky = builder.createSkyPipeline(mods[0], mods[1], this.layouts);
      this.pipelines.ground = builder.createGroundPipeline(mods[2], mods[3], this.layouts, 'ground-pipe');
      this.pipelines.street = builder.createGroundPipeline(mods[4], mods[5], this.layouts, 'street-pipe');
      this.pipelines.building = builder.createBuildingPipeline(mods[6], mods[7], this.layouts);
      this.pipelines.lamp = builder.createLampInstancedPipeline(mods[8], mods[9], this.layouts);
      this.pipelines.flag = builder.createFlagPipeline(mods[10], mods[11], this.layouts);

      this.cameraUbo = this.bufferManager.createUniformBuffer(this.cameraData.byteLength, 'cam-ubo');
      this.sceneUbo = this.bufferManager.createUniformBuffer(this.sceneData.byteLength, 'scene-ubo');
      this.lightsUbo = this.bufferManager.createUniformBuffer(this.lightsData.byteLength, 'lights-ubo');

      this.globalBindGroup = device.createBindGroup({
        label: 'global-bg', layout: this.layouts.globalLayout,
        entries: [{ binding: 0, resource: { buffer: this.cameraUbo } }, { binding: 1, resource: { buffer: this.sceneUbo } }, { binding: 2, resource: { buffer: this.lightsUbo } }],
      });

      const skyGeo = Renderer.buildSkySphereGeometry(480);
      this.skyVb = this.bufferManager.createVertexBuffer(skyGeo.positions, undefined, 'sky-vb');
      this.skyIb = this.bufferManager.createIndexBuffer(skyGeo.indices, 'sky-ib');
      this.skyIndexCount = skyGeo.indexCount;

      this.postProcessing = new PostProcessing(this);
      this.postProcessing.init(canvas.width || window.innerWidth, canvas.height || window.innerHeight, device, SCENE_FORMAT, canvasFormat);
      this.postProcessing.setOptions(this.postOptions);
      if (this.shadowQuality > 0) { this.shadowMap = new ShadowMap(2048); this.shadowMap.init(device); }
      this.characterRenderer = new CharacterGPURenderer(device, this.bufferManager, this.textureManager);
      await this.characterRenderer.init(this.shaderModule, this.layouts, SCENE_FORMAT);
      this.crowdRenderer = new InstancedRenderer(device, this.layouts.globalLayout, SCENE_FORMAT, MSAA_SAMPLE_COUNT);
      await this.crowdRenderer.init();
      this.weatherRenderer = new WebGPUWeatherPass(device, this.layouts.globalLayout, SCENE_FORMAT);
      await this.weatherRenderer.init(this.shaderModule);
      this.drawCallOptimizer.init(); this.cullingSystem.init();
      this.resize(canvas.width || window.innerWidth, canvas.height || window.innerHeight);
      this.initialized = true; return true;
    } catch (err) {
      console.warn('[WebGPURenderer] Falling back to WebGL2:', err);
      this.dispose();
      return false;
    }
  }

  private uploadMesh(mesh: MeshData, prefix: string, withWeight = false): GpuMesh | null {
    if (!this.bufferManager || mesh.indexCount === 0 || mesh.vertexCount === 0) return null;
    const weights = mesh.weights && mesh.weights.length === mesh.vertexCount ? mesh.weights : new Float32Array(mesh.vertexCount);
    return {
      pos: this.bufferManager.createVertexBuffer(mesh.positions, undefined, `${prefix}-p`),
      norm: this.bufferManager.createVertexBuffer(mesh.normals, undefined, `${prefix}-n`),
      uv: this.bufferManager.createVertexBuffer(mesh.uvs, undefined, `${prefix}-u`),
      weight: withWeight ? this.bufferManager.createVertexBuffer(weights, undefined, `${prefix}-w`) : undefined,
      idx: this.bufferManager.createIndexBuffer(mesh.indices, `${prefix}-i`),
      indexCount: mesh.indexCount,
    };
  }

  private setMesh(key: string, mesh: MeshData, withWeight = false): void {
    const prev = this.meshes.get(key);
    if (prev) {
      prev.pos.destroy(); prev.norm.destroy(); prev.uv.destroy(); prev.weight?.destroy(); prev.idx.destroy();
      this.meshes.delete(key);
    }
    const created = this.uploadMesh(mesh, key, withWeight);
    if (created) this.meshes.set(key, created);
  }

  private createMat(key: string, canvas: HTMLCanvasElement, repeat: boolean, r: number, g: number, b: number, mode: number, model: Float32Array = IDENTITY_MAT): GPUBindGroup {
    if (!this.device || !this.bufferManager || !this.textureManager || !this.layouts) throw new Error('رندرر آماده نیست.');
    const ubo = this.bufferManager.createUniformBuffer(this.objectData.byteLength, `${key}-ubo`);
    this.objectData.set(model, 0);
    this.objectData[16] = r; this.objectData[17] = g; this.objectData[18] = b; this.objectData[19] = mode;
    this.bufferManager.updateBuffer(ubo, this.objectData);

    const sampler = this.textureManager.getOrCreateSampler(repeat ? 'rep-lin' : 'clp-lin', {
      addressModeU: repeat ? 'repeat' : 'clamp-to-edge',
      addressModeV: repeat ? 'repeat' : 'clamp-to-edge',
      magFilter: 'linear', minFilter: 'linear',
    });
    const tex = this.textureManager.createFromCanvas(canvas, `${key}-tex`);
    const bg = this.device.createBindGroup({
      label: `${key}-bg`,
      layout: this.layouts.materialLayout,
      entries: [
        { binding: 0, resource: { buffer: ubo } },
        { binding: 1, resource: sampler },
        { binding: 2, resource: tex.createView() },
      ],
    });
    this.matBindGroups.set(key, bg);
    if (key === 'pole') this.poleObjectUbo = ubo;
    if (key === 'flag') this.flagObjectUbo = ubo;
    return bg;
  }

  private uploadBaseScene(scene: RenderSceneData): void {
    if (!this.device || !this.bufferManager || !this.layouts) return;
    this.setMesh('ground', scene.groundMesh);
    this.setMesh('pole', scene.poleMesh);
    this.createMat('ground', scene.groundTextureCanvas, true, 0.72, 0.74, 0.8, 0, scene.groundModelMatrix);
    this.createMat('pole', scene.groundTextureCanvas, true, 0.72, 0.75, 0.8, 1, scene.poleModelMatrix);
    this.createMat('flag', scene.flagTextureCanvas, false, 1, 1, 1, 0, scene.flagModelMatrix);

    this.flagBasePosBuf = this.bufferManager.createVertexBuffer(scene.flagPositions, undefined, 'flg-p');
    this.flagBaseNormBuf = this.bufferManager.createVertexBuffer(scene.flagNormals, undefined, 'flg-n');
    this.flagUvBuf = this.bufferManager.createVertexBuffer(scene.flagUvs, undefined, 'flg-u');
    this.flagWeightBuf = this.bufferManager.createVertexBuffer(scene.flagWeights, undefined, 'flg-w');
    this.flagIdxBuf = this.bufferManager.createIndexBuffer(scene.flagIndices, 'flg-i');
    this.flagIndexCount = scene.flagIndices.length;

    this.flagPhysicsPacked = new Float32Array((scene.flagPositions.length / 3) * 8);
    this.flagPhysicsStorageBuf = this.bufferManager.createStorageBuffer(this.flagPhysicsPacked.byteLength, 'flg-phys');
    this.flagPhysicsBindGroup = this.device.createBindGroup({
      label: 'flg-phys-bg',
      layout: this.layouts.clothStorageLayout,
      entries: [{ binding: 0, resource: { buffer: this.flagPhysicsStorageBuf } }],
    });
    this.sceneUploaded = true;
  }

  private uploadWorld(w: WorldRenderBatch): void {
    if (!this.bufferManager) return;
    this.setMesh('asphalt', w.asphaltMesh);
    this.setMesh('sidewalk', w.sidewalkMesh);
    this.setMesh('plaza', w.plazaMesh);
    this.setMesh('lamp_pole', w.lampPoleMesh, true);
    this.setMesh('lamp_bulb', w.lampBulbMesh, true);

    this.createMat('asphalt', w.textures.asphalt, true, 0.92, 0.93, 0.96, 0.0);
    this.createMat('sidewalk', w.textures.sidewalk, true, 0.95, 0.95, 0.96, 1.0);
    this.createMat('plaza', w.textures.stone, true, 0.96, 0.94, 0.92, 1.0);
    this.createMat('brick', w.textures.brick, true, 0.92, 0.84, 0.78, 0.0);
    this.createMat('plaster', w.textures.plaster, true, 0.94, 0.91, 0.86, 0.0);
    this.createMat('concrete', w.textures.stone, true, 0.82, 0.85, 0.9, 0.0);
    this.createMat('window', w.textures.windowLit, false, 1, 1, 1, 1.0);
    this.createMat('lamp_pole', w.textures.metal, true, 0.45, 0.48, 0.54, 0.0);
    this.createMat('lamp_bulb', w.textures.windowLit, false, 1, 0.92, 0.75, 1.0);

    const fBgs = {
      wood: this.createMat('f_wood', w.textures.wood, true, 0.88, 0.78, 0.68, 0.0),
      metal: this.createMat('f_metal', w.textures.metal, true, 0.62, 0.68, 0.64, 0.0),
      foliage: this.createMat('f_tree', w.textures.wood, true, 1, 1, 1, 2.0),
      sign: this.createMat('f_sign', w.textures.metal, true, 0.65, 0.68, 0.74, 3.0),
      hydrant: this.createMat('f_hyd', w.textures.metal, true, 1, 1, 1, 4.0),
      tl: this.createMat('f_tl', w.textures.metal, true, 0.55, 0.58, 0.62, 5.0),
    };

    this.lampCount = w.lampInstanceCount;
    if (w.lampInstances.length > 0) {
      this.lampInstBuf = this.bufferManager.createVertexBuffer(w.lampInstances, undefined, 'lamp-inst');
    }

    this.furnitureDraws = [];
    for (const batch of w.furnitureBatches) {
      const m = this.uploadMesh(batch.mesh, `f-${batch.type}`, true);
      if (!m || batch.count === 0) continue;
      const ib = this.bufferManager.createVertexBuffer(batch.instances, undefined, `fi-${batch.type}`);
      const bg = batch.type === 'traffic_light' ? fBgs.tl : fBgs[batch.textureKey];
      this.furnitureDraws.push({ mesh: m, instBuf: ib, count: batch.count, bindGroup: bg });
    }
    this.syncDynamicBuildings(w);
    this.worldUploaded = true;
  }

  private syncDynamicBuildings(w: WorldRenderBatch): void {
    const entries: ReadonlyArray<readonly [string, MeshData]> = [['brick', w.brickBuildingsMesh], ['plaster', w.plasterBuildingsMesh], ['concrete', w.concreteBuildingsMesh], ['window', w.buildingWindowsMesh]];
    for (const [key, mesh] of entries) {
      if (this.lastDynamicRefs.get(key) !== mesh) { this.setMesh(key, mesh, true); this.lastDynamicRefs.set(key, mesh); }
    }
  }

  public resize(width: number, height: number): void {
    const w = Math.max(1, Math.floor(width));
    const h = Math.max(1, Math.floor(height));
    if (this.width === w && this.height === h && this.msaaColorTex && this.sceneColorTex && this.depthTex) return;
    this.width = w; this.height = h;
    if (!this.device) return;
    this.msaaColorTex?.destroy(); this.sceneColorTex?.destroy(); this.depthTex?.destroy();
    this.msaaColorTex = this.device.createTexture({ label: 'msaa', size: [w, h, 1], sampleCount: MSAA_SAMPLE_COUNT, format: SCENE_FORMAT, usage: GPUTextureUsage.RENDER_ATTACHMENT });
    this.sceneColorTex = this.device.createTexture({ label: 'scene', size: [w, h, 1], format: SCENE_FORMAT, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING });
    this.depthTex = this.device.createTexture({ label: 'depth', size: [w, h, 1], sampleCount: MSAA_SAMPLE_COUNT, format: 'depth24plus', usage: GPUTextureUsage.RENDER_ATTACHMENT });
    this.postProcessing?.resize(w, h);
  }

  private drawKey(pass: GPURenderPassEncoder, key: string): void {
    const m = this.meshes.get(key); const bg = this.matBindGroups.get(key);
    if (!m || !bg) return;
    pass.setBindGroup(1, bg);
    pass.setVertexBuffer(0, m.pos); pass.setVertexBuffer(1, m.norm); pass.setVertexBuffer(2, m.uv);
    if (m.weight) pass.setVertexBuffer(3, m.weight);
    pass.setIndexBuffer(m.idx, 'uint32'); pass.drawIndexed(m.indexCount);
  }

  private drawInst(pass: GPURenderPassEncoder, m: GpuMesh | undefined, instBuf: GPUBuffer | null, count: number, bg: GPUBindGroup | undefined): void {
    if (!m || !m.weight || !instBuf || !bg || count <= 0) return;
    pass.setBindGroup(1, bg);
    pass.setVertexBuffer(0, m.pos); pass.setVertexBuffer(1, m.norm); pass.setVertexBuffer(2, m.uv);
    pass.setVertexBuffer(3, m.weight); pass.setVertexBuffer(4, instBuf);
    pass.setIndexBuffer(m.idx, 'uint32'); pass.drawIndexed(m.indexCount, count);
  }

  public render(scene: RenderSceneData, camera: Camera): void {
    if (!this.initialized || !this.device || !this.context || !this.bufferManager) return;
    if (!this.sceneUploaded) this.uploadBaseScene(scene);

    const world = scene.worldBatch ?? null;
    if (world && !this.worldUploaded) this.uploadWorld(world);
    if (world) {
      this.syncDynamicBuildings(world);
      if (this.lampInstBuf && world.lampInstances.length > 0) this.bufferManager.updateBuffer(this.lampInstBuf, world.lampInstances);
    }
    if (!this.msaaColorTex || !this.sceneColorTex || !this.depthTex || !this.globalBindGroup) return;
    this.cullingSystem.frustumCulling.updateFrustum(camera);

    this.cameraData.set(camera.getProjectionMatrix(true).toArray(), 0);
    this.cameraData.set(camera.getViewMatrix().toArray(), 16);
    this.cameraData[32] = camera.position.x; this.cameraData[33] = camera.position.y; this.cameraData[34] = camera.position.z; this.cameraData[35] = 1;
    if (this.cameraUbo) this.bufferManager.updateBuffer(this.cameraUbo, this.cameraData);

    const wb = scene.weatherBatch ?? null;
    const flash = wb ? wb.lightningFlash : 0;
    const fogDens = wb ? 0.011 + wb.fog.density * 0.056 : (world ? world.fog.density : 0.015);
    const fogCol = wb && wb.fog.active ? wb.fog.color : (world ? world.fog.color : NIGHT_LIGHTING.fogColor);
    const [ambR, ambG, ambB] = NIGHT_LIGHTING.ambientColor;
    const [sunR, sunG, sunB] = NIGHT_LIGHTING.moonColor;
    const fBoost = flash * 0.65;
    this.sceneData.set([
      scene.time, scene.windStrength, scene.enableRocketStreak ? 1 : 0, wb ? wb.globalWetness : 0,
      scene.windDirection.x, scene.windDirection.y, scene.windDirection.z, wb ? wb.snowCoverage : 0,
      scene.lightDirection.x, scene.lightDirection.y, scene.lightDirection.z, flash,
      ambR + fBoost * 0.7, ambG + fBoost * 0.8, ambB + fBoost, fogDens,
      sunR + fBoost, sunG + fBoost, sunB + fBoost, 1, fogCol[0], fogCol[1], fogCol[2], 1,
    ]);
    if (this.sceneUbo) this.bufferManager.updateBuffer(this.sceneUbo, this.sceneData);

    this.lightsData[0] = world ? world.lights.count : 0;
    this.lightsData[1] = wb ? wb.fog.height : (world ? world.fog.hazeHeight : 2.0);
    this.lightsData[2] = fogDens;
    this.lightsData[3] = world ? world.trafficLightPhase : 0;
    if (world) this.lightsData.set(world.lights.buffer, 4);
    if (this.lightsUbo) this.bufferManager.updateBuffer(this.lightsUbo, this.lightsData);

    if (this.flagPhysicsStorageBuf) {
      const pos = scene.flagPositions; const norm = scene.flagNormals; const wts = scene.flagWeights;
      for (let i = 0; i < pos.length / 3; i++) {
        const s = i * 3; const d = i * 8;
        this.flagPhysicsPacked[d] = pos[s]; this.flagPhysicsPacked[d + 1] = pos[s + 1]; this.flagPhysicsPacked[d + 2] = pos[s + 2]; this.flagPhysicsPacked[d + 3] = wts[i];
        this.flagPhysicsPacked[d + 4] = norm[s]; this.flagPhysicsPacked[d + 5] = norm[s + 1]; this.flagPhysicsPacked[d + 6] = norm[s + 2]; this.flagPhysicsPacked[d + 7] = 0;
      }
      this.bufferManager.updateBuffer(this.flagPhysicsStorageBuf, this.flagPhysicsPacked);
    }

    if (this.poleObjectUbo) {
      this.objectData.set(scene.poleModelMatrix, 0);
      this.objectData[16] = 0.72; this.objectData[17] = 0.75; this.objectData[18] = 0.8; this.objectData[19] = 1;
      this.bufferManager.updateBuffer(this.poleObjectUbo, this.objectData);
    }
    if (this.flagObjectUbo && wb) {
      const dark = 1.0 - wb.flagWetness * 0.36;
      this.objectData.set(scene.flagModelMatrix, 0);
      this.objectData[16] = dark; this.objectData[17] = dark; this.objectData[18] = dark * 1.04; this.objectData[19] = 0;
      this.bufferManager.updateBuffer(this.flagObjectUbo, this.objectData);
    }

    const swapView = this.context.getCurrentTexture().createView();
    const encoder = this.device.createCommandEncoder({ label: 'frame-enc' });

    // پاس عمق سایه نور ماه، کاراکتر و افراد نزدیک جمعیت (در صورت فعال بودن کیفیت سایه‌ها)
    if (this.shadowQuality > 0) {
      this.shadowMap?.updateLightMatrix(camera.target, scene.lightDirection);
      if (scene.characterBatch && this.characterRenderer) this.characterRenderer.renderShadowPass(encoder, scene.characterBatch, scene.lightDirection);
      if (scene.crowdBatch && this.crowdRenderer) this.crowdRenderer.renderShadowPass(encoder, scene.crowdBatch, scene.lightDirection);
    }

    const pass = encoder.beginRenderPass({
      colorAttachments: [{ view: this.msaaColorTex.createView(), resolveTarget: this.sceneColorTex.createView(), clearValue: { r: fogCol[0], g: fogCol[1], b: fogCol[2], a: 1 }, loadOp: 'clear', storeOp: 'discard' }],
      depthStencilAttachment: { view: this.depthTex.createView(), depthClearValue: 1.0, depthLoadOp: 'clear', depthStoreOp: 'store' },
    });

    if (this.pipelines.sky && this.skyVb && this.skyIb) {
      pass.setPipeline(this.pipelines.sky); pass.setBindGroup(0, this.globalBindGroup);
      pass.setVertexBuffer(0, this.skyVb); pass.setIndexBuffer(this.skyIb, 'uint32'); pass.drawIndexed(this.skyIndexCount);
    }
    if (this.pipelines.ground) {
      pass.setPipeline(this.pipelines.ground); pass.setBindGroup(0, this.globalBindGroup);
      this.drawKey(pass, 'ground'); this.drawKey(pass, 'pole');
    }
    if (world && this.pipelines.street) {
      pass.setPipeline(this.pipelines.street); pass.setBindGroup(0, this.globalBindGroup);
      this.drawKey(pass, 'asphalt'); this.drawKey(pass, 'sidewalk'); this.drawKey(pass, 'plaza');
    }
    if (world && this.pipelines.building) {
      pass.setPipeline(this.pipelines.building); pass.setBindGroup(0, this.globalBindGroup);
      this.drawKey(pass, 'brick'); this.drawKey(pass, 'plaster'); this.drawKey(pass, 'concrete'); this.drawKey(pass, 'window');
    }
    if (world && this.pipelines.lamp) {
      pass.setPipeline(this.pipelines.lamp); pass.setBindGroup(0, this.globalBindGroup);
      this.drawInst(pass, this.meshes.get('lamp_pole'), this.lampInstBuf, this.lampCount, this.matBindGroups.get('lamp_pole'));
      this.drawInst(pass, this.meshes.get('lamp_bulb'), this.lampInstBuf, this.lampCount, this.matBindGroups.get('lamp_bulb'));
      for (const f of this.furnitureDraws) this.drawInst(pass, f.mesh, f.instBuf, f.count, f.bindGroup);
    }
    if (scene.characterBatch && this.characterRenderer) {
      this.characterRenderer.renderMainPass(pass, this.globalBindGroup, scene.characterBatch);
    }
    if (scene.crowdBatch && this.crowdRenderer) {
      this.crowdRenderer.renderMainPass(pass, this.globalBindGroup, scene.crowdBatch);
    }
    const flagBg = this.matBindGroups.get('flag');
    if (this.pipelines.flag && flagBg && this.flagPhysicsBindGroup && this.flagBasePosBuf && this.flagBaseNormBuf && this.flagUvBuf && this.flagWeightBuf && this.flagIdxBuf) {
      pass.setPipeline(this.pipelines.flag); pass.setBindGroup(0, this.globalBindGroup);
      pass.setBindGroup(1, flagBg); pass.setBindGroup(2, this.flagPhysicsBindGroup);
      pass.setVertexBuffer(0, this.flagBasePosBuf); pass.setVertexBuffer(1, this.flagBaseNormBuf);
      pass.setVertexBuffer(2, this.flagUvBuf); pass.setVertexBuffer(3, this.flagWeightBuf);
      pass.setIndexBuffer(this.flagIdxBuf, 'uint32'); pass.drawIndexed(this.flagIndexCount);
    }

    if (wb && this.weatherRenderer) {
      this.weatherRenderer.render(pass, this.globalBindGroup, wb, camera, scene.time);
    }

    pass.end();
    if (this.postProcessing?.isReady()) {
      this.postProcessing.render(this.sceneColorTex, encoder, swapView, scene.time, flash, wb && wb.fog.active ? wb.fog.density : 0, scene.cinematicPost);
    }
    this.device.queue.submit([encoder.finish()]);
  }

  public dispose(): void {
    this.drawCallOptimizer.dispose(); this.cullingSystem.dispose(); this.shadowMap?.dispose(); this.shadowMap = null;
    this.weatherRenderer?.dispose(); this.crowdRenderer?.dispose(); this.characterRenderer?.dispose(); this.postProcessing?.dispose();
    this.msaaColorTex?.destroy(); this.sceneColorTex?.destroy(); this.depthTex?.destroy();
    for (const m of this.meshes.values()) { m.pos.destroy(); m.norm.destroy(); m.uv.destroy(); m.weight?.destroy(); m.idx.destroy(); }
    this.bufferManager?.dispose(); this.textureManager?.dispose(); this.shaderModule?.clear();
    this.context?.unconfigure(); this.device?.destroy();
    this.meshes.clear(); this.lastDynamicRefs.clear(); this.matBindGroups.clear(); this.furnitureDraws = [];
    this.weatherRenderer = null; this.crowdRenderer = null; this.characterRenderer = null; this.poleObjectUbo = null; this.flagObjectUbo = null;
    this.device = null; this.context = null; this.sceneUploaded = false; this.worldUploaded = false; this.initialized = false;
  }
}
