// شیدر فرگمنت ساختمان‌ها و پنجره‌های روشن شبانه با ۱۶ منبع نور نقطه‌ای، مه ارتفاعی و Emissive چندرنگ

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
@group(1) @binding(1) var wallSampler: sampler;
@group(1) @binding(2) var wallTexture: texture_2d<f32>;

struct FragmentInput {
  @location(0) worldNormal: vec3<f32>,
  @location(1) uv: vec2<f32>,
  @location(2) depth: f32,
  @location(3) worldPosition: vec3<f32>,
  @location(4) weight: f32,
};

fn decodeWindowColor(bucket: f32) -> vec3<f32> {
  if (bucket < 1.5) {
    return vec3<f32>(1.0, 0.80, 0.44); // زرد گرم لامپ خانگی (۶۰٪)
  } else if (bucket < 2.5) {
    return vec3<f32>(0.90, 0.94, 1.0); // سفید سرد LED (۲۰٪)
  } else if (bucket < 3.5) {
    return vec3<f32>(0.52, 0.76, 1.0); // آبی کم‌رنگ تلویزیون (۱۵٪)
  }
  return vec3<f32>(0.42, 0.95, 0.66); // رنگ دکور خاص (۵٪)
}

@fragment
fn main(input: FragmentInput) -> @location(0) vec4<f32> {
  let texCol = textureSample(wallTexture, wallSampler, input.uv).rgb;
  let isWindowPass = object.color.a > 0.5;
  let normal = normalize(input.worldNormal);
  let viewDir = normalize(camera.position.xyz - input.worldPosition);
  let moonDir = normalize(scene.lightDir.xyz);
  let time = scene.timeAndWind.x;

  // پاس پنجره‌ها: تولید نور Emissive واقعی با چشمک تلویزیون و بازتاب شبانه شیشه تاریک
  if (isWindowPass) {
    let bucket = floor(input.weight);
    let intensity = fract(input.weight);
    var color = vec3<f32>(0.04, 0.06, 0.11);

    if (bucket >= 0.5) {
      var glow = decodeWindowColor(bucket) * texCol;
      // چشمک آرام نور تلویزیون برای پنجره‌های آبی
      var flicker = 1.0;
      if (bucket > 2.5 && bucket < 3.5) {
        flicker = 0.72 + 0.28 * sin(time * 9.5 + input.worldPosition.x * 3.1 + input.worldPosition.y * 5.7);
      }
      color = glow * (0.65 + intensity * 1.35) * flicker;
    } else {
      // بازتاب ملایم آسمان و ماه روی پنجره‌های خاموش
      let fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.0);
      color = color + scene.sunColor.rgb * fresnel * 0.28;
    }

    let fogDensity = lightsUbo.meta.z;
    let fogFactor = clamp(1.0 - exp(-pow(max(input.depth, 0.0) * fogDensity, 1.45)), 0.0, 0.95);
    let finalWin = mix(color, scene.fogColor.rgb, fogFactor);
    return vec4<f32>(finalWin, 1.0);
  }

  // نورپردازی دیوارهای ساختمان با ۱۶ چراغ خیابان + ماه + سایه ارتفاعی پایین دیوار
  let baseTint = texCol * object.color.rgb;
  let aoHeight = clamp(0.68 + input.worldPosition.y * 0.035, 0.68, 1.0);

  let moonDiff = max(dot(normal, moonDir), 0.0) * 0.36;
  var totalLight = scene.ambientColor.rgb * 1.15 + scene.sunColor.rgb * moonDiff;
  var specAccum = vec3<f32>(0.0);

  let lightCount = i32(min(lightsUbo.meta.x, 16.0));
  for (var i = 0; i < 16; i = i + 1) {
    if (i >= lightCount) {
      break;
    }
    let lPos = lightsUbo.lights[i].posRadius.xyz;
    let lRad = max(lightsUbo.lights[i].posRadius.w, 1.0);
    let lCol = lightsUbo.lights[i].colorIntensity.rgb;
    let lInt = lightsUbo.lights[i].colorIntensity.w;

    let toLight = lPos - input.worldPosition;
    let dist = length(toLight);
    if (dist < lRad * 1.45) {
      let lDir = toLight / max(dist, 0.001);
      let atten = 1.0 / (1.0 + 0.09 * dist * dist);
      let edgeFade = clamp(1.0 - dist / (lRad * 1.45), 0.0, 1.0);
      let ndl = max(dot(normal, lDir), 0.0);
      let contrib = lCol * lInt * atten * edgeFade;
      totalLight = totalLight + contrib * ndl;

      let halfV = normalize(lDir + viewDir);
      let sp = pow(max(dot(normal, halfV), 0.0), 20.0) * 0.14;
      specAccum = specAccum + contrib * sp;
    }
  }

  let lit = baseTint * totalLight * aoHeight + specAccum;

  // ترکیب مه نمایی و مه رطوبت سطح خیابان (Height Fog)
  let fogDensity = lightsUbo.meta.z;
  let hazeHeight = max(lightsUbo.meta.y, 0.5);
  let distFog = 1.0 - exp(-pow(max(input.depth, 0.0) * fogDensity, 1.45));
  let heightFog = exp(-max(input.worldPosition.y, 0.0) / hazeHeight) * clamp(input.depth / 80.0, 0.0, 0.45);
  let fogFactor = clamp(distFog + heightFog * 0.45, 0.0, 0.96);

  return vec4<f32>(mix(lit, scene.fogColor.rgb, fogFactor), 1.0);
}
