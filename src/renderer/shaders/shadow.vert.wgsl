// شیدر عمق سایه کاراکتر برای Shadow Map با پشتیبانی از Skinning اسکلتی ۶۴ استخوانی
// نکته: فایل skinning.wgsl پیش از کامپایل به ابتدای این ماژول متصل می‌شود.

struct ShadowUniforms {
  lightViewProj: mat4x4<f32>,
};

@group(0) @binding(0) var<uniform> shadowCam: ShadowUniforms;
@group(1) @binding(0) var<uniform> skin: SkinUniforms;

struct ShadowVertexInput {
  @location(0) position: vec3<f32>,
  @location(3) boneIndices: vec4<f32>,
  @location(4) boneWeights: vec4<f32>,
};

@vertex
fn main(input: ShadowVertexInput) -> @builtin(position) vec4<f32> {
  let skinMat = computeSkinMatrix(input.boneIndices, input.boneWeights, &skin.boneMatrices);
  let skinnedPos = skinMat * vec4<f32>(input.position, 1.0);
  let worldPos = skin.modelMatrix * skinnedPos;
  return shadowCam.lightViewProj * worldPos;
}
