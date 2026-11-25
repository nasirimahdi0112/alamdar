// شیدر پاس عمق سایه (Shadow Depth) برای افراد نزدیک جمعیت (<۵۰ متر از دوربین)

struct ShadowLightUniforms {
  lightViewProj: mat4x4<f32>,
};

@group(0) @binding(0) var<uniform> shadowLight: ShadowLightUniforms;

struct CrowdShadowInput {
  @location(0) position: vec3<f32>,
  @location(1) normal: vec3<f32>,
  @location(2) uv: vec2<f32>,
  @location(3) partTag: f32,
  @location(4) modelCol0: vec4<f32>,
  @location(5) modelCol1: vec4<f32>,
  @location(6) modelCol2: vec4<f32>,
  @location(7) modelCol3: vec4<f32>,
  @location(8) animW0: vec4<f32>,
  @location(9) animW1: vec4<f32>,
  @location(10) colorTint: vec3<f32>,
  @location(11) instScale: vec3<f32>,
};

@vertex
fn main(input: CrowdShadowInput) -> @builtin(position) vec4<f32> {
  let wChant = input.animW0.w;
  let wCeleb = input.animW1.x;
  let phase = input.animW1.z;
  let tag = floor(input.partTag + 0.5);

  var p = vec3<f32>(input.position.x * input.instScale.x, input.position.y * input.instScale.y, input.position.z * input.instScale.x);
  let jump = max(0.0, sin(phase * 5.2)) * 0.14 * wCeleb;
  p.y = p.y + jump;
  if (tag == 3.0 || tag == 4.0) {
    let raiseW = clamp(wChant + wCeleb, 0.0, 1.0);
    let shoulderY = 1.38 * input.instScale.y;
    let armDelta = max(0.0, shoulderY - p.y);
    p.y = mix(p.y, shoulderY + armDelta * 0.9, raiseW);
  }

  let model = mat4x4<f32>(input.modelCol0, input.modelCol1, input.modelCol2, input.modelCol3);
  return shadowLight.lightViewProj * (model * vec4<f32>(p, 1.0));
}
