/**
 * شیدرهای GLSL ES 3.00 کاراکتر برای WebGL2Fallback (هم‌ارز کامل WGSL):
 * Skinning اسکلتی ۶۴ استخوانی برای بازیکن، Instanced Rendering برای NPCها، SSS پوست، Fresnel و Rim Lighting
 */

export const GL2_CHAR_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNorm;
layout(location=2) in vec2 aUv;
layout(location=3) in vec4 aBoneIdx;
layout(location=4) in vec4 aBoneWt;
layout(location=5) in float aMatTag;

uniform mat4 uProj, uView, uModel;
uniform mat4 uBones[64];

out vec3 vWPos, vWNorm;
out vec2 vUv;
out float vMatTag, vDepth;

void main(){
  vec4 w = max(aBoneWt, vec4(0.0));
  float s = w.x + w.y + w.z + w.w;
  w = s > 0.0001 ? (w / s) : vec4(1.0, 0.0, 0.0, 0.0);

  int i0 = clamp(int(floor(aBoneIdx.x + 0.5)), 0, 63);
  int i1 = clamp(int(floor(aBoneIdx.y + 0.5)), 0, 63);
  int i2 = clamp(int(floor(aBoneIdx.z + 0.5)), 0, 63);
  int i3 = clamp(int(floor(aBoneIdx.w + 0.5)), 0, 63);

  mat4 sm = uBones[i0] * w.x;
  if(w.y > 0.0001) sm += uBones[i1] * w.y;
  if(w.z > 0.0001) sm += uBones[i2] * w.z;
  if(w.w > 0.0001) sm += uBones[i3] * w.w;

  vec4 sp = sm * vec4(aPos, 1.0);
  vec3 sn = (sm * vec4(aNorm, 0.0)).xyz;
  vec4 wp = uModel * sp;
  vec4 vp = uView * wp;

  gl_Position = uProj * vp;
  vWPos = wp.xyz;
  vWNorm = normalize((uModel * vec4(sn, 0.0)).xyz);
  vUv = aUv;
  vMatTag = aMatTag;
  vDepth = -vp.z;
}`;

export const GL2_NPC_INST_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNorm;
layout(location=2) in vec2 aUv;
layout(location=3) in vec4 aBoneIdx;
layout(location=4) in vec4 aBoneWt;
layout(location=5) in float aMatTag;
layout(location=6) in vec4 aInstPosRot;
layout(location=7) in vec4 aInstAnim;

uniform mat4 uProj, uView;

out vec3 vWPos, vWNorm;
out vec2 vUv;
out float vMatTag, vDepth;

void main(){
  float r = aInstPosRot.w;
  float sc = max(aInstAnim.x, 0.01);
  float ph = aInstAnim.y;
  float sp = aInstAnim.z;

  vec3 p = aPos * sc;
  float bi = aBoneIdx.x;
  float sw = sin(ph) * 0.14 * sp;
  p.y += abs(sin(ph)) * 0.032 * sp + sin(ph * 0.5) * 0.008;

  if(bi >= 27.5 && bi <= 30.5) p.z += sw * max(0.0, 0.92 - p.y);
  else if(bi >= 31.5 && bi <= 34.5) p.z -= sw * max(0.0, 0.92 - p.y);
  else if(bi >= 9.5 && bi <= 17.5) p.z -= sw * 0.7 * max(0.0, 1.45 - p.y);
  else if(bi >= 18.5 && bi <= 26.5) p.z += sw * 0.7 * max(0.0, 1.45 - p.y);

  float c = cos(r), s = sin(r);
  vec4 wp = vec4(p.x * c + p.z * s + aInstPosRot.x, p.y + aInstPosRot.y, -p.x * s + p.z * c + aInstPosRot.z, 1.0);
  vec4 vp = uView * wp;

  gl_Position = uProj * vp;
  vWPos = wp.xyz;
  vWNorm = normalize(vec3(aNorm.x * c + aNorm.z * s, aNorm.y, -aNorm.x * s + aNorm.z * c));
  vUv = aUv;
  vMatTag = aMatTag;
  vDepth = -vp.z;
}`;

