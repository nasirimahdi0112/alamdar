// شیدر قطعه کاراکتر: Lambert + Blinn-Phong + Subsurface Scattering پوست + Fresnel مو و چشم + ۱۶ نور شهری + Rim Lighting + مه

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

@group(1) @binding(1) var charSampler: sampler;
@group(1) @binding(2) var charTexture: texture_2d<f32>;

struct FragmentInput {
  @location(0) worldPos: vec3<f32>,
  @location(1) worldNormal: vec3<f32>,
  @location(2) uv: vec2<f32>,
  @location(3) matTag: f32,
  @location(4) viewDepth: f32,
};

@fragment
fn main(input: FragmentInput) -> @location(0) vec4<f32> {
  let n = normalize(input.worldNormal);
  let lDir = normalize(scene.lightDirection.xyz);
  let vDir = normalize(camera.cameraPosition.xyz - input.worldPos);
  let hVec = normalize(lDir + vDir);

  let albedo = textureSample(charTexture, charSampler, input.uv).rgb;
  let tag = floor(input.matTag + 0.5);

  // ۱. نورپردازی پایه ماه و محیط شب + ۱۶ منبع نور پویا در خیابان
  let ndl = dot(n, lDir);
  let wrapNdl = clamp((ndl + 0.22) / 1.22, 0.0, 1.0);
  var diffuse = scene.ambientColor.rgb * 1.45 + scene.sunColor.rgb * max(ndl, 0.0) * 0.62;
  var specular = vec3<f32>(0.0);

  let shininess = select(select(select(20.0, 56.0, tag == 3.0), 42.0, tag == 2.0), 72.0, tag == 4.0);
  let specStrength = select(select(select(0.16, 0.72, tag == 3.0), 0.34, tag == 2.0), 0.62, tag == 4.0);

  let count = min(i32(lightBuf.meta.x + 0.5), 16);
  for (var i: i32 = 0; i < count; i = i + 1) {
    let lp = lightBuf.lights[i].posRadius.xyz;
    let lr = max(lightBuf.lights[i].posRadius.w, 1.0);
    let toL = lp - input.worldPos;
    let dist = length(toL);
    if (dist < lr * 1.45) {
      let dir = toL / max(dist, 0.001);
      let att = (1.0 / (1.0 + 0.075 * dist * dist)) * clamp(1.0 - dist / (lr * 1.45), 0.0, 1.0);
      let lc = lightBuf.lights[i].colorIntensity.rgb * lightBuf.lights[i].colorIntensity.w * att;
      diffuse = diffuse + lc * max(dot(n, dir), 0.0) * 1.15;
      specular = specular + lc * pow(max(dot(n, normalize(dir + vDir)), 0.0), shininess) * specStrength;
    }
  }

  // ۲. Subsurface Scattering ساده و گرم برای پوست صورت و دست‌ها (matTag == 0)
  var sss = vec3<f32>(0.0);
  if (tag < 0.5) {
    let skinWrap = clamp((ndl + 0.45) / 1.45, 0.0, 1.0);
    let backGlow = pow(max(dot(-lDir, vDir), 0.0), 2.2) * 0.18;
    sss = vec3<f32>(0.92, 0.38, 0.24) * (skinWrap * 0.16 + backGlow) * albedo;
  }

  // ۳. Fresnel برای درخشش طبیعی مو (matTag == 2) و رطوبت چشم (matTag == 3)
  let fresnel = pow(1.0 - max(dot(n, vDir), 0.0), 3.2);
  var fresnelTint = vec3<f32>(0.0);
  if (tag == 2.0) {
    fresnelTint = mix(albedo, vec3<f32>(0.68, 0.78, 0.96), 0.5) * fresnel * 0.36;
  } else if (tag == 3.0) {
    fresnelTint = vec3<f32>(0.95, 0.98, 1.0) * fresnel * 0.52;
  }

  // ۴. درخشش نوارهای بازتاب آتش‌نشانی، چراغ‌قوه و قاب طلایی (matTag == 4)
  var emissive = vec3<f32>(0.0);
  if (tag >= 3.5) {
    emissive = albedo * (0.28 + 0.35 * fresnel);
  }

  // ۵. سایه تماس ملایم نزدیک زمین (AO پایین پا) + Rim Lighting سینمایی شب
  let groundAo = clamp(0.74 + input.worldPos.y * 0.25, 0.74, 1.0);
  let rim = pow(1.0 - max(dot(n, vDir), 0.0), 2.8) * (0.35 + 0.35 * wrapNdl);
  let rimColor = vec3<f32>(0.48, 0.66, 0.98) * rim * 0.48;

  let moonSpec = scene.sunColor.rgb * pow(max(dot(n, hVec), 0.0), shininess) * specStrength * 0.55;
  let lit = albedo * diffuse * groundAo + specular + moonSpec + sss + fresnelTint + rimColor + emissive;

  // ۶. مه شبانه هماهنگ با محیط شهری
  let fogDensity = max(lightBuf.meta.z, 0.012);
  let fogFactor = clamp(1.0 - exp(-pow(max(input.viewDepth, 0.0) * fogDensity, 1.45)), 0.0, 0.92);
  let finalColor = mix(lit, scene.fogColor.rgb, fogFactor);
  return vec4<f32>(finalColor, 1.0);
}
