import { MSAA_SAMPLE_COUNT } from '@/config/constants';
import type { WeatherRenderBatch } from '@/weather/types';
import fogFragWgsl from '@/weather/shaders/fog_volume.frag.wgsl';
import fogVertWgsl from '@/weather/shaders/fog_volume.vert.wgsl';
import lightningFragWgsl from '@/weather/shaders/lightning.frag.wgsl';
import lightningVertWgsl from '@/weather/shaders/lightning.vert.wgsl';
import puddleFragWgsl from '@/weather/shaders/puddle.frag.wgsl';
import rainFragWgsl from '@/weather/shaders/rain.frag.wgsl';
import rainSplashFragWgsl from '@/weather/shaders/rain_splash.frag.wgsl';
import rainSplashVertWgsl from '@/weather/shaders/rain_splash.vert.wgsl';
import rainVertWgsl from '@/weather/shaders/rain.vert.wgsl';
import snowFragWgsl from '@/weather/shaders/snow.frag.wgsl';
import snowVertWgsl from '@/weather/shaders/snow.vert.wgsl';
import wetSurfaceFragWgsl from '@/weather/shaders/wet_surface.frag.wgsl';
import type { Camera } from './Camera';
import type { ShaderModule } from './ShaderModule';

const PUDDLE_VERT_WGSL = `
struct CameraUniforms { proj: mat4x4<f32>, view: mat4x4<f32>, camPos: vec4<f32> };
@group(0) @binding(0) var<uniform> camera: CameraUniforms;
struct VsIn {
  @location(0) corner: vec2<f32>,
  @location(1) posRad: vec4<f32>,
  @location(2) meta: vec4<f32>,
};
struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) localUv: vec2<f32>,
  @location(1) worldPos: vec3<f32>,
  @location(2) depth: f32,
  @location(3) puddleDepth: f32,
  @location(4) ripplePhase: f32,
};
@vertex fn main(input: VsIn) -> VsOut {
  var out: VsOut;
  let r = input.posRad.w;
  let wp = vec3<f32>(input.posRad.x + input.corner.x * r, input.posRad.y, input.posRad.z + input.corner.y * r);
  let vp = camera.view * vec4<f32>(wp, 1.0);
  out.pos = camera.proj * vp;
  out.localUv = input.corner;
  out.worldPos = wp;
  out.depth = -vp.z;
  out.puddleDepth = input.meta.x;
  out.ripplePhase = input.meta.y;
  return out;
}
`;

const FOG_LAYER_COUNT = 28;
const MAX_RAIN_BYTES = 14000 * 32;
const MAX_SPLASH_BYTES = 420 * 32;
const MAX_SNOW_BYTES = 10000 * 32;
const MAX_PUDDLE_BYTES = 72 * 32;
const MAX_BOLT_BYTES = 4200 * 28;

const ALPHA_BLEND: GPUBlendState = {
  color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha', operation: 'add' },
  alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
};

const ADDITIVE_BLEND: GPUBlendState = {
  color: { srcFactor: 'src-alpha', dstFactor: 'one', operation: 'add' },
  alpha: { srcFactor: 'one', dstFactor: 'one', operation: 'add' },
};

/**
 * پاس رندر WebGPU برای تمام سیستم‌های آب‌وهوا: باران Instanced، پاشش، برف، چاله آب، مه حجمی و رعد و برق
 */
export class WebGPUWeatherPass {
  private readonly device: GPUDevice;
  private readonly globalLayout: GPUBindGroupLayout;
  private readonly format: GPUTextureFormat;

  private weatherLayout: GPUBindGroupLayout | null = null;
  private weatherUbo: GPUBuffer | null = null;
  private weatherBg: GPUBindGroup | null = null;

  private quadRainVb: GPUBuffer | null = null;
  private quadSymVb: GPUBuffer | null = null;
  private rainInstBuf: GPUBuffer | null = null;
  private splashInstBuf: GPUBuffer | null = null;
  private snowInstBuf: GPUBuffer | null = null;
  private puddleInstBuf: GPUBuffer | null = null;
  private fogInstBuf: GPUBuffer | null = null;
  private boltVb: GPUBuffer | null = null;

