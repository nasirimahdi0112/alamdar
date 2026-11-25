// شیدر فرگمنت قطرات باران: رندر خط باریک سفید-آبی کم‌رنگ با شفافیت وابسته به سرعت و بلوم ملایم
struct WeatherUniforms {
  timeWind: vec4<f32>,
  windDir: vec4<f32>,
  fogColor: vec4<f32>,
};

@group(1) @binding(0) var<uniform> weather: WeatherUniforms;

struct FsIn {
  @location(0) uv: vec2<f32>,
  @location(1) speedFactor: f32,
  @location(2) depth: f32,
  @location(3) alpha: f32,
};

@fragment
fn main(input: FsIn) -> @location(0) vec4<f32> {
  let centerDist = abs(input.uv.x - 0.5) * 2.0;
  let core = smoothstep(1.0, 0.08, centerDist);
  let tipFade = smoothstep(0.0, 0.18, input.uv.y) * smoothstep(1.0, 0.25, input.uv.y);

  // رنگ سفید-آبی کم‌رنگ که در لحظه رعد و برق روشن‌تر می‌شود
  let flashBoost = 1.0 + weather.timeWind.z * 0.45;
  let baseColor = vec3<f32>(0.76, 0.87, 1.0) * flashBoost;

  // کاهش نرم در فواصل دور برای جلوگیری از تراکم بیش از حد بصری
  let distFade = clamp(1.0 - input.depth / 52.0, 0.08, 1.0);
  let finalAlpha = core * tipFade * (0.28 + input.speedFactor * 0.42) * input.alpha * distFade;
  if (finalAlpha < 0.01) {
    discard;
  }

  return vec4<f32>(baseColor * (1.0 + core * 0.28), finalAlpha);
}
