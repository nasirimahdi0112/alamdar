// شیدر فرگمنت چاله‌های آب روی زمین: دایره نامنظم، بازتاب آسمان و چراغ‌ها و موج‌های برخورد قطره باران
struct CameraUniforms {
  proj: mat4x4<f32>,
  view: mat4x4<f32>,
  camPos: vec4<f32>,
};

struct WeatherUniforms {
  timeWind: vec4<f32>,     // x: زمان، y: شدت باران، z: فلش رعد، w: خیسی
  windDir: vec4<f32>,
  fogColor: vec4<f32>,
};

@group(0) @binding(0) var<uniform> camera: CameraUniforms;
@group(1) @binding(0) var<uniform> weather: WeatherUniforms;

struct FsIn {
  @location(0) localUv: vec2<f32>,
  @location(1) worldPos: vec3<f32>,
  @location(2) depth: f32,
  @location(3) puddleDepth: f32,
  @location(4) ripplePhase: f32,
};

@fragment
fn main(input: FsIn) -> @location(0) vec4<f32> {
  let angle = atan2(input.localUv.y, input.localUv.x);
  // شکل نامنظم طبیعی لبه‌های چاله آب
  let irregularRadius = 0.78
    + sin(angle * 3.0 + input.ripplePhase) * 0.11
    + cos(angle * 5.0 - input.ripplePhase * 1.3) * 0.07;
  let r = length(input.localUv);
  if (r > irregularRadius) {
    discard;
  }

  let t = weather.timeWind.x;
  let rainInt = weather.timeWind.y;
  let ripple = sin(r * 26.0 - t * 9.5 + input.ripplePhase * 6.0) * 0.5 + 0.5;
  let ripple2 = sin(length(input.localUv - vec2<f32>(0.25, -0.2)) * 22.0 - t * 8.0) * 0.5 + 0.5;
  let wave = mix(0.0, (ripple * 0.6 + ripple2 * 0.4), rainInt);

  let n = normalize(vec3<f32>((wave - 0.5) * 0.14, 1.0, (ripple2 - 0.5) * 0.14));
  let viewDir = normalize(camera.camPos.xyz - input.worldPos);
  let fresnel = clamp(0.28 + pow(1.0 - max(dot(n, viewDir), 0.0), 3.0) * 0.72, 0.25, 0.98);

  // بازتاب آسمان شب و هاله گرم چراغ‌های خیابان روی آب چاله
  let skyRefl = vec3<f32>(0.10, 0.15, 0.28) + vec3<f32>(0.45, 0.58, 0.82) * weather.timeWind.z * 0.45;
  let lampGlow = vec3<f32>(0.98, 0.74, 0.38) * (0.26 + wave * 0.35) * smoothstep(0.95, 0.1, r);
  let color = mix(vec3<f32>(0.03, 0.04, 0.07), skyRefl + lampGlow, fresnel);

  let edgeSoft = smoothstep(irregularRadius, irregularRadius * 0.62, r);
  let distFade = 1.0 - smoothstep(45.0, 95.0, input.depth);
  let alpha = clamp(edgeSoft * (0.35 + input.puddleDepth * 0.55) * distFade, 0.0, 0.84);
  if (alpha < 0.01) {
    discard;
  }

  return vec4<f32>(color, alpha);
}
