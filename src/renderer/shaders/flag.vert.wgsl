// شیدر رأس پرچم با خواندن موقعیت و نرمال فیزیک پارچه از Storage Buffer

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

struct PhysicsVertex {
  position: vec4<f32>,
  normal: vec4<f32>,
};

@group(0) @binding(0) var<uniform> camera: CameraUniforms;
@group(0) @binding(1) var<uniform> scene: SceneUniforms;
@group(1) @binding(0) var<uniform> object: ObjectUniforms;
@group(2) @binding(0) var<storage, read> physicsVertices: array<PhysicsVertex>;

struct VertexInput {
  @builtin(vertex_index) vertexIndex: u32,
  @location(0) basePosition: vec3<f32>,
  @location(1) baseNormal: vec3<f32>,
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

  let phys = physicsVertices[input.vertexIndex];

  // استفاده مستقیم از موقعیت و نرمال دقیق شبیه‌سازی آیرودینامیک پارچه بدون لرزش مصنوعی
  let useSim = select(0.0, 1.0, length(phys.position.xyz) > 0.0001 || input.weight > 0.0);
  let localPos = mix(input.basePosition, phys.position.xyz, useSim);
  let localNorm = normalize(mix(input.baseNormal, phys.normal.xyz, useSim));

  let worldPos = object.model * vec4<f32>(localPos, 1.0);
  let viewPos = camera.view * worldPos;
  output.clipPosition = camera.projection * viewPos;
  output.worldNormal = normalize((object.model * vec4<f32>(localNorm, 0.0)).xyz);
  output.uv = input.uv;
  output.depth = -viewPos.z;
  output.worldPosition = worldPos.xyz;
  output.weight = input.weight;

  return output;
}
