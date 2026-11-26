/**
 * پاس پس‌پردازش Tonemapping (ACES)، ترکیب Bloom، تصحیح رنگ شبانه، Vignette و Film Grain
 */
const TONEMAP_VERT_WGSL = `
struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
};
@vertex
fn main(@builtin(vertex_index) idx: u32) -> VsOut {
  var pts = array<vec2<f32>, 3>(vec2<f32>(-1.0, -3.0), vec2<f32>(3.0, 1.0), vec2<f32>(-1.0, 1.0));
  var out: VsOut;
  let p = pts[idx];
  out.pos = vec4<f32>(p, 0.0, 1.0);
  out.uv = vec2<f32>(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
  return out;
}
`;

const TONEMAP_FRAG_WGSL = `
struct PostParams {
  exposureBloomVignetteTime: vec4<f32>,
  weatherPost: vec4<f32>, // x: شدت فلش رعد و برق، y: چگالی مه برای هاله
};
@group(0) @binding(0) var uSampler: sampler;
@group(0) @binding(1) var uScene: texture_2d<f32>;
@group(0) @binding(2) var uBloom: texture_2d<f32>;
@group(0) @binding(3) var<uniform> params: PostParams;

fn acesTonemap(x: vec3<f32>) -> vec3<f32> {
  let a = 2.51;
  let b = 0.03;
  let c = 2.43;
  let d = 0.59;
  let e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), vec3<f32>(0.0), vec3<f32>(1.0));
}

@fragment
fn main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
  let exposure = params.exposureBloomVignetteTime.x;
  let bloomStrength = params.exposureBloomVignetteTime.y + params.weatherPost.y * 0.45;
  let vignetteStrength = params.exposureBloomVignetteTime.z;
  let time = params.exposureBloomVignetteTime.w;
  let flash = params.weatherPost.x;

  let sceneCol = textureSample(uScene, uSampler, uv).rgb;
  let bloomCol = textureSample(uBloom, uSampler, uv).rgb;

  // ترکیب صحنه با بلوم، هاله مه و فلش رعد و برق پیش از ACES Tonemapping
  var color = (sceneCol + bloomCol * bloomStrength + vec3<f32>(0.62, 0.74, 0.98) * flash * 0.58) * (exposure + flash * 0.42);
  color = acesTonemap(color);

  // تصحیح رنگ سینمایی شب (ته‌رنگ آبی ملایم + اشباع ۰.۸۸)
  let luma = dot(color, vec3<f32>(0.299, 0.587, 0.114));
  color = mix(vec3<f32>(luma), color, 0.88);
  color = color * vec3<f32>(0.95, 0.98, 1.06);

  // تیرگی ملایم گوشه‌های تصویر (Vignette)
  let centered = uv - vec2<f32>(0.5);
  let vig = clamp(1.0 - dot(centered, centered) * vignetteStrength, 0.45, 1.0);
  color = color * vig;

  // نویز بسیار ظریف سینمایی (Film Grain) قابل تنظیم
  let grainStrength = params.weatherPost.w;
  let grain = (fract(sin(dot(uv * 900.0 + vec2<f32>(time * 13.0, time * 7.0), vec2<f32>(12.9898, 78.233))) * 43758.5453) - 0.5) * grainStrength;
  color = clamp(color + vec3<f32>(grain), vec3<f32>(0.0), vec3<f32>(1.0));

  return vec4<f32>(color, 1.0);
}
`;

export class TonemapPass {
  public exposure = 1.12;
  public bloomIntensity = 0.5;
  public vignetteIntensity = 0.58;
  public grainIntensity = 0.018;

  private device: GPUDevice | null = null;
  private sampler: GPUSampler | null = null;
  private layout: GPUBindGroupLayout | null = null;
  private pipeline: GPURenderPipeline | null = null;
  private paramsUbo: GPUBuffer | null = null;
  private readonly paramsData = new Float32Array(8);

  /** آماده‌سازی پایپ‌لاین نهایی Tonemapping روی فرمت نمایشگر */
  public init(device: GPUDevice, targetFormat: GPUTextureFormat): void {
    this.device = device;
    this.sampler = device.createSampler({
      label: 'tonemap-sampler',
      magFilter: 'linear',
      minFilter: 'linear',
      addressModeU: 'clamp-to-edge',
      addressModeV: 'clamp-to-edge',
    });

    this.layout = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.FRAGMENT, sampler: { type: 'filtering' } },
        { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
        { binding: 2, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
        { binding: 3, visibility: GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      ],
    });

    const vs = device.createShaderModule({ code: TONEMAP_VERT_WGSL });
    const fs = device.createShaderModule({ code: TONEMAP_FRAG_WGSL });

    this.pipeline = device.createRenderPipeline({
      layout: device.createPipelineLayout({ bindGroupLayouts: [this.layout] }),
      vertex: { module: vs, entryPoint: 'main' },
      fragment: { module: fs, entryPoint: 'main', targets: [{ format: targetFormat }] },
      primitive: { topology: 'triangle-list' },
    });

    this.paramsUbo = device.createBuffer({
      size: 32,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
  }

  /** اجرای پاس نهایی Tonemapping، فلش رعد و برق، هاله مه، Color Grading، Vignette، Grain و پارامترهای سینمایی */
  public execute(
    encoder: GPUCommandEncoder,
    sceneTexture: GPUTexture,
    bloomTexture: GPUTexture,
    outputView: GPUTextureView,
    elapsedTime: number,
    lightningFlash = 0,
    fogHalo = 0,
    cinematicPost?: import('@/cinematic/types').CinematicPostState | null
  ): void {
    if (!this.device || !this.sampler || !this.layout || !this.pipeline || !this.paramsUbo) {
      return;
    }

    const cineActive = Boolean(cinematicPost?.active);
    const vig = cineActive ? Math.max(this.vignetteIntensity, (cinematicPost?.vignetteIntensity ?? 0.4) * 1.4) : this.vignetteIntensity;
    const exp = cineActive ? this.exposure * (0.95 + ((cinematicPost?.contrast ?? 1) - 1) * 0.25) : this.exposure;

    this.paramsData[0] = exp;
    this.paramsData[1] = this.bloomIntensity;
    this.paramsData[2] = vig;
    this.paramsData[3] = elapsedTime;
    this.paramsData[4] = lightningFlash;
    this.paramsData[5] = this.bloomIntensity > 0.001 ? fogHalo : 0;
    this.paramsData[6] = cineActive ? (cinematicPost?.letterboxRatio ?? 0) : 0;
    this.paramsData[7] = cineActive ? Math.max(this.grainIntensity, cinematicPost?.grainIntensity ?? 0) : this.grainIntensity;
    this.device.queue.writeBuffer(this.paramsUbo, 0, this.paramsData);

    const bg = this.device.createBindGroup({
      layout: this.layout,
      entries: [
        { binding: 0, resource: this.sampler },
        { binding: 1, resource: sceneTexture.createView() },
        { binding: 2, resource: bloomTexture.createView() },
        { binding: 3, resource: { buffer: this.paramsUbo } },
      ],
    });

    const pass = encoder.beginRenderPass({
      colorAttachments: [{ view: outputView, loadOp: 'clear', storeOp: 'store' }],
    });
    pass.setPipeline(this.pipeline);
    pass.setBindGroup(0, bg);
    pass.draw(3);
    pass.end();
  }

  public dispose(): void {
    this.paramsUbo?.destroy();
    this.paramsUbo = null;
    this.pipeline = null;
    this.layout = null;
    this.device = null;
  }
}
