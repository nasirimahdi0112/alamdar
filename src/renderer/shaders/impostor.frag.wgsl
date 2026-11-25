// شیدر قطعه بیلبورد Impostor: نمونه‌برداری از اطلس چندزاویه، آلفا تست و مه شبانه

struct SceneUniforms {
  timeAndWind: vec4<f32>,
  windDirection: vec4<f32>,
  lightDirection: vec4<f32>,
  ambientColor: vec4<f32>,
  sunColor: vec4<f32>,
  fogColor: vec4<f32>,
};

struct LightData {
  posRadius: vec4<f32>,
  colorIntensity: vec4<f32>,
};

struct LightsUniforms {
  meta: vec4<f32>,
  lights: array<LightData, 16>,
};

@group(0) @binding(1) var<uniform> scene: SceneUniforms;
@group(0) @binding(2) var<uniform> lightBuf: LightsUniforms;

@group(1) @binding(0) var impSampler: sampler;
@group(1) @binding(1) var impTexture: texture_2d<f32>;

struct ImpostorFragmentInput {
  @location(0) uv: vec2<f32>,
  @location(1) tint: vec3<f32>,
  @location(2) viewDepth: f32,
};

@fragment
fn main(input: ImpostorFragmentInput) -> @location(0) vec4<f32> {
  let tex = textureSample(impTexture, impSampler, input.uv);
  if (tex.a < 0.35) {
    discard;
  }

  let baseCol = tex.rgb * mix(vec3<f32>(1.0), input.tint * 1.85, 0.55);
  let ambient = scene.ambientColor.rgb * 1.55 + scene.sunColor.rgb * 0.42;
  let lit = baseCol * ambient;

  let fogDensity = max(lightBuf.meta.z, 0.012);
  let fogFactor = clamp(1.0 - exp(-pow(max(input.viewDepth, 0.0) * fogDensity, 1.42)), 0.0, 0.94);
  let finalColor = mix(lit, scene.fogColor.rgb, fogFactor);
  return vec4<f32>(finalColor, 1.0);
}
