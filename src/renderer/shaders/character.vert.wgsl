// شیدر رأس کاراکتر با Skinning اسکلتی ۶۴ استخوانی و پشتیبانی از Instanced Rendering برای NPCها
// نکته: فایل skinning.wgsl پیش از کامپایل به ابتدای این ماژول متصل می‌شود.

struct CameraUniforms {
  projection: mat4x4<f32>,
  view: mat4x4<f32>,
  cameraPosition: vec4<f32>,
};

@group(0) @binding(0) var<uniform> camera: CameraUniforms;
@group(1) @binding(0) var<uniform> skin: SkinUniforms;

struct VertexInput {
  @location(0) position: vec3<f32>,
  @location(1) normal: vec3<f32>,
  @location(2) uv: vec2<f32>,
  @location(3) boneIndices: vec4<f32>,
  @location(4) boneWeights: vec4<f32>,
  @location(5) materialTag: f32,
};

struct VertexOutput {
  @builtin(position) clipPosition: vec4<f32>,
  @location(0) worldPos: vec3<f32>,
  @location(1) worldNormal: vec3<f32>,
  @location(2) uv: vec2<f32>,
  @location(3) matTag: f32,
  @location(4) viewDepth: f32,
};

@vertex
fn main(input: VertexInput) -> VertexOutput {
  var out: VertexOutput;

  let skinMat = computeSkinMatrix(input.boneIndices, input.boneWeights, &skin.boneMatrices);
  let skinnedPos = skinMat * vec4<f32>(input.position, 1.0);
  let skinnedNorm = (skinMat * vec4<f32>(input.normal, 0.0)).xyz;

  let worldPos = skin.modelMatrix * skinnedPos;
  let viewPos = camera.view * worldPos;
  let worldNorm = normalize((skin.modelMatrix * vec4<f32>(skinnedNorm, 0.0)).xyz);

  out.clipPosition = camera.projection * viewPos;
  out.worldPos = worldPos.xyz;
  out.worldNormal = worldNorm;
  out.uv = input.uv;
  out.matTag = input.materialTag;
  out.viewDepth = -viewPos.z;
  return out;
}

// نقطه ورود دوم برای رندر Instanced NPCها (تا ۵۰ کاراکتر غیرقابل بازی در یک فراخوانی GPU)
struct NpcInstanceInput {
  @location(0) position: vec3<f32>,
  @location(1) normal: vec3<f32>,
  @location(2) uv: vec2<f32>,
  @location(3) boneIndices: vec4<f32>,
  @location(4) boneWeights: vec4<f32>,
  @location(5) materialTag: f32,
  @location(6) instPosRot: vec4<f32>,
  @location(7) instAnim: vec4<f32>,
};

@vertex
fn main_npc_instanced(input: NpcInstanceInput) -> VertexOutput {
  var out: VertexOutput;

  let rotY = input.instPosRot.w;
  let scale = max(input.instAnim.x, 0.01);
  let phase = input.instAnim.y;
  let speedNorm = input.instAnim.z;

  // انیمیشن گام‌برداری و تنفس پروسیجرال سبک برای هر نمونه NPC روی GPU
  var p = input.position * scale;
  let bIdx = input.boneIndices.x;
  let swing = sin(phase) * 0.14 * speedNorm;
  let bob = abs(sin(phase)) * 0.032 * speedNorm + sin(phase * 0.5) * 0.008;
  p.y = p.y + bob;

  // نوسان پاها (اندیس ۲۸ تا ۳۴) و دست‌ها (اندیس ۱۰ تا ۲۶)
  if (bIdx >= 27.5 && bIdx <= 30.5) {
    p.z = p.z + swing * max(0.0, 0.92 - p.y);
  } else if (bIdx >= 31.5 && bIdx <= 34.5) {
    p.z = p.z - swing * max(0.0, 0.92 - p.y);
  } else if (bIdx >= 9.5 && bIdx <= 17.5) {
    p.z = p.z - swing * 0.7 * max(0.0, 1.45 - p.y);
  } else if (bIdx >= 18.5 && bIdx <= 26.5) {
    p.z = p.z + swing * 0.7 * max(0.0, 1.45 - p.y);
  }

  let c = cos(rotY);
  let s = sin(rotY);
  let wx = p.x * c + p.z * s + input.instPosRot.x;
  let wy = p.y + input.instPosRot.y;
  let wz = -p.x * s + p.z * c + input.instPosRot.z;
  let worldPos = vec4<f32>(wx, wy, wz, 1.0);
  let viewPos = camera.view * worldPos;
  let wn = normalize(vec3<f32>(input.normal.x * c + input.normal.z * s, input.normal.y, -input.normal.x * s + input.normal.z * c));

  out.clipPosition = camera.projection * viewPos;
  out.worldPos = worldPos.xyz;
  out.worldNormal = wn;
  out.uv = input.uv;
  out.matTag = input.materialTag;
  out.viewDepth = -viewPos.z;
  return out;
}
