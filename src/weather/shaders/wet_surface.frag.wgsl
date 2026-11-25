// شیدر فرگمنت سطوح خیس: نمونه‌برداری از بافت پایه و نقشه خیسی، تیره‌تر شدن سطح و افزایش بازتاب
struct WeatherSurfaceUniforms {
  camPosWetness: vec4<f32>,  // xyz: موقعیت دوربین، w: شدت خیسی سراسری
  lightDirFlash: vec4<f32>,  // xyz: جهت نور مهتاب، w: شدت فلش رعد
  skyColor: vec4<f32>,       // rgb: رنگ آسمان شب، a: پوشش برف
};

@group(0) @binding(0) var uSampler: sampler;
@group(0) @binding(1) var uBaseTex: texture_2d<f32>;
@group(0) @binding(2) var uWetnessMap: texture_2d<f32>;
@group(0) @binding(3) var<uniform> uSurface: WeatherSurfaceUniforms;

struct FsIn {
  @location(0) worldPos: vec3<f32>,
  @location(1) worldNorm: vec3<f32>,
  @location(2) uv: vec2<f32>,
};

@fragment
fn main(input: FsIn) -> @location(0) vec4<f32> {
  let baseCol = textureSample(uBaseTex, uSampler, input.uv).rgb;
  let mapUv = clamp(input.worldPos.xz / 400.0 + vec2<f32>(0.5), vec2<f32>(0.0), vec2<f32>(1.0));
  let sampledWet = textureSample(uWetnessMap, uSampler, mapUv).r;
  let wetness = clamp(max(sampledWet, uSurface.camPosWetness.w), 0.0, 1.0);

  // سطوح خیس تیره‌تر و اشباع‌تر می‌شوند و بازتاب آینه‌ای قوی‌تری پیدا می‌کنند
  let darkened = mix(baseCol, baseCol * 0.56, wetness);
  let n = normalize(input.worldNorm);
  let v = normalize(uSurface.camPosWetness.xyz - input.worldPos);
  let l = normalize(uSurface.lightDirFlash.xyz);
  let h = normalize(l + v);

  let fresnel = pow(1.0 - max(dot(n, v), 0.0), 4.0);
  let shininess = mix(16.0, 128.0, wetness);
  let spec = pow(max(dot(n, h), 0.0), shininess) * (0.2 + wetness * 1.15);
  let skyRefl = uSurface.skyColor.rgb * fresnel * wetness * 0.72;
  let flashBoost = vec3<f32>(0.75, 0.85, 1.0) * uSurface.lightDirFlash.w * 0.25;

  let snowMix = clamp(uSurface.skyColor.a * max(n.y, 0.0), 0.0, 0.85);
  let finalRgb = mix(darkened + skyRefl + vec3<f32>(spec) + flashBoost, vec3<f32>(0.84, 0.89, 0.96), snowMix);

  return vec4<f32>(finalRgb, 1.0);
}
