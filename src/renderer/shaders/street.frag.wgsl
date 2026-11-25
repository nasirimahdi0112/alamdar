// شیدر فرگمنت خیابان و پیاده‌رو با نرمال‌مپ پروسیجرال ترک‌ها، بازتاب شبانه مرطوب، ۱۶ چراغ و مه ارتفاعی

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

struct PointLight {
  posRadius: vec4<f32>,
  colorIntensity: vec4<f32>,
};

struct LightsUniforms {
  meta: vec4<f32>,
  lights: array<PointLight, 16>,
};

struct ObjectUniforms {
  model: mat4x4<f32>,
  color: vec4<f32>,
};

@group(0) @binding(0) var<uniform> camera: CameraUniforms;
@group(0) @binding(1) var<uniform> scene: SceneUniforms;
@group(0) @binding(2) var<uniform> lightsUbo: LightsUniforms;
@group(1) @binding(0) var<uniform> object: ObjectUniforms;
@group(1) @binding(1) var streetSampler: sampler;
@group(1) @binding(2) var streetTexture: texture_2d<f32>;

struct FragmentInput {
  @location(0) worldNormal: vec3<f32>,
  @location(1) uv: vec2<f32>,
  @location(2) depth: f32,
  @location(3) worldPosition: vec3<f32>,
};

@fragment
fn main(input: FragmentInput) -> @location(0) vec4<f32> {
  let texCol = textureSample(streetTexture, streetSampler, input.uv).rgb;
  let isAsphalt = object.color.a < 0.5;

  // تخمین نرمال‌مپ ریزسطح برای ترک‌ها و زبری آسفالت
  let bumpX = sin(input.worldPosition.x * 9.0 + input.worldPosition.z * 3.0) * 0.045;
  let bumpZ = cos(input.worldPosition.z * 9.0 - input.worldPosition.x * 4.0) * 0.045;
  let normal = normalize(input.worldNormal + vec3<f32>(bumpX, 0.0, bumpZ));

  let viewDir = normalize(camera.position.xyz - input.worldPosition);
  let moonDir = normalize(scene.lightDir.xyz);

  // رطوبت ملایم شبانه آسفالت برای بازتاب کشیده چراغ‌های خیابان
  let wetness = select(0.18, 0.42 + 0.25 * sin(input.worldPosition.x * 0.22) * cos(input.worldPosition.z * 0.22), isAsphalt);
  let shininess = select(18.0, 42.0, isAsphalt);

  var totalDiff = scene.ambientColor.rgb * 1.15 + scene.sunColor.rgb * max(dot(normal, moonDir), 0.0) * 0.34;
  var totalSpec = vec3<f32>(0.0);

  // جمع‌بندی نور ۱۶ چراغ نزدیک و هاله حجمی ملایم روی سطح مرطوب خیابان
  let lightCount = i32(min(lightsUbo.meta.x, 16.0));
  for (var i = 0; i < 16; i = i + 1) {
    if (i >= lightCount) { break; }
    let lPos = lightsUbo.lights[i].posRadius.xyz;
    let lRad = max(lightsUbo.lights[i].posRadius.w, 1.0);
    let lCol = lightsUbo.lights[i].colorIntensity.rgb;
    let lInt = lightsUbo.lights[i].colorIntensity.w;

    let toL = lPos - input.worldPosition;
    let dist = length(toL);
    if (dist < lRad * 1.55) {
      let lDir = toL / max(dist, 0.001);
      let atten = 1.0 / (1.0 + 0.08 * dist * dist);
      let edgeFade = clamp(1.0 - dist / (lRad * 1.55), 0.0, 1.0);
      let ndl = max(dot(normal, lDir), 0.0);
      let contrib = lCol * lInt * atten * edgeFade;
      totalDiff = totalDiff + contrib * ndl * 1.15;

      let halfV = normalize(lDir + viewDir);
      let sp = pow(max(dot(normal, halfV), 0.0), shininess) * wetness;
      totalSpec = totalSpec + contrib * sp;
    }
  }

  // روشنایی گرم ملایم پیرامون پایه میله پرچم در میدان مرکزی
  let plazaDist = length(input.worldPosition.xz);
  let plazaGlow = vec3<f32>(0.98, 0.80, 0.54) * exp(-plazaDist * 0.14) * 0.42;

  let lit = texCol * object.color.rgb * (totalDiff + plazaGlow) + totalSpec;

  // مه خطی + مه نمایی + مه رطوبت سطح خیابان
  let fogDensity = lightsUbo.meta.z;
  let expFog = 1.0 - exp(-pow(max(input.depth, 0.0) * fogDensity, 1.4));
  let linearFog = clamp((input.depth - 50.0) / 250.0, 0.0, 1.0) * 0.45;
  let fogFactor = clamp(max(expFog, linearFog), 0.0, 0.96);

  return vec4<f32>(mix(lit, scene.fogColor.rgb, fogFactor), 1.0);
}
