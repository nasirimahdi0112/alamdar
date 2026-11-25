// شیدر قطعه جمعیت: رنگ‌آمیزی لباس/پوست/مو، نورپردازی PBR شبانه، ۱۶ نور شهری، سایه تماس، Rim Lighting و مه

struct CameraUniforms {
  projection: mat4x4<f32>,
  view: mat4x4<f32>,
  cameraPosition: vec4<f32>,
};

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

@group(0) @binding(0) var<uniform> camera: CameraUniforms;
@group(0) @binding(1) var<uniform> scene: SceneUniforms;
@group(0) @binding(2) var<uniform> lightBuf: LightsUniforms;

struct CrowdFragmentInput {
  @location(0) worldPos: vec3<f32>,
  @location(1) worldNormal: vec3<f32>,
  @location(2) uv: vec2<f32>,
  @location(3) colorTint: vec3<f32>,
  @location(4) partAndSkin: vec2<f32>,
  @location(5) viewDepth: f32,
};

@fragment
fn main(input: CrowdFragmentInput) -> @location(0) vec4<f32> {
  let n = normalize(input.worldNormal);
  let lDir = normalize(scene.lightDirection.xyz);
  let vDir = normalize(camera.cameraPosition.xyz - input.worldPos);
  let hVec = normalize(lDir + vDir);

  let tag = floor(input.partAndSkin.x + 0.5);
  let skinTone = clamp(input.partAndSkin.y, 0.0, 1.0);

  // تعیین رنگ پایه بر اساس بخش بدن (تنه/بازو=رنگ لباس، پا=شلوار تیره، سر=پوست، مو/روسری)
  let skinColor = mix(vec3<f32>(0.92, 0.76, 0.64), vec3<f32>(0.68, 0.49, 0.37), skinTone);
  let hairColor = mix(vec3<f32>(0.10, 0.09, 0.09), vec3<f32>(0.45, 0.43, 0.41), fract(skinTone * 3.7) * 0.45);
  let pantsColor = input.colorTint * 0.48 + vec3<f32>(0.05, 0.06, 0.08);

  var albedo = input.colorTint;
  if (tag == 1.0) {
    albedo = skinColor;
  } else if (tag == 2.0) {
    albedo = hairColor;
  } else if (tag == 5.0 || tag == 6.0) {
    albedo = pantsColor;
  }

  // بافت ریز پارچه روی لباس برای افزایش حس طبیعی بدون نیاز به نمونه‌برداری سنگین
  let weave = 0.94 + 0.06 * sin(input.uv.x * 48.0) * sin(input.uv.y * 48.0);
  albedo = albedo * weave;

  // نورپردازی پایه ماه و محیط شب + ۱۶ منبع نور پویای چراغ‌های خیابان
  let ndl = max(dot(n, lDir), 0.0);
  var diffuse = scene.ambientColor.rgb * 1.48 + scene.sunColor.rgb * ndl * 0.65;
  var specular = vec3<f32>(0.0);

  let count = min(i32(lightBuf.meta.x + 0.5), 16);
  for (var i: i32 = 0; i < count; i = i + 1) {
    let lp = lightBuf.lights[i].posRadius.xyz;
    let lr = max(lightBuf.lights[i].posRadius.w, 1.0);
    let toL = lp - input.worldPos;
    let dist = length(toL);
    if (dist < lr * 1.45) {
      let dir = toL / max(dist, 0.001);
      let att = (1.0 / (1.0 + 0.085 * dist * dist)) * clamp(1.0 - dist / (lr * 1.45), 0.0, 1.0);
      let lc = lightBuf.lights[i].colorIntensity.rgb * lightBuf.lights[i].colorIntensity.w * att;
      diffuse = diffuse + lc * max(dot(n, dir), 0.0) * 1.1;
      specular = specular + lc * pow(max(dot(n, normalize(dir + vDir)), 0.0), 22.0) * 0.14;
    }
  }

  // سایه تماس ملایم روی زمین (AO پایین پا) + Rim Lighting برای تفکیک واضح افراد از پس‌زمینه شب
  let groundAo = clamp(0.68 + input.worldPos.y * 0.3, 0.68, 1.0);
  let rim = pow(1.0 - max(dot(n, vDir), 0.0), 2.7);
  let rimColor = vec3<f32>(0.44, 0.62, 0.95) * rim * 0.42;
  let moonSpec = scene.sunColor.rgb * pow(max(dot(n, hVec), 0.0), 24.0) * 0.18;

  let lit = albedo * diffuse * groundAo + specular + moonSpec + rimColor;

  // مه شبانه هماهنگ با محیط شهری
  let fogDensity = max(lightBuf.meta.z, 0.012);
  let fogFactor = clamp(1.0 - exp(-pow(max(input.viewDepth, 0.0) * fogDensity, 1.42)), 0.0, 0.92);
  let finalColor = mix(lit, scene.fogColor.rgb, fogFactor);
  return vec4<f32>(finalColor, 1.0);
}
