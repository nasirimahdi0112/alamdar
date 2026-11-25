// شیدر رأس ساختمان‌های شهری ایران با پشتیبانی از وزن پنجره‌های روشن و نرمال جهانی

struct CameraUniforms {
  projection: mat4x4<f32>,
  view: mat4x4<f32>,
  position: vec4<f32>,
};

struct SceneUniforms {
  timeAndWind: vec4<f32>,
  windDirection: vec4<f32>,
  lightDir: vec4<f32>,
  ambientColor: vec4<f32>,
  sunColor: vec4<f32>,
  fogColor: vec4<f32>,
};

struct ObjectUniforms {
  model: mat4x4<f32>,
  color: vec4<f32>,
};

@group(0) @binding(0) var<uniform> camera: CameraUniforms;
@group(0) @binding(1) var<uniform> scene: SceneUniforms;
@group(1) @binding(0) var<uniform> object: ObjectUniforms;

struct VertexInput {
  @location(0) position: vec3<f32>,
  @location(1) normal: vec3<f32>,
  @location(2) uv: vec2<f32>,
  @location(3) weight: f32,
};

struct VertexOutput {
  @builtin(position) clipPosition: vec4<f32>,
  @location(0) worldNormal: vec3<f32>,
  @location(1) uv: vec2<f32>,
  @location(2) depth: f32,
  @location(3) worldPosition: vec3<f32>,
  @location(4) weight: f32,
};

@vertex
fn main(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;

  let worldPos = object.model * vec4<f32>(input.position, 1.0);
  let viewPos = camera.view * worldPos;
  output.clipPosition = camera.projection * viewPos;
  output.worldNormal = normalize((object.model * vec4<f32>(input.normal, 0.0)).xyz);
  output.uv = input.uv;
  output.depth = -viewPos.z;
  output.worldPosition = worldPos.xyz;
  output.weight = input.weight;

  return output;
}
