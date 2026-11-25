/**
 * پاس پس‌پردازش بلوم (BloomPass): استخراج پیکسل‌های درخشان (چراغ‌ها و پنجره‌ها) و اعمال بلور گاوسی دوپاسه
 */
const FULLSCREEN_VERT_WGSL = `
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

const BLOOM_EXTRACT_WGSL = `
@group(0) @binding(0) var uSampler: sampler;
@group(0) @binding(1) var uInput: texture_2d<f32>;

@fragment
fn main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
  let c = textureSample(uInput, uSampler, uv).rgb;
  let luma = dot(c, vec3<f32>(0.2126, 0.7152, 0.0722));
  let bright = smoothstep(0.62, 0.96, luma);
  return vec4<f32>(c * bright, 1.0);
}
`;

const BLOOM_BLUR_WGSL = `
struct BlurParams {
  direction: vec4<f32>,
};
@group(0) @binding(0) var uSampler: sampler;
@group(0) @binding(1) var uInput: texture_2d<f32>;
@group(0) @binding(2) var<uniform> params: BlurParams;

@fragment
fn main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
  let stepUv = params.direction.xy;
  var sum = textureSample(uInput, uSampler, uv).rgb * 0.227027;
  sum = sum + textureSample(uInput, uSampler, uv + stepUv * 1.5).rgb * 0.1945946;
  sum = sum + textureSample(uInput, uSampler, uv - stepUv * 1.5).rgb * 0.1945946;
  sum = sum + textureSample(uInput, uSampler, uv + stepUv * 3.2).rgb * 0.1216216;
  sum = sum + textureSample(uInput, uSampler, uv - stepUv * 3.2).rgb * 0.1216216;
  sum = sum + textureSample(uInput, uSampler, uv + stepUv * 5.0).rgb * 0.0702703;
  sum = sum + textureSample(uInput, uSampler, uv - stepUv * 5.0).rgb * 0.0702703;
  return vec4<f32>(sum, 1.0);
}
`;

export class BloomPass {
  private device: GPUDevice | null = null;
  private format: GPUTextureFormat = 'rgba8unorm';
  private sampler: GPUSampler | null = null;

  private extractPipeline: GPURenderPipeline | null = null;
  private blurPipeline: GPURenderPipeline | null = null;
  private extractLayout: GPUBindGroupLayout | null = null;
  private blurLayout: GPUBindGroupLayout | null = null;

  private texA: GPUTexture | null = null;
  private texB: GPUTexture | null = null;
  private dirHorizUbo: GPUBuffer | null = null;
  private dirVertUbo: GPUBuffer | null = null;

  private halfWidth = 1;
  private halfHeight = 1;

  /** مقداردهی اولیه پایپ‌لاین‌های استخراج روشنایی و بلور گاوسی دوپاسه */
  public init(device: GPUDevice, width: number, height: number, format: GPUTextureFormat = 'rgba8unorm'): void {
    this.device = device;
    this.format = format;
    this.sampler = device.createSampler({
      label: 'bloom-sampler',
      magFilter: 'linear',
      minFilter: 'linear',
      addressModeU: 'clamp-to-edge',
      addressModeV: 'clamp-to-edge',
    });

    this.extractLayout = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.FRAGMENT, sampler: { type: 'filtering' } },
        { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
      ],
    });
    this.blurLayout = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.FRAGMENT, sampler: { type: 'filtering' } },
        { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
        { binding: 2, visibility: GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      ],
    });

    const vs = device.createShaderModule({ code: FULLSCREEN_VERT_WGSL });
    const extractFs = device.createShaderModule({ code: BLOOM_EXTRACT_WGSL });
    const blurFs = device.createShaderModule({ code: BLOOM_BLUR_WGSL });

    this.extractPipeline = device.createRenderPipeline({
      layout: device.createPipelineLayout({ bindGroupLayouts: [this.extractLayout] }),
      vertex: { module: vs, entryPoint: 'main' },
      fragment: { module: extractFs, entryPoint: 'main', targets: [{ format }] },
      primitive: { topology: 'triangle-list' },
    });

    this.blurPipeline = device.createRenderPipeline({
      layout: device.createPipelineLayout({ bindGroupLayouts: [this.blurLayout] }),
      vertex: { module: vs, entryPoint: 'main' },
      fragment: { module: blurFs, entryPoint: 'main', targets: [{ format }] },
      primitive: { topology: 'triangle-list' },
    });

    this.dirHorizUbo = device.createBuffer({
      size: 16,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
    this.dirVertUbo = device.createBuffer({
      size: 16,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });

    this.resize(width, height);
  }

  /** تغییر ابعاد بافرهای نیم‌وضوح بلوم */
  public resize(width: number, height: number): void {
    if (!this.device) return;
    this.halfWidth = Math.max(1, Math.floor(width * 0.5));
    this.halfHeight = Math.max(1, Math.floor(height * 0.5));

    this.texA?.destroy();
    this.texB?.destroy();

    const usage = GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING;
    this.texA = this.device.createTexture({
      label: 'bloom-a',
      size: [this.halfWidth, this.halfHeight, 1],
      format: this.format,
      usage,
    });
    this.texB = this.device.createTexture({
      label: 'bloom-b',
      size: [this.halfWidth, this.halfHeight, 1],
      format: this.format,
      usage,
    });

    if (this.dirHorizUbo && this.dirVertUbo) {
      this.device.queue.writeBuffer(this.dirHorizUbo, 0, new Float32Array([1 / this.halfWidth, 0, 0, 0]));
      this.device.queue.writeBuffer(this.dirVertUbo, 0, new Float32Array([0, 1 / this.halfHeight, 0, 0]));
    }
  }

  /** اجرای استخراج نقاط درخشان و بلور افقی/عمودی و برگرداندن تکسچر بلوم نهایی */
  public execute(encoder: GPUCommandEncoder, sceneTexture: GPUTexture): GPUTexture | null {
    if (
      !this.device ||
      !this.sampler ||
      !this.extractPipeline ||
      !this.blurPipeline ||
      !this.extractLayout ||
      !this.blurLayout ||
      !this.texA ||
      !this.texB ||
      !this.dirHorizUbo ||
      !this.dirVertUbo
    ) {
      return null;
    }

    // پاس ۱: استخراج نقاط روشن (چراغ‌ها و پنجره‌ها)
    const extractBg = this.device.createBindGroup({
      layout: this.extractLayout,
      entries: [
        { binding: 0, resource: this.sampler },
        { binding: 1, resource: sceneTexture.createView() },
      ],
    });
    const p1 = encoder.beginRenderPass({
      colorAttachments: [{ view: this.texA.createView(), loadOp: 'clear', storeOp: 'store' }],
    });
    p1.setPipeline(this.extractPipeline);
    p1.setBindGroup(0, extractBg);
    p1.draw(3);
    p1.end();

    // پاس ۲: بلور افقی
    const blurHBg = this.device.createBindGroup({
      layout: this.blurLayout,
      entries: [
        { binding: 0, resource: this.sampler },
        { binding: 1, resource: this.texA.createView() },
        { binding: 2, resource: { buffer: this.dirHorizUbo } },
      ],
    });
    const p2 = encoder.beginRenderPass({
      colorAttachments: [{ view: this.texB.createView(), loadOp: 'clear', storeOp: 'store' }],
    });
    p2.setPipeline(this.blurPipeline);
    p2.setBindGroup(0, blurHBg);
    p2.draw(3);
    p2.end();

    // پاس ۳: بلور عمودی
    const blurVBg = this.device.createBindGroup({
      layout: this.blurLayout,
      entries: [
        { binding: 0, resource: this.sampler },
        { binding: 1, resource: this.texB.createView() },
        { binding: 2, resource: { buffer: this.dirVertUbo } },
      ],
    });
    const p3 = encoder.beginRenderPass({
      colorAttachments: [{ view: this.texA.createView(), loadOp: 'clear', storeOp: 'store' }],
    });
    p3.setPipeline(this.blurPipeline);
    p3.setBindGroup(0, blurVBg);
    p3.draw(3);
    p3.end();

    return this.texA;
  }

  public dispose(): void {
    this.texA?.destroy();
    this.texB?.destroy();
    this.dirHorizUbo?.destroy();
    this.dirVertUbo?.destroy();
    this.texA = null;
    this.texB = null;
    this.dirHorizUbo = null;
    this.dirVertUbo = null;
    this.device = null;
  }
}
