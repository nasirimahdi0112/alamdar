// شیدر فرگمنت زمین سنگفرش تکرارشونده و سطح فلزی میله پرچم با مه شب

struct CameraUniforms {
  projection: mat4x4<f32>,
  view: mat4x4<f32>,
  position: vec4<f32>,
};

struct SceneUniforms {
  timeAndWind: vec4<f32>,
  windDirection: vec4<f32>,
  lightDir: vec4<f32>,
  ambientColor: vec4<f32>,
  sunColor: vec4<f32>,
  fogColor: vec4<f32>,
};

struct ObjectUniforms {
  model: mat4x4<f32>,
  color: vec4<f32>,
};

@group(0) @binding(0) var<uniform> camera: CameraUniforms;
@group(0) @binding(1) var<uniform> scene: SceneUniforms;
@group(1) @binding(0) var<uniform> object: ObjectUniforms;
@group(1) @binding(1) var groundSampler: sampler;
@group(1) @binding(2) var groundTexture: texture_2d<f32>;

struct FragmentInput {
  @location(0) worldPosition: vec3<f32>,
  @location(1) worldNormal: vec3<f32>,
  @location(2) uv: vec2<f32>,
  @location(3) depth: f32,
};

@fragment
fn main(input: FragmentInput) -> @location(0) vec4<f32> {
  let normal = normalize(input.worldNormal);
  let lightDir = normalize(scene.lightDir.xyz);
  let viewDir = normalize(camera.position.xyz - input.worldPosition);
  let halfVec = normalize(lightDir + viewDir);

  let isMetallicPole = object.color.a > 0.5;

  // تکرار بافت سنگفرش بر اساس مختصات جهانی برای زمین
  let tiledUv = input.worldPosition.xz * 0.42;
  let texColor = textureSample(groundTexture, groundSampler, tiledUv).rgb;

  var albedo = texColor * object.color.rgb;
  var specPower = 18.0;
  var specIntensity = 0.22;

  if (isMetallicPole) {
    // متریال فلزی نقره‌ای/خاکستری میله پرچم با بازتاب قوی‌تر
    albedo = object.color.rgb;
    specPower = 64.0;
    specIntensity = 0.72;
  }

  let diffuse = max(dot(normal, lightDir), 0.0);
  let spec = pow(max(dot(normal, halfVec), 0.0), specPower) * specIntensity;

  // نور ملایم فانوس پای میله روی سنگفرش اطراف
  let distToPole = length(input.worldPosition.xz);
  let baseGlow = exp(-distToPole * 0.24) * 0.34;
  let warmGlow = vec3<f32>(0.95, 0.75, 0.48) * baseGlow;

  var litColor = albedo * (scene.ambientColor.rgb + scene.sunColor.rgb * diffuse * 0.85 + warmGlow);
  litColor = litColor + scene.sunColor.rgb * spec;

  // مه غلیظ‌تر در افق زمین برای ادغام نرم با آسمان شب
  let fogDensity = scene.ambientColor.a * 1.15;
  let fogFactor = clamp(1.0 - exp(-pow(max(input.depth, 0.0) * fogDensity, 1.5)), 0.0, 0.98);
  let finalColor = mix(litColor, scene.fogColor.rgb, fogFactor);

  return vec4<f32>(finalColor, 1.0);
}
