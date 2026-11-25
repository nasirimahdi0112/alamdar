// شیدر فرگمنت آسمان شب کامل: گرادیان سرمه‌ای-بنفش شهری، ۲۰۰۰+ ستاره، کهکشان راه شیری، ابرهای متحرک، ماه، نورهای افق و موشک

struct SceneUniforms {
  timeAndWind: vec4<f32>,
  windDirection: vec4<f32>,
  lightDir: vec4<f32>,
  ambientColor: vec4<f32>,
  sunColor: vec4<f32>,
  fogColor: vec4<f32>,
};

@group(0) @binding(1) var<uniform> scene: SceneUniforms;

struct FragmentInput {
  @location(0) direction: vec3<f32>,
};

fn hash31(p: vec3<f32>) -> f32 {
  var q = fract(p * 0.1031);
  q = q + vec3<f32>(dot(q, q.yzx + vec3<f32>(33.33)));
  return fract((q.x + q.y) * q.z);
}

fn valueNoise2(p: vec2<f32>) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * (3.0 - 2.0 * f);
  let a = hash31(vec3<f32>(i, 1.0));
  let b = hash31(vec3<f32>(i + vec2<f32>(1.0, 0.0), 1.0));
  let c = hash31(vec3<f32>(i + vec2<f32>(0.0, 1.0), 1.0));
  let d = hash31(vec3<f32>(i + vec2<f32>(1.0, 1.0), 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

fn fbm2(p: vec2<f32>) -> f32 {
  var v = 0.0;
  var amp = 0.5;
  var pos = p;
  for (var i = 0; i < 4; i = i + 1) {
    v = v + amp * valueNoise2(pos);
    pos = pos * 2.03 + vec2<f32>(17.3, 9.1);
    amp = amp * 0.5;
  }
  return v;
}

fn starLayer(dir: vec3<f32>, scale: f32, threshold: f32, time: f32) -> vec3<f32> {
  let grid = floor(dir * scale);
  let cell = fract(dir * scale) - vec3<f32>(0.5);
  let rnd = hash31(grid);
  if (rnd < threshold) { return vec3<f32>(0.0); }

  let offset = vec3<f32>(
    hash31(grid + vec3<f32>(1.7, 0.0, 0.0)) - 0.5,
    hash31(grid + vec3<f32>(0.0, 2.3, 0.0)) - 0.5,
    hash31(grid + vec3<f32>(0.0, 0.0, 3.1)) - 0.5
  ) * 0.55;

  let core = smoothstep(0.16, 0.014, length(cell - offset));
  let twinkle = 0.65 + 0.35 * sin(time * (1.8 + rnd * 4.8) + rnd * 62.83);
  let tint = mix(vec3<f32>(0.76, 0.85, 1.0), vec3<f32>(1.0, 0.92, 0.78), fract(rnd * 19.7));
  return tint * core * twinkle * ((rnd - threshold) / (1.0 - threshold));
}

@fragment
fn main(input: FragmentInput) -> @location(0) vec4<f32> {
  let dir = normalize(input.direction);
  let time = scene.timeAndWind.x;
  let rocketEnabled = scene.timeAndWind.z;

  // ۱. پس‌زمینه گرادیانی شب: اوج تقریباً مشکی-آبی، افق آبی تیره با ته‌رنگ بنفش شهری
  let h = clamp(dir.y, 0.0, 1.0);
  let zenithColor = vec3<f32>(0.012, 0.018, 0.045);
  let midSkyColor = vec3<f32>(0.036, 0.052, 0.115);
  let horizonUrban = vec3<f32>(0.088, 0.078, 0.145);

  var skyColor = mix(horizonUrban, midSkyColor, smoothstep(0.0, 0.26, h));
  skyColor = mix(skyColor, zenithColor, smoothstep(0.22, 0.86, h));

  // ۲. کهکشان راه شیری با FBM (شفافیت ملایم ۰.۱۱)
  if (dir.y > 0.02) {
    let galCoord = dir.x * 0.72 + dir.z * 0.42 - dir.y * 0.55;
    let band = exp(-galCoord * galCoord * 9.5) * smoothstep(0.05, 0.35, dir.y);
    let dust = fbm2(dir.xz * 4.5 + vec2<f32>(1.2, 3.4));
    skyColor = skyColor + vec3<f32>(0.55, 0.68, 0.95) * band * dust * 0.13;
  }

  // ۳. سه لایه ستاره پروسیجرال چشمک‌زن (بیش از ۲۰۰۰ ستاره در کل گنبد)
  let starVis = smoothstep(0.03, 0.24, dir.y);
  let starsA = starLayer(dir, 145.0, 0.989, time);
  let starsB = starLayer(dir + vec3<f32>(0.37, 0.19, 0.53), 245.0, 0.9935, time * 1.15) * 0.72;
  let starsC = starLayer(dir + vec3<f32>(0.71, 0.43, 0.17), 340.0, 0.996, time * 1.4) * 0.5;
  skyColor = skyColor + (starsA + starsB + starsC) * starVis * 1.4;

  // ۴. قرص ماه با کرترهای پروسیجرال و هاله نورانی
  let moonDir = normalize(scene.lightDir.xyz);
  let moonAngle = acos(clamp(dot(dir, moonDir), -1.0, 1.0));
  let moonDisc = smoothstep(0.048, 0.042, moonAngle);
  let craterNoise = sin(dir.x * 95.0 + dir.y * 72.0) * cos(dir.z * 88.0 - dir.y * 54.0);
  let moonSurface = vec3<f32>(0.97, 0.96, 0.91) * (0.90 + 0.10 * craterNoise);
  let moonHalo = vec3<f32>(0.55, 0.68, 0.94) * (exp(-moonAngle * 9.5) * 0.45 + exp(-moonAngle * 3.0) * 0.18);
  skyColor = skyColor + moonHalo;
  skyColor = mix(skyColor, moonSurface, moonDisc);

  // ۵. ابرهای نازک شبانه با حرکت بسیار آهسته و روشن‌شدگی کنار ماه
  if (dir.y > 0.03) {
    let cloudUv = (dir.xz / max(dir.y + 0.16, 0.18)) * 1.35 + vec2<f32>(time * 0.008, time * 0.004);
    let cNoise = fbm2(cloudUv);
    let cloudMask = smoothstep(0.48, 0.78, cNoise) * smoothstep(0.03, 0.25, dir.y) * (1.0 - smoothstep(0.75, 0.98, dir.y));
    let moonLitCloud = mix(vec3<f32>(0.09, 0.11, 0.18), vec3<f32>(0.36, 0.44, 0.62), exp(-moonAngle * 2.6));
    skyColor = mix(skyColor, moonLitCloud, cloudMask * 0.36);
  }

  // ۶. نورهای نارنجی شهرهای دوردست و حرکت آرام چراغ خودروها در افق
  if (dir.y > -0.01 && dir.y < 0.075) {
    let azimuth = atan2(dir.z, dir.x);
    let cityGlow = smoothstep(0.075, 0.0, abs(dir.y - 0.01)) * (0.5 + 0.5 * sin(azimuth * 7.0 + 1.4));
    let distantCars = smoothstep(0.92, 0.99, sin(azimuth * 48.0 + time * 0.6)) * smoothstep(0.025, 0.0, abs(dir.y - 0.008));
    skyColor = skyColor + vec3<f32>(0.85, 0.48, 0.18) * (cityGlow * 0.14 + distantCars * 0.28);
  }

  // ۷. خطوط نوری موشک دوردست در آسمان شب
  if (rocketEnabled > 0.5 && dir.y > 0.04) {
    let cycle = fract(time * 0.055);
    let activePhase = smoothstep(0.05, 0.12, cycle) * (1.0 - smoothstep(0.42, 0.52, cycle));
    if (activePhase > 0.001) {
      let tHead = clamp((cycle - 0.05) / 0.45, 0.0, 1.0);
      let startDir = normalize(vec3<f32>(0.68, 0.14, -0.72));
      let endDir = normalize(vec3<f32>(-0.25, 0.48, -0.84));
      let headDir = normalize(mix(startDir, endDir, tHead));
      let tailDir = normalize(mix(startDir, endDir, max(0.0, tHead - 0.16)));
      let seg = headDir - tailDir;
      let proj = clamp(dot(dir - tailDir, seg) / max(dot(seg, seg), 0.0001), 0.0, 1.0);
      let trailMask = smoothstep(0.0045, 0.0007, length(dir - normalize(tailDir + seg * proj))) * proj * activePhase;
      let headGlow = exp(-length(dir - headDir) * 140.0) * activePhase;
      skyColor = skyColor + vec3<f32>(1.0, 0.62, 0.25) * trailMask * 1.15 + vec3<f32>(1.0, 0.92, 0.72) * headGlow * 1.6;
    }
  }

  let horizonBlend = smoothstep(0.05, -0.04, dir.y);
  skyColor = mix(skyColor, scene.fogColor.rgb, horizonBlend);
  return vec4<f32>(skyColor, 1.0);
}
