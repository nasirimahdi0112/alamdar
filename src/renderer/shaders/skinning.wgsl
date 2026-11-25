// توابع کمکی Skinning اسکلتی روی GPU (حداکثر ۶۴ استخوان و ۴ استخوان مؤثر برای هر رأس)

struct SkinUniforms {
  modelMatrix: mat4x4<f32>,
  /** x: حالت (0=پوسته‌بندی کامل با ماتریس استخوان، 1=Instanced NPC)، y: زمان، z/w: رزرو */
  params: vec4<f32>,
  boneMatrices: array<mat4x4<f32>, 64>,
};

/** نرمال‌سازی وزن‌های ۴ استخوان مؤثر برای جلوگیری از تغییر مقیاس غیرطبیعی مش */
fn normalizeBoneWeights(rawWeights: vec4<f32>) -> vec4<f32> {
  let clamped = max(rawWeights, vec4<f32>(0.0));
  let sumW = clamped.x + clamped.y + clamped.z + clamped.w;
  if (sumW < 0.0001) {
    return vec4<f32>(1.0, 0.0, 0.0, 0.0);
  }
  return clamped / sumW;
}

/** محدودسازی ایمن اندیس استخوان به بازه ۰ تا ۶۳ */
fn clampBoneIndex(idx: f32) -> u32 {
  return u32(clamp(floor(idx + 0.5), 0.0, 63.0));
}

/** ترکیب خطی حداکثر ۴ ماتریس استخوان بر اساس وزن‌های نرمال‌شده */
fn computeSkinMatrix(
  boneIndices: vec4<f32>,
  boneWeights: vec4<f32>,
  bones: ptr<uniform, array<mat4x4<f32>, 64>>
) -> mat4x4<f32> {
  let w = normalizeBoneWeights(boneWeights);
  let i0 = clampBoneIndex(boneIndices.x);
  let i1 = clampBoneIndex(boneIndices.y);
  let i2 = clampBoneIndex(boneIndices.z);
  let i3 = clampBoneIndex(boneIndices.w);

  var m = (*bones)[i0] * w.x;
  if (w.y > 0.0001) { m = m + (*bones)[i1] * w.y; }
  if (w.z > 0.0001) { m = m + (*bones)[i2] * w.z; }
  if (w.w > 0.0001) { m = m + (*bones)[i3] * w.w; }
  return m;
}
