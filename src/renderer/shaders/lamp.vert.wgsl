// شیدر رأس Instanced برای چراغ‌های خیابان و مبلمان شهری با چرخش، مقیاس و تکان ملایم درختان در باد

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

@group(0) @binding(0) var<uniform> camera: CameraUniforms;
@group(0) @binding(1) var<uniform> scene: SceneUniforms;

struct VertexInput {
  @location(0) position: vec3<f32>,
  @location(1) normal: vec3<f32>,
  @location(2) uv: vec2<f32>,
  @location(3) weight: f32,
  // داده‌های Instanced: posRot = (x, y, z, rotY), scaleParam = (scale, intensityOrVariant, flag, extra)
  @location(4) instPosRot: vec4<f32>,
  @location(5) instParams: vec4<f32>,
};

struct VertexOutput {
  @builtin(position) clipPosition: vec4<f32>,
  @location(0) worldNormal: vec3<f32>,
  @location(1) uv: vec2<f32>,
  @location(2) depth: f32,
  @location(3) worldPosition: vec3<f32>,
  @location(4) weight: f32,
  @location(5) instIntensity: f32,
};

@vertex
fn main(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;

  let rotY = input.instPosRot.w;
  let scale = max(input.instParams.x, 0.01);
  let c = cos(rotY);
  let s = sin(rotY);

  var localPos = input.position * scale;

  // نوسان بسیار ملایم شاخ‌وبرگ درختان در باد شبانه (برای رئوس دارای weight == 1 در مش درخت)
  if (input.weight > 0.5 && input.weight < 1.5 && input.instParams.z < 0.5 && input.position.y > 2.2) {
    let t = scene.timeAndWind.x;
    let windStr = min(scene.timeAndWind.y, 8.0);
    let sway = sin(t * 2.1 + input.instPosRot.x * 0.4 + input.instPosRot.z * 0.3) * 0.045 * windStr;
    localPos.x = localPos.x + scene.windDirection.x * sway * (input.position.y - 2.0) * 0.35;
    localPos.z = localPos.z + scene.windDirection.z * sway * (input.position.y - 2.0) * 0.35;
  }

  let worldX = localPos.x * c + localPos.z * s + input.instPosRot.x;
  let worldY = localPos.y + input.instPosRot.y;
  let worldZ = -localPos.x * s + localPos.z * c + input.instPosRot.z;

  let worldPos = vec4<f32>(worldX, worldY, worldZ, 1.0);
  let viewPos = camera.view * worldPos;
  output.clipPosition = camera.projection * viewPos;
  output.worldNormal = normalize(vec3<f32>(
    input.normal.x * c + input.normal.z * s,
    input.normal.y,
    -input.normal.x * s + input.normal.z * c
  ));
  output.uv = input.uv;
  output.depth = -viewPos.z;
  output.worldPosition = worldPos.xyz;
  output.weight = input.weight;
  output.instIntensity = input.instParams.y;

  return output;
}
