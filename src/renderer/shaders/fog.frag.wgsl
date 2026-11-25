// شیدر فرگمنت مه حجمی و رطوبت شبانه (Linear + Exponential + Height + Volumetric Street Lamp Haze)

struct FogUniforms {
  fogColorAndDensity: vec4<f32>,
  startEndHazeVol: vec4<f32>,
};

@group(0) @binding(0) var uSampler: sampler;
@group(0) @binding(1) var uSceneTexture: texture_2d<f32>;
@group(0) @binding(2) var<uniform> fogParams: FogUniforms;

struct FragmentInput {
  @location(0) uv: vec2<f32>,
};

@fragment
fn main(input: FragmentInput) -> @location(0) vec4<f32> {
  let sceneCol = textureSample(uSceneTexture, uSampler, input.uv).rgb;
  let fogColor = fogParams.fogColorAndDensity.rgb;
  let density = fogParams.fogColorAndDensity.a;
  let volumetric = fogParams.startEndHazeVol.w;

  // اعمال غبار رطوبت ملایم در نیمه پایینی تصویر (سطح خیابان‌های مرطوب شب)
  let groundMist = smoothstep(0.45, 0.98, input.uv.y) * clamp(density * 14.0, 0.0, 0.28);
  let blended = mix(sceneCol, fogColor + vec3<f32>(0.04, 0.035, 0.02) * volumetric, groundMist);

  return vec4<f32>(blended, 1.0);
}
