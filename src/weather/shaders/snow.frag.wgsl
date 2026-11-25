// شیدر فرگمنت دانه‌های برف: دایره نرم سفید با بلوم ملایم و شفافیت بر اساس اندازه
struct FsIn {
  @location(0) localUv: vec2<f32>,
  @location(1) size: f32,
  @location(2) depth: f32,
  @location(3) alpha: f32,
};

@fragment
fn main(input: FsIn) -> @location(0) vec4<f32> {
  let dist = length(input.localUv);
  if (dist > 1.0) {
    discard;
  }

  let softDisc = smoothstep(1.0, 0.15, dist);
  let core = smoothstep(0.55, 0.0, dist);
  let sizeAlpha = clamp((input.size - 0.008) / 0.024, 0.45, 1.0);
  let distFade = clamp(1.0 - input.depth / 54.0, 0.05, 1.0);

  let color = vec3<f32>(0.93, 0.96, 1.0) * (1.0 + core * 0.35);
  let finalAlpha = softDisc * sizeAlpha * input.alpha * distFade * 0.9;
  if (finalAlpha < 0.01) {
    discard;
  }

  return vec4<f32>(color, finalAlpha);
}
