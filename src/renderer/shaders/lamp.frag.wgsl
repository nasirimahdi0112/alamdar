// شیدر فرگمنت Instanced برای پایه فلزی چراغ، حباب درخشان لامپ، درختان، نیمکت و چراغ راهنمایی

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
  // color.a حالت رندر را مشخص می‌کند: 0=پایه فلزی/چوب، 1=حباب لامپ درخشان، 2=درخت، 3=تابلو آبی، 4=شیر آتش‌نشانی، 5=چراغ راهنمایی
  color: vec4<f32>,
};

@group(0) @binding(0) var<uniform> camera: CameraUniforms;
@group(0) @binding(1) var<uniform> scene: SceneUniforms;
@group(0) @binding(2) var<uniform> lightsUbo: LightsUniforms;
@group(1) @binding(0) var<uniform> object: ObjectUniforms;
@group(1) @binding(1) var objSampler: sampler;
@group(1) @binding(2) var objTexture: texture_2d<f32>;

struct FragmentInput {
  @location(0) worldNormal: vec3<f32>,
  @location(1) uv: vec2<f32>,
  @location(2) depth: f32,
  @location(3) worldPosition: vec3<f32>,
  @location(4) weight: f32,
  @location(5) instIntensity: f32,
};

@fragment
fn main(input: FragmentInput) -> @location(0) vec4<f32> {
  let mode = object.color.a;
  let fogDensity = lightsUbo.meta.z;
  let fogFactor = clamp(1.0 - exp(-pow(max(input.depth, 0.0) * fogDensity, 1.45)), 0.0, 0.94);

  // حباب لامپ خیابان با نور Emissive قدرتمند برای فعال‌سازی هاله Bloom
  if (mode > 0.5 && mode < 1.5) {
    let glowStrength = max(input.instIntensity, 0.0) * 0.85;
    let bulbCol = vec3<f32>(1.0, 0.92, 0.74) * (0.25 + glowStrength);
    return vec4<f32>(mix(bulbCol, scene.fogColor.rgb, fogFactor * 0.5), 1.0);
  }

  let normal = normalize(input.worldNormal);
  let moonDir = normalize(scene.lightDir.xyz);
  let viewDir = normalize(camera.position.xyz - input.worldPosition);
  let texCol = textureSample(objTexture, objSampler, input.uv).rgb;

  var albedo = texCol * object.color.rgb;
  var emissive = vec3<f32>(0.0);

  if (mode > 1.5 && mode < 2.5) {
    // درخت: تنه قهوه‌ای (weight=0) و شاخ‌وبرگ سبز شبانه (weight=1)
    if (input.weight > 0.5) {
      albedo = vec3<f32>(0.13, 0.27, 0.14) * (0.85 + 0.3 * texCol.g);
    } else {
      albedo = texCol * vec3<f32>(0.48, 0.34, 0.24);
    }
  } else if (mode > 2.5 && mode < 3.5 && input.weight > 0.5) {
    // صفحه آبی تابلوی نام خیابان با خط سفید متنی پروسیجرال
    let textStripe = step(0.35, fract(input.uv.y * 4.0)) * step(0.15, input.uv.x) * step(input.uv.x, 0.85);
    albedo = mix(vec3<f32>(0.09, 0.28, 0.62), vec3<f32>(0.92, 0.95, 1.0), textStripe * 0.65);
    emissive = albedo * 0.14;
  } else if (mode > 3.5 && mode < 4.5) {
    // شیر آتش‌نشانی قرمز
    albedo = vec3<f32>(0.76, 0.12, 0.12) * (0.75 + 0.35 * texCol.r);
  } else if (mode > 4.5 && input.weight > 1.5) {
    // لنزهای چراغ راهنمایی (قرمز/زرد/سبز) مطابق فاز فعلی
    let phase = i32(lightsUbo.meta.w);
    if (input.weight < 2.5) {
      let active = select(0.12, 1.8, phase == 0);
      emissive = vec3<f32>(1.0, 0.16, 0.12) * active;
    } else if (input.weight < 3.5) {
      let active = select(0.12, 1.8, phase == 1);
      emissive = vec3<f32>(1.0, 0.78, 0.14) * active;
    } else {
      let active = select(0.12, 1.8, phase == 2);
      emissive = vec3<f32>(0.14, 0.96, 0.36) * active;
    }
  }

  var lighting = scene.ambientColor.rgb * 1.25 + scene.sunColor.rgb * max(dot(normal, moonDir), 0.0) * 0.45;
  let lightCount = i32(min(lightsUbo.meta.x, 16.0));
  for (var i = 0; i < 16; i = i + 1) {
    if (i >= lightCount) { break; }
    let lPos = lightsUbo.lights[i].posRadius.xyz;
    let lRad = max(lightsUbo.lights[i].posRadius.w, 1.0);
    let toL = lPos - input.worldPosition;
    let dist = length(toL);
    if (dist < lRad * 1.35) {
      let atten = 1.0 / (1.0 + 0.09 * dist * dist);
      let ndl = max(dot(normal, toL / max(dist, 0.001)), 0.0);
      lighting = lighting + lightsUbo.lights[i].colorIntensity.rgb * lightsUbo.lights[i].colorIntensity.w * atten * ndl;
    }
  }

  let halfV = normalize(moonDir + viewDir);
  let spec = pow(max(dot(normal, halfV), 0.0), 36.0) * 0.18;
  let lit = albedo * lighting + scene.sunColor.rgb * spec + emissive;
  return vec4<f32>(mix(lit, scene.fogColor.rgb, fogFactor), 1.0);
}
