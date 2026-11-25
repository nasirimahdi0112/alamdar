// شیدر رأس جمعیت با GPU Instancing (ساختار ۱۲۰ بایتی به ازای هر فرد) و ترکیب پروسیجرال ۸ کانال انیمیشن

struct CameraUniforms {
  projection: mat4x4<f32>,
  view: mat4x4<f32>,
  cameraPosition: vec4<f32>,
};

@group(0) @binding(0) var<uniform> camera: CameraUniforms;

struct CrowdVertexInput {
  @location(0) position: vec3<f32>,
  @location(1) normal: vec3<f32>,
  @location(2) uv: vec2<f32>,
  // برچسب اندام: 0=تنه، 1=سر/پوست، 2=مو/شال، 3=دست چپ، 4=دست راست، 5=پای چپ، 6=پای راست
  @location(3) partTag: f32,
  // داده‌های Instance (دقیقاً ۳۰ float = ۱۲۰ بایت)
  @location(4) modelCol0: vec4<f32>,
  @location(5) modelCol1: vec4<f32>,
  @location(6) modelCol2: vec4<f32>,
  @location(7) modelCol3: vec4<f32>,
  @location(8) animW0: vec4<f32>, // [idle, walk, march, chant]
  @location(9) animW1: vec4<f32>, // [celebrate, reactFear, phase, amp]
  @location(10) colorTint: vec3<f32>,
  @location(11) instScale: vec3<f32>,
};

struct CrowdVertexOutput {
  @builtin(position) clipPosition: vec4<f32>,
  @location(0) worldPos: vec3<f32>,
  @location(1) worldNormal: vec3<f32>,
  @location(2) uv: vec2<f32>,
  @location(3) colorTint: vec3<f32>,
  @location(4) partAndSkin: vec2<f32>,
  @location(5) viewDepth: f32,
};

@vertex
fn main(input: CrowdVertexInput) -> CrowdVertexOutput {
  var out: CrowdVertexOutput;

  let wIdle = input.animW0.x;
  let wWalk = input.animW0.y;
  let wMarch = input.animW0.z;
  let wChant = input.animW0.w;
  let wCeleb = input.animW1.x;
  let wFear = input.animW1.y;
  let phase = input.animW1.z;
  let amp = max(input.animW1.w, 0.25);

  var p = vec3<f32>(input.position.x * input.instScale.x, input.position.y * input.instScale.y, input.position.z * input.instScale.x);
  var n = input.normal;
  let tag = floor(input.partTag + 0.5);

  // ۱. جهش عمودی بدن در راه رفتن، راهپیمایی، شعار و جشن
  let strideMove = wWalk + wMarch * 1.2;
  let walkBob = abs(sin(phase * 3.2)) * 0.035 * strideMove;
  let idleBreath = sin(phase * 1.3) * 0.01 * wIdle;
  let celebJump = max(0.0, sin(phase * 5.2)) * 0.16 * wCeleb * amp;
  let chantPulse = max(0.0, sin(phase)) * 0.045 * wChant * amp;
  p.y = p.y + walkBob + idleBreath + celebJump + chantPulse;

  // ۲. نوسان پاها و دست‌ها بر اساس برچسب اندام (GPU Skinning سبک و بسیار سریع)
  let legSwing = sin(phase * 3.2) * 0.26 * strideMove;
  if (tag == 5.0) {
    let f = clamp((0.88 * input.instScale.y - p.y) / max(0.2, input.instScale.y), 0.0, 1.0);
    p.z = p.z + legSwing * f;
  } else if (tag == 6.0) {
    let f = clamp((0.88 * input.instScale.y - p.y) / max(0.2, input.instScale.y), 0.0, 1.0);
    p.z = p.z - legSwing * f;
  } else if (tag == 3.0 || tag == 4.0) {
    let side = select(1.0, -1.0, tag == 3.0);
    let shoulderY = 1.38 * input.instScale.y;
    let armDelta = max(0.0, shoulderY - p.y);

    // نوسان عادی دست هنگام راه رفتن یا راهپیمایی
    p.z = p.z - side * legSwing * 0.72 * armDelta;

    // بالا بردن هماهنگ دست‌ها در حالت شعار و جشن (مشت گره‌کرده یا تکان دادن دست)
    let raiseWeight = clamp(wChant * 1.15 + wCeleb * 0.95, 0.0, 1.0);
    if (raiseWeight > 0.01) {
      let pump = sin(phase * select(1.0, 2.2, wCeleb > wChant)) * 0.12 * amp;
      p.y = mix(p.y, shoulderY + armDelta * 0.92 + pump, raiseWeight);
      p.z = p.z + 0.12 * raiseWeight * armDelta;
      p.x = p.x + side * sin(phase * 2.5) * 0.07 * wCeleb * armDelta;
    }

    // حالت ترس: جمع کردن دست‌ها نزدیک سینه و خم شدن
    if (wFear > 0.01) {
      p.z = p.z + 0.14 * wFear;
      p.y = p.y - 0.08 * wFear;
    }
  } else if (tag == 1.0 || tag == 2.0) {
    // حرکت ظریف سر هنگام شعار یا ترس
    p.z = p.z + (0.06 * wFear - 0.03 * wChant);
  }

  let model = mat4x4<f32>(input.modelCol0, input.modelCol1, input.modelCol2, input.modelCol3);
  let worldPos = model * vec4<f32>(p, 1.0);
  let viewPos = camera.view * worldPos;
  let worldNorm = normalize((model * vec4<f32>(n, 0.0)).xyz);

  out.clipPosition = camera.projection * viewPos;
  out.worldPos = worldPos.xyz;
  out.worldNormal = worldNorm;
  out.uv = input.uv;
  out.colorTint = input.colorTint;
  out.partAndSkin = vec2<f32>(tag, input.instScale.z);
  out.viewDepth = -viewPos.z;
  return out;
}
