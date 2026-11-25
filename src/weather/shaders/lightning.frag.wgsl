// شیدر فرگمنت رعد و برق: هسته سفید-آبی بسیار درخشان با هاله بلوم و محو شدن زمانی
struct FsIn {
  @location(0) intensity: f32,
  @location(1) edgeDist: f32,
  @location(2) ageRatio: f32,
};

@fragment
fn main(input: FsIn) -> @location(0) vec4<f32> {
  let core = smoothstep(0.55, 0.0, input.edgeDist);
  let halo = smoothstep(1.0, 0.15, input.edgeDist);
  let fade = clamp(1.0 - input.ageRatio, 0.0, 1.0);

  let coreColor = vec3<f32>(1.0, 1.0, 1.0) * 3.2;
  let haloColor = vec3<f32>(0.55, 0.78, 1.0) * 1.9;
  let color = mix(haloColor, coreColor, core) * input.intensity * fade;
  let alpha = clamp((halo * 0.85 + core * 0.5) * fade, 0.0, 1.0);

  if (alpha < 0.01) {
    discard;
  }

  return vec4<f32>(color, alpha);
}
