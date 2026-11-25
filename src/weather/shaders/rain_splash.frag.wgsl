// شیدر فرگمنت حلقه‌های پاشش باران: انیمیشن گسترش حلقه و کاهش تدریجی شفافیت
struct FsIn {
  @location(0) localUv: vec2<f32>,
  @location(1) ageRatio: f32,
  @location(2) intensity: f32,
};

@fragment
fn main(input: FsIn) -> @location(0) vec4<f32> {
  let r = length(input.localUv);
  if (r > 1.0) {
    discard;
  }

  let ringPos = 0.25 + input.ageRatio * 0.65;
  let ringWidth = 0.16 * (1.0 - input.ageRatio * 0.45);
  let ring = smoothstep(ringWidth, 0.0, abs(r - ringPos));
  let centerDot = smoothstep(0.28, 0.0, r) * (1.0 - input.ageRatio);

  let fade = (1.0 - input.ageRatio) * (1.0 - input.ageRatio);
  let alpha = clamp((ring * 0.72 + centerDot * 0.35) * fade * input.intensity, 0.0, 0.85);
  if (alpha < 0.01) {
    discard;
  }

  return vec4<f32>(vec3<f32>(0.86, 0.92, 1.0), alpha);
}
