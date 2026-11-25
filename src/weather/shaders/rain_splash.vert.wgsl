// شیدر راس حلقه‌های پاشش باران روی سطوح افقی زمین
struct CameraUniforms {
  proj: mat4x4<f32>,
  view: mat4x4<f32>,
  camPos: vec4<f32>,
};

@group(0) @binding(0) var<uniform> camera: CameraUniforms;

struct VsIn {
  @location(0) corner: vec2<f32>,        // صفحه افقی [-1..1, -1..1]
  @location(1) splashPosRad: vec4<f32>,  // xyz: موقعیت، w: شعاع بیشینه
  @location(2) splashParams: vec4<f32>,  // x: نسبت عمر [0..1]، y: شدت
};

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) localUv: vec2<f32>,
  @location(1) ageRatio: f32,
  @location(2) intensity: f32,
};

@vertex
fn main(input: VsIn) -> VsOut {
  var out: VsOut;
  let ageRatio = clamp(input.splashParams.x, 0.0, 1.0);
  let radius = input.splashPosRad.w * (0.25 + ageRatio * 1.65);

  let worldPos = vec3<f32>(
    input.splashPosRad.x + input.corner.x * radius,
    input.splashPosRad.y + 0.025,
    input.splashPosRad.z + input.corner.y * radius
  );

  out.pos = camera.proj * camera.view * vec4<f32>(worldPos, 1.0);
  out.localUv = input.corner;
  out.ageRatio = ageRatio;
  out.intensity = input.splashParams.y;
  return out;
}
