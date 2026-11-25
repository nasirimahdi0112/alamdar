// شیدر راس دانه‌های برف با نوسان سینوسی جانبی، چرخش دانه و بیلبورد رو به دوربین
struct CameraUniforms {
  proj: mat4x4<f32>,
  view: mat4x4<f32>,
  camPos: vec4<f32>,
};

struct WeatherUniforms {
  timeWind: vec4<f32>,     // x: زمان، y: شدت، z: فلش، w: پوشش برف
  windDir: vec4<f32>,
  fogColor: vec4<f32>,
};

@group(0) @binding(0) var<uniform> camera: CameraUniforms;
@group(1) @binding(0) var<uniform> weather: WeatherUniforms;

struct VsIn {
  @location(0) corner: vec2<f32>,       // [-1..1, -1..1]
  @location(1) flakePosSize: vec4<f32>, // xyz: موقعیت دانه، w: اندازه
  @location(2) flakeParams: vec4<f32>,  // x: فاز نوسان، y: زاویه چرخش، z: دامنه نوسان، w: شفافیت
};

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) localUv: vec2<f32>,
  @location(1) size: f32,
  @location(2) depth: f32,
  @location(3) alpha: f32,
};

@vertex
fn main(input: VsIn) -> VsOut {
  var out: VsOut;
  let t = weather.timeWind.x;
  let phase = input.flakeParams.x;
  let rot = input.flakeParams.y + t * 1.4;
  let swayAmp = input.flakeParams.z;

  // نوسان پروانه‌ای دانه برف در هوا
  let swayOffset = vec3<f32>(
    sin(t * 2.0 + phase) * swayAmp * 0.25,
    cos(t * 1.3 + phase * 1.7) * 0.05,
    cos(t * 1.8 + phase) * swayAmp * 0.25
  );
  let worldCenter = input.flakePosSize.xyz + swayOffset;

  // چرخش دوبعدی گوشه بیلبورد برای چرخش طبیعی بلور برف
  let c = cos(rot);
  let s = sin(rot);
  let rotCorner = vec2<f32>(
    input.corner.x * c - input.corner.y * s,
    input.corner.x * s + input.corner.y * c
  );

  // استخراج محورهای راست و بالای دوربین از ماتریس View
  let camRight = vec3<f32>(camera.view[0][0], camera.view[1][0], camera.view[2][0]);
  let camUp = vec3<f32>(camera.view[0][1], camera.view[1][1], camera.view[2][1]);
  let size = input.flakePosSize.w * 2.6;

  let worldPos = worldCenter
    + camRight * (rotCorner.x * size)
    + camUp * (rotCorner.y * size);

  let viewPos = camera.view * vec4<f32>(worldPos, 1.0);
  out.pos = camera.proj * viewPos;
  out.localUv = input.corner;
  out.size = input.flakePosSize.w;
  out.depth = -viewPos.z;
  out.alpha = input.flakeParams.w;
  return out;
}