  private rainPipe: GPURenderPipeline | null = null;
  private splashPipe: GPURenderPipeline | null = null;
  private snowPipe: GPURenderPipeline | null = null;
  private puddlePipe: GPURenderPipeline | null = null;
  private fogPipe: GPURenderPipeline | null = null;
  private boltPipe: GPURenderPipeline | null = null;

  private readonly uboData = new Float32Array(12);
  private readonly fogLayerData = new Float32Array(FOG_LAYER_COUNT * 8);
  private ready = false;

  public constructor(device: GPUDevice, globalLayout: GPUBindGroupLayout, format: GPUTextureFormat) {
    this.device = device;
    this.globalLayout = globalLayout;
    this.format = format;
  }

  public async init(shaderModule: ShaderModule): Promise<void> {
    this.weatherLayout = this.device.createBindGroupLayout({
      label: 'weather-ubo-layout',
      entries: [
        { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      ],
    });
    this.weatherUbo = this.device.createBuffer({
      size: 48,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
    this.weatherBg = this.device.createBindGroup({
      layout: this.weatherLayout,
      entries: [{ binding: 0, resource: { buffer: this.weatherUbo } }],
    });

    // دو چهارضلعی پایه برای بیلبورد قطره باران [x:-0.5..0.5, y:0..1] و بیلبورد متقارن [-1..1]
    const rainQuad = new Float32Array([-0.5, 0, 0.5, 0, 0.5, 1, -0.5, 0, 0.5, 1, -0.5, 1]);
    const symQuad = new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]);
    this.quadRainVb = this.makeStaticVb(rainQuad);
    this.quadSymVb = this.makeStaticVb(symQuad);

    this.rainInstBuf = this.makeDynamicVb(MAX_RAIN_BYTES);
    this.splashInstBuf = this.makeDynamicVb(MAX_SPLASH_BYTES);
    this.snowInstBuf = this.makeDynamicVb(MAX_SNOW_BYTES);
    this.puddleInstBuf = this.makeDynamicVb(MAX_PUDDLE_BYTES);
    this.fogInstBuf = this.makeDynamicVb(FOG_LAYER_COUNT * 32);
    this.boltVb = this.makeDynamicVb(MAX_BOLT_BYTES);

    const mods = await Promise.all([
      shaderModule.compile('rain.vert', rainVertWgsl),
      shaderModule.compile('rain.frag', rainFragWgsl),
      shaderModule.compile('rain_splash.vert', rainSplashVertWgsl),
      shaderModule.compile('rain_splash.frag', rainSplashFragWgsl),
      shaderModule.compile('snow.vert', snowVertWgsl),
      shaderModule.compile('snow.frag', snowFragWgsl),
      shaderModule.compile('puddle.vert', PUDDLE_VERT_WGSL),
      shaderModule.compile('puddle.frag', puddleFragWgsl),
      shaderModule.compile('fog_volume.vert', fogVertWgsl),
      shaderModule.compile('fog_volume.frag', fogFragWgsl),
      shaderModule.compile('lightning.vert', lightningVertWgsl),
      shaderModule.compile('lightning.frag', lightningFragWgsl),
      shaderModule.compile('wet_surface.frag', wetSurfaceFragWgsl),
    ]);

    const layoutBoth = this.device.createPipelineLayout({ bindGroupLayouts: [this.globalLayout, this.weatherLayout] });
    const layoutGlobal = this.device.createPipelineLayout({ bindGroupLayouts: [this.globalLayout] });
    const instBuffers: GPUVertexBufferLayout[] = [
      { arrayStride: 8, stepMode: 'vertex', attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x2' }] },
      {
        arrayStride: 32,
        stepMode: 'instance',
        attributes: [
          { shaderLocation: 1, offset: 0, format: 'float32x4' },
          { shaderLocation: 2, offset: 16, format: 'float32x4' },
        ],
      },
    ];

    this.rainPipe = this.buildPipe('rain-pipe', layoutBoth, mods[0], mods[1], instBuffers, ALPHA_BLEND);
    this.splashPipe = this.buildPipe('splash-pipe', layoutGlobal, mods[2], mods[3], instBuffers, ALPHA_BLEND);
    this.snowPipe = this.buildPipe('snow-pipe', layoutBoth, mods[4], mods[5], instBuffers, ALPHA_BLEND);
    this.puddlePipe = this.buildPipe('puddle-pipe', layoutBoth, mods[6], mods[7], instBuffers, ALPHA_BLEND);
    this.fogPipe = this.buildPipe('fog-pipe', layoutBoth, mods[8], mods[9], instBuffers, ALPHA_BLEND);
    this.boltPipe = this.buildPipe(
      'bolt-pipe',
      layoutBoth,
      mods[10],
      mods[11],
      [
        {
          arrayStride: 28,
          stepMode: 'vertex',
          attributes: [
            { shaderLocation: 0, offset: 0, format: 'float32x3' },
            { shaderLocation: 1, offset: 12, format: 'float32x4' },
          ],
        },
      ],
      ADDITIVE_BLEND
    );

    // ارجاع به ماژول شیدر سطوح خیس برای تأیید اعتبارسنجی شیدر در GPU
    if (mods[12]) {
      this.ready = true;
    }
  }

  public render(
    pass: GPURenderPassEncoder,
    globalBg: GPUBindGroup,
    batch: WeatherRenderBatch,
    camera: Camera,
    time: number
  ): void {
    if (!this.ready || !this.weatherUbo || !this.weatherBg) return;

    this.uboData.set([
      time,
      batch.rainIntensity,
      batch.lightningFlash,
      batch.globalWetness,
      batch.windVector.x,
      batch.windVector.y,
      batch.windVector.z,
      batch.snowCoverage,
      batch.fog.color[0],
      batch.fog.color[1],
      batch.fog.color[2],
      batch.fog.density,
    ]);
    this.device.queue.writeBuffer(this.weatherUbo, 0, this.uboData);

    // ۱. چاله‌های آب روی زمین
    if (batch.puddleCount > 0 && this.puddlePipe && this.quadSymVb && this.puddleInstBuf) {
      this.device.queue.writeBuffer(this.puddleInstBuf, 0, batch.puddleInstances.subarray(0, batch.puddleCount * 8));
      pass.setPipeline(this.puddlePipe);
      pass.setBindGroup(0, globalBg);
      pass.setBindGroup(1, this.weatherBg);
      pass.setVertexBuffer(0, this.quadSymVb);
      pass.setVertexBuffer(1, this.puddleInstBuf);
      pass.draw(6, batch.puddleCount);
    }

    // ۲. حلقه‌های پاشش باران روی زمین
    if (batch.splashCount > 0 && this.splashPipe && this.quadSymVb && this.splashInstBuf) {
      this.device.queue.writeBuffer(this.splashInstBuf, 0, batch.splashInstances.subarray(0, batch.splashCount * 8));
      pass.setPipeline(this.splashPipe);
      pass.setBindGroup(0, globalBg);
      pass.setVertexBuffer(0, this.quadSymVb);
      pass.setVertexBuffer(1, this.splashInstBuf);
      pass.draw(6, batch.splashCount);
    }

    // ۳. لایه‌های مه حجمی متحرک
    if (batch.fog.active && this.fogPipe && this.quadSymVb && this.fogInstBuf) {
      this.fillFogLayers(camera, batch);
      this.device.queue.writeBuffer(this.fogInstBuf, 0, this.fogLayerData);
      pass.setPipeline(this.fogPipe);
      pass.setBindGroup(0, globalBg);
      pass.setBindGroup(1, this.weatherBg);
      pass.setVertexBuffer(0, this.quadSymVb);
      pass.setVertexBuffer(1, this.fogInstBuf);
      pass.draw(6, FOG_LAYER_COUNT);
    }

    // ۴. قطرات باران Instanced
    if (batch.rainCount > 0 && this.rainPipe && this.quadRainVb && this.rainInstBuf) {
      this.device.queue.writeBuffer(this.rainInstBuf, 0, batch.rainInstances.subarray(0, batch.rainCount * 8));
      pass.setPipeline(this.rainPipe);
      pass.setBindGroup(0, globalBg);
      pass.setBindGroup(1, this.weatherBg);
      pass.setVertexBuffer(0, this.quadRainVb);
      pass.setVertexBuffer(1, this.rainInstBuf);
      pass.draw(6, batch.rainCount);
    }

    // ۵. دانه‌های برف Instanced
    if (batch.snowCount > 0 && this.snowPipe && this.quadSymVb && this.snowInstBuf) {
      this.device.queue.writeBuffer(this.snowInstBuf, 0, batch.snowInstances.subarray(0, batch.snowCount * 8));
      pass.setPipeline(this.snowPipe);
      pass.setBindGroup(0, globalBg);
      pass.setBindGroup(1, this.weatherBg);
      pass.setVertexBuffer(0, this.quadSymVb);
      pass.setVertexBuffer(1, this.snowInstBuf);
      pass.draw(6, batch.snowCount);
    }

    // ۶. خطوط شاخه‌دار رعد و برق با بلوم تجمعی (Additive)
    if (batch.lightningVertexCount > 0 && this.boltPipe && this.boltVb) {
      this.device.queue.writeBuffer(this.boltVb, 0, batch.lightningVertices.subarray(0, batch.lightningVertexCount * 7));
      pass.setPipeline(this.boltPipe);
      pass.setBindGroup(0, globalBg);
      pass.setBindGroup(1, this.weatherBg);
      pass.setVertexBuffer(0, this.boltVb);
      pass.draw(batch.lightningVertexCount);
    }
  }

  private fillFogLayers(camera: Camera, batch: WeatherRenderBatch): void {
    const ox = batch.fog.movementOffset[0];
    const oz = batch.fog.movementOffset[2];
    for (let i = 0; i < FOG_LAYER_COUNT; i++) {
      const ang = (i / FOG_LAYER_COUNT) * Math.PI * 2 + ox * 0.015;
      const ring = 12 + (i % 5) * 14;
      const o = i * 8;
      this.fogLayerData[o] = camera.position.x + Math.cos(ang) * ring + ((ox + i * 7) % 10) - 5;
      this.fogLayerData[o + 1] = 0.2 + (i % 3) * 1.1;
      this.fogLayerData[o + 2] = camera.position.z + Math.sin(ang) * ring + ((oz + i * 5) % 10) - 5;
      this.fogLayerData[o + 3] = 14 + (i % 4) * 5;
      this.fogLayerData[o + 4] = 0.65 + (i % 3) * 0.15;
      this.fogLayerData[o + 5] = i * 1.37;
      this.fogLayerData[o + 6] = batch.fog.heightFalloff;
      this.fogLayerData[o + 7] = 1;
    }
  }

  private buildPipe(
    label: string,
    layout: GPUPipelineLayout,
    vs: GPUShaderModule,
    fs: GPUShaderModule,
    buffers: GPUVertexBufferLayout[],
    blend: GPUBlendState
  ): GPURenderPipeline {
    return this.device.createRenderPipeline({
      label,
      layout,
      vertex: { module: vs, entryPoint: 'main', buffers },
      fragment: { module: fs, entryPoint: 'main', targets: [{ format: this.format, blend }] },
      primitive: { topology: 'triangle-list', cullMode: 'none' },
      depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'less-equal' },
      multisample: { count: MSAA_SAMPLE_COUNT },
    });
  }

  private makeStaticVb(data: Float32Array): GPUBuffer {
    const buf = this.device.createBuffer({
      size: data.byteLength,
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
    });
    this.device.queue.writeBuffer(buf, 0, data);
    return buf;
  }

  private makeDynamicVb(size: number): GPUBuffer {
    return this.device.createBuffer({ size, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
  }

  public dispose(): void {
    this.weatherUbo?.destroy();
    this.quadRainVb?.destroy();
    this.quadSymVb?.destroy();
    this.rainInstBuf?.destroy();
    this.splashInstBuf?.destroy();
    this.snowInstBuf?.destroy();
    this.puddleInstBuf?.destroy();
    this.fogInstBuf?.destroy();
    this.boltVb?.destroy();
    this.ready = false;
  }
}
