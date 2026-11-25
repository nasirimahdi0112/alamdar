// شیدر رأس ذرات و هاله‌های نورانی حجمی چراغ‌های خیابان (Billboard رو به دوربین)

struct CameraUniforms {
  projection: mat4x4<f32>,
  view: mat4x4<f32>,
  position: vec4<f32>,
};

@group(0) @binding(0) var<uniform> camera: CameraUniforms;

struct VertexInput {
  @location(0) quadPos: vec2<f32>,
  @location(1) lightPosSize: vec4<f32>,
};

struct VertexOutput {
  @builtin(position) clipPosition: vec4<f32>,
  @location(0) localUv: vec2<f32>,
  @location(1) alpha: f32,
};

@vertex
fn main(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;

  let right = vec3<f32>(camera.view[0][0], camera.view[1][0], camera.view[2][0]);
  let up = vec3<f32>(camera.view[0][1], camera.view[1][1], camera.view[2][1]);
  let size = input.lightPosSize.w;

  let worldPos = input.lightPosSize.xyz + (right * input.quadPos.x + up * input.quadPos.y) * size;
  output.clipPosition = camera.projection * camera.view * vec4<f32>(worldPos, 1.0);
  output.localUv = input.quadPos * 0.5 + vec2<f32>(0.5);
  output.alpha = clamp(size * 6.0, 0.0, 1.0);

  return output;
}
