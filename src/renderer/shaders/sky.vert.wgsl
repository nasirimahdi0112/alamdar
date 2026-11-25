// شیدر رأس کره آسمان شب ۵۰۰ متری همراه با دوربین و جهت دید برای ستاره‌ها، ماه، کهکشان و ابرها

struct CameraUniforms {
  projection: mat4x4<f32>,
  view: mat4x4<f32>,
  position: vec4<f32>,
};

@group(0) @binding(0) var<uniform> camera: CameraUniforms;

struct VertexInput {
  @location(0) position: vec3<f32>,
};

struct VertexOutput {
  @builtin(position) clipPosition: vec4<f32>,
  @location(0) direction: vec3<f32>,
};

@vertex
fn main(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;

  // حذف انتقال از ماتریس دید تا آسمان همیشه در بی‌نهایت پیرامون دوربین باقی بماند
  var rotView = camera.view;
  rotView[3] = vec4<f32>(0.0, 0.0, 0.0, 1.0);

  let clipPos = camera.projection * rotView * vec4<f32>(input.position, 1.0);
  output.clipPosition = vec4<f32>(clipPos.xy, clipPos.w * 0.9999, clipPos.w);
  output.direction = normalize(input.position);

  return output;
}
