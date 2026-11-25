// شیدر راس خطوط شاخه‌دار رعد و برق در آسمان طوفانی
struct CameraUniforms {
  proj: mat4x4<f32>,
  view: mat4x4<f32>,
  camPos: vec4<f32>,
};

struct WeatherUniforms {
  timeWind: vec4<f32>,     // z: شدت فلش سراسری
  windDir: vec4<f32>,
  fogColor: vec4<f32>,
};

@group(0) @binding(0) var<uniform> camera: CameraUniforms;
@group(1) @binding(0) var<uniform> weather: WeatherUniforms;

struct VsIn {
  @location(0) worldPos: vec3<f32>,
  @location(1) params: vec4<f32>, // x: روشنایی سگمنت، y: ضخامت، z: لبه [-1..1]، w: عمر نرمال
};

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) intensity: f32,
  @location(1) edgeDist: f32,
  @location(2) ageRatio: f32,
};

@vertex
fn main(input: VsIn) -> VsOut {
  var out: VsOut;
  let camRight = vec3<f32>(camera.view[0][0], camera.view[1][0], camera.view[2][0]);
  let expandedPos = input.worldPos + camRight * (input.params.z * input.params.y);

  out.pos = camera.proj * camera.view * vec4<f32>(expandedPos, 1.0);
  out.intensity = input.params.x * max(0.35, weather.timeWind.z);
  out.edgeDist = abs(input.params.z);
  out.ageRatio = input.params.w;
  return out;
}
