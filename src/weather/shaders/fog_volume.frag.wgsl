// شیدر فرگمنت مه حجمی: محاسبه چگالی با فاصله و ارتفاع و بافت ابرمانند متحرک
struct WeatherUniforms {
  timeWind: vec4<f32>,
  windDir: vec4<f32>,
  fogColor: vec4<f32>,
};

@group(1) @binding(0) var<uniform> weather: WeatherUniforms;

struct FsIn {
  @location(0) worldPos: vec3<f32>,
  @location(1) uv: vec2<f32>,
  @location(2) depth: f32,
  @location(3) density: f32,
  @location(4) phase: f32,
};

fn fogNoise(p: vec2<f32>) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * (3.0 - 2.0 * f);
  let a = fract(sin(dot(i, vec2<f32>(127.1, 311.7))) * 43758.5453);
  let b = fract(sin(dot(i + vec2<f32>(1.0, 0.0), vec2<f32>(127.1, 311.7))) * 43758.5453);
  let c = fract(sin(dot(i + vec2<f32>(0.0, 1.0), vec2<f32>(127.1, 311.7))) * 43758.5453);
  let d = fract(sin(dot(i + vec2<f32>(1.0, 1.0), vec2<f32>(127.1, 311.7))) * 43758.5453);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

@fragment
fn main(input: FsIn) -> @location(0) vec4<f32> {
  let radial = length((input.uv - vec2<f32>(0.5)) * 2.0);
  if (radial > 1.0) {
    discard;
  }

  let drift = vec2<f32>(weather.timeWind.x * 0.14 + input.phase, weather.timeWind.x * 0.06);
  let n1 = fogNoise(input.uv * 3.5 + drift);
  let n2 = fogNoise(input.uv * 7.2 - drift * 0.7);
  let wisp = clamp(n1 * 0.65 + n2 * 0.35, 0.0, 1.0);

  // کاهش چگالی با ارتفاع و فاصله نرم
  let heightFactor = exp(-max(input.worldPos.y, 0.0) / 2.2);
  let distFactor = smoothstep(2.0, 16.0, input.depth) * (1.0 - smoothstep(65.0, 115.0, input.depth));
  let edgeFade = smoothstep(1.0, 0.18, radial);

  let flashTint = vec3<f32>(0.42, 0.50, 0.68) * weather.timeWind.z * 0.35;
  let fogRgb = weather.fogColor.rgb + vec3<f32>(0.06, 0.07, 0.10) + flashTint;
  let alpha = clamp(edgeFade * wisp * heightFactor * distFactor * input.density * 0.34, 0.0, 0.42);
  if (alpha < 0.008) {
    discard;
  }

  return vec4<f32>(fogRgb, alpha);
}