export const GL2_CHAR_FS = `#version 300 es
precision highp float;
in vec3 vWPos, vWNorm;
in vec2 vUv;
in float vMatTag, vDepth;

uniform sampler2D uTex;
uniform vec3 uCamPos, uLightDir, uAmb, uSun, uFog;
uniform vec4 uLightPos[16], uLightCol[16];
uniform float uFogDensity;
uniform int uLightCount;
out vec4 outCol;

void main(){
  vec3 n = normalize(vWNorm);
  vec3 ld = normalize(uLightDir);
  vec3 vd = normalize(uCamPos - vWPos);
  vec3 hv = normalize(ld + vd);
  vec3 alb = texture(uTex, vUv).rgb;
  float tag = floor(vMatTag + 0.5);

  float ndl = dot(n, ld);
  float wrapNdl = clamp((ndl + 0.22) / 1.22, 0.0, 1.0);
  vec3 diff = uAmb * 1.45 + uSun * max(ndl, 0.0) * 0.62;
  vec3 spec = vec3(0.0);

  float shin = tag > 3.5 ? 72.0 : (tag > 2.5 ? 56.0 : (tag > 1.5 ? 42.0 : 20.0));
  float spStr = tag > 3.5 ? 0.62 : (tag > 2.5 ? 0.72 : (tag > 1.5 ? 0.34 : 0.16));

  for(int i=0;i<16;i++){
    if(i>=uLightCount) break;
    vec3 tl = uLightPos[i].xyz - vWPos;
    float d = length(tl), lr = max(uLightPos[i].w, 1.0);
    if(d < lr * 1.45){
      vec3 dir = tl / max(d, 0.001);
      float att = (1.0 / (1.0 + 0.075 * d * d)) * clamp(1.0 - d / (lr * 1.45), 0.0, 1.0);
      vec3 lc = uLightCol[i].rgb * uLightCol[i].w * att;
      diff += lc * max(dot(n, dir), 0.0) * 1.15;
      spec += lc * pow(max(dot(n, normalize(dir + vd)), 0.0), shin) * spStr;
    }
  }

  vec3 sss = vec3(0.0);
  if(tag < 0.5){
    float sw = clamp((ndl + 0.45) / 1.45, 0.0, 1.0);
    float bg = pow(max(dot(-ld, vd), 0.0), 2.2) * 0.18;
    sss = vec3(0.92, 0.38, 0.24) * (sw * 0.16 + bg) * alb;
  }

  float fr = pow(1.0 - max(dot(n, vd), 0.0), 3.2);
  vec3 frCol = vec3(0.0);
  if(tag > 1.5 && tag < 2.5) frCol = mix(alb, vec3(0.68, 0.78, 0.96), 0.5) * fr * 0.36;
  else if(tag > 2.5 && tag < 3.5) frCol = vec3(0.95, 0.98, 1.0) * fr * 0.52;

  vec3 em = tag >= 3.5 ? alb * (0.28 + 0.35 * fr) : vec3(0.0);
  float ao = clamp(0.74 + vWPos.y * 0.25, 0.74, 1.0);
  vec3 rim = vec3(0.48, 0.66, 0.98) * pow(1.0 - max(dot(n, vd), 0.0), 2.8) * (0.35 + 0.35 * wrapNdl) * 0.48;
  vec3 mSpec = uSun * pow(max(dot(n, hv), 0.0), shin) * spStr * 0.55;

  vec3 lit = alb * diff * ao + spec + mSpec + sss + frCol + rim + em;
  float f = clamp(1.0 - exp(-pow(max(vDepth, 0.0) * max(uFogDensity, 0.012), 1.45)), 0.0, 0.92);
  outCol = vec4(mix(lit, uFog, f), 1.0);
}`;
