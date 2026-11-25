// شیدر راس قطرات باران با Instancing روی GPU و کشیدگی بر اساس سرعت و جهت باد
struct CameraUniforms {
  proj: mat4x4<f32>,
  view: mat4x4<f32>,
  camPos: vec4<f32>,
};

struct WeatherUniforms {
  timeWind: vec4<f32>,     // x: زمان، y: شدت باران، z: فلش رعد، w: خیسی
  windDir: vec4<f32>,      // xyz: بردار باد، w: زاویه باران
  fogColor: vec4<f32>,     // rgb: رنگ مه، a: چگالی مه
};

@group(0) @binding(0) var<uniform> camera: CameraUniforms;
@group(1) @binding(0) var<uniform> weather: WeatherUniforms;

struct VsIn {
  @location(0) corner: vec2<f32>,      // گوشه بیلبورد [-0.5..0.5, 0..1]
  @location(1) dropPosSize: vec4<f32>, // xyz: موقعیت قطره، w: اندازه
  @location(2) dropVelAlpha: vec4<f32>,// xyz: سرعت قطره، w: شفافیت
};

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) speedFactor: f32,
  @location(2) depth: f32,
  @location(3) alpha: f32,
};

@vertex
fn main(input: VsIn) -> VsOut {
  var out: VsOut;
  let worldCenter = input.dropPosSize.xyz;
  let size = input.dropPosSize.w;
  let vel = input.dropVelAlpha.xyz + weather.windDir.xyz * 0.25;
  let speed = max(length(vel), 1.0);
  let fallDir = normalize(vel);

  // ساخت محورهای بیلبورد کشیده در راستای مسیر سقوط قطره
  let toCam = normalize(camera.camPos.xyz - worldCenter);
  let rightAxis = normalize(cross(toCam, fallDir));

  let width = size * 0.42;
  let streakLen = clamp(size * speed * 1.45, 0.16, 0.92);
  let worldPos = worldCenter
    + rightAxis * (input.corner.x * width)
    - fallDir * (input.corner.y * streakLen);

  let viewPos = camera.view * vec4<f32>(worldPos, 1.0);
  out.pos = camera.proj * viewPos;
  out.uv = vec2<f32>(input.corner.x + 0.5, input.corner.y);
  out.speedFactor = clamp((speed - 6.0) / 8.0, 0.25, 1.0);
  out.depth = -viewPos.z;
  out.alpha = input.dropVelAlpha.w;
  return out;
}
