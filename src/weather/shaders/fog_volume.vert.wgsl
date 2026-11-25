// شیدر راس لایه‌های مه حجمی متحرک روی خیابان‌ها و میدان مرکزی
struct CameraUniforms {
  proj: mat4x4<f32>,
  view: mat4x4<f32>,
  camPos: vec4<f32>,
};

struct WeatherUniforms {
  timeWind: vec4<f32>,
  windDir: vec4<f32>,
  fogColor: vec4<f32>,
};

@group(0) @binding(0) var<uniform> camera: CameraUniforms;
@group(1) @binding(0) var<uniform> weather: WeatherUniforms;

struct VsIn {
  @location(0) corner: vec2<f32>,     // صفحه [-1..1, -1..1]
  @location(1) layerPos: vec4<f32>,   // xyz: مرکز تکه مه، w: مقیاس
  @location(2) layerMeta: vec4<f32>,  // x: چگالی لایه، y: فاز، z: ارتفاع افت، w: فعال
};

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) worldPos: vec3<f32>,
  @location(1) uv: vec2<f32>,
  @location(2) depth: f32,
  @location(3) density: f32,
  @location(4) phase: f32,
};

@vertex
fn main(input: VsIn) -> VsOut {
  var out: VsOut;
  let scale = input.layerPos.w;
  let camRight = vec3<f32>(camera.view[0][0], camera.view[1][0], camera.view[2][0]);
  let camUp = vec3<f32>(0.0, 1.0, 0.0);

  let worldPos = input.layerPos.xyz
    + camRight * (input.corner.x * scale)
    + camUp * ((input.corner.y * 0.5 + 0.5) * scale * 0.38);

  let viewPos = camera.view * vec4<f32>(worldPos, 1.0);
  out.pos = camera.proj * viewPos;
  out.worldPos = worldPos;
  out.uv = input.corner * 0.5 + vec2<f32>(0.5);
  out.depth = -viewPos.z;
  out.density = input.layerMeta.x * weather.fogColor.a;
  out.phase = input.layerMeta.y;
  return out;
}
