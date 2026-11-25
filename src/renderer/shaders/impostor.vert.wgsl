// شیدر رأس بیلبورد Impostor برای افراد دورتر از ۱۵۰ تا ۳۰۰ متر (همیشه رو به دوربین با انتخاب زاویه از اطلس)

struct CameraUniforms {
  projection: mat4x4<f32>,
  view: mat4x4<f32>,
  cameraPosition: vec4<f32>,
};

@group(0) @binding(0) var<uniform> camera: CameraUniforms;

struct ImpostorVertexInput {
  // رئوس مربع واحد بیلبورد: x در [-0.5, 0.5] و y در [0, 1]
  @location(0) quadPos: vec2<f32>,
  @location(1) quadUv: vec2<f32>,
  // داده‌های Instance (۱۲ float = ۴۸ بایت)
  @location(2) instWorldPos: vec3<f32>,
  @location(3) instSize: vec2<f32>,
  @location(4) instUvRect: vec4<f32>, // (uOffset, vOffset, uScale, vScale)
  @location(5) instTint: vec3<f32>,
};

struct ImpostorVertexOutput {
  @builtin(position) clipPosition: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) tint: vec3<f32>,
  @location(2) viewDepth: f32,
};

@vertex
fn main(input: ImpostorVertexInput) -> ImpostorVertexOutput {
  var out: ImpostorVertexOutput;

  // استخراج بردار راست دوربین از ماتریس View برای چرخش افقی بیلبورد رو به دوربین
  let camRight = normalize(vec3<f32>(camera.view[0][0], 0.0, camera.view[2][0]));
  let worldPos =
    input.instWorldPos +
    camRight * (input.quadPos.x * input.instSize.x) +
    vec3<f32>(0.0, input.quadPos.y * input.instSize.y, 0.0);

  let viewPos = camera.view * vec4<f32>(worldPos, 1.0);
  out.clipPosition = camera.projection * viewPos;
  out.uv = vec2<f32>(
    input.instUvRect.x + input.quadUv.x * input.instUvRect.z,
    input.instUvRect.y + input.quadUv.y * input.instUvRect.w
  );
  out.tint = input.instTint;
  out.viewDepth = -viewPos.z;
  return out;
}
