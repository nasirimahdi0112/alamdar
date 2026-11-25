// شیدر فرگمنت پرچم با نورپردازی واقع‌گرایانه پارچه بافته، چین‌خوردگی، جلای مخملی لبه و عبور نور از پشت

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
@group(1) @binding(1) var flagSampler: sampler;
@group(1) @binding(2) var flagTexture: texture_2d<f32>;

struct FragmentInput {
  @builtin(front_facing) isFrontFacing: bool,
  @location(0) worldNormal: vec3<f32>,
  @location(1) uv: vec2<f32>,
  @location(2) depth: f32,
  @location(3) worldPosition: vec3<f32>,
  @location(4) weight: f32,
};

@fragment
fn main(input: FragmentInput) -> @location(0) vec4<f32> {
  let texSample = textureSample(flagTexture, flagSampler, input.uv);

  // ریزبافت تار و پود پارچه برای شکستن یکنواختی دیجیتال و ایجاد حس کتان واقعی
  let warp = sin(input.uv.x * 680.0);
  let weft = sin(input.uv.y * 400.0);
  let weaveGrain = 1.0 + (warp * weft) * 0.028;
  let baseColor = texSample.rgb * object.color.rgb * weaveGrain;

  // اصلاح جهت نرمال برای نورپردازی دوطرفه صحیح روی هر دو سمت پارچه
  var normal = normalize(input.worldNormal);
  if (!input.isFrontFacing) {
    normal = -normal;
  }

  let lightDir = normalize(scene.lightDir.xyz);
  let viewDir = normalize(camera.position.xyz - input.worldPosition);

  // نورپردازی مات و نرم پارچه همراه با عمق سایه در گودی چین‌خوردگی‌ها
  let ndl = dot(normal, lightDir);
  let wrapDiffuse = clamp((ndl + 0.18) / 1.18, 0.0, 1.0);
  let foldShadow = 0.72 + 0.28 * smoothstep(-0.35, 0.75, ndl);

  // عبور نرم نور ماه از میان بافت نیمه‌شفاف پارچه هنگام تابش از پشت (Subsurface Translucency)
  let backScatter = pow(max(-ndl, 0.0), 1.35) * 0.36;
  let translucentColor = baseColor * (vec3<f32>(0.86) + baseColor * 0.24);

  // نور گرم و ملایم فانوس از پای میله برای خوانایی رنگ‌های پرچم در تاریکی شب
  let lanternPos = vec3<f32>(0.7, 0.85, 2.0);
  let toLantern = lanternPos - input.worldPosition;
  let lanternDist = length(toLantern);
  let lanternDir = toLantern / max(lanternDist, 0.001);
  let lanternAtten = 1.0 / (1.0 + 0.065 * lanternDist * lanternDist);
  let lanternNdl = dot(normal, lanternDir);
  let lanternDiff = (clamp((lanternNdl + 0.25) / 1.25, 0.0, 1.0) * 0.78 + max(-lanternNdl, 0.0) * 0.24) * lanternAtten;
  let lanternColor = vec3<f32>(0.98, 0.79, 0.54) * 0.52;

  // جلای مخملی لبه پارچه در زاویه مماسی (Charlie Cloth Sheen) به‌جای برق پلاستیکی
  let ndv = max(dot(normal, viewDir), 0.0);
  let sheenFactor = pow(1.0 - ndv, 3.4) * (0.14 + 0.14 * wrapDiffuse);
  let sheenTint = mix(baseColor, scene.sunColor.rgb, 0.58);

  let ambient = scene.ambientColor.rgb * (1.05 * foldShadow);
  let moonDirect = scene.sunColor.rgb * (wrapDiffuse * 0.94 * foldShadow);

  var litColor = baseColor * (ambient + moonDirect + lanternColor * lanternDiff);
  litColor = litColor + translucentColor * scene.sunColor.rgb * backScatter;
  litColor = litColor + sheenTint * sheenFactor;

  // مه شبانه بر اساس عمق
  let fogDensity = scene.ambientColor.a;
  let fogFactor = clamp(1.0 - exp(-pow(max(input.depth, 0.0) * fogDensity, 1.6)), 0.0, 0.92);
  let finalColor = mix(litColor, scene.fogColor.rgb, fogFactor);

  return vec4<f32>(finalColor, texSample.a);
}
