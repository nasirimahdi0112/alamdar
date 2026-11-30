import type { WeatherRenderBatch } from '@/weather/types';
import type { Camera } from './Camera';

const GL2_RAIN_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aCorner;
layout(location=1) in vec4 aPosSize;
layout(location=2) in vec4 aVelAlpha;
uniform mat4 uProj, uView;
uniform vec3 uCamPos, uWind;
out vec2 vUv; out float vSpeed, vDepth, vAlpha;
void main(){
  vec3 c = aPosSize.xyz;
  vec3 vel = aVelAlpha.xyz + uWind * 0.25;
  float spd = max(length(vel), 1.0);
  vec3 fd = normalize(vel);
  vec3 right = normalize(cross(normalize(uCamPos - c), fd));
  float w = aPosSize.w * 0.45;
  float len = clamp(aPosSize.w * spd * 1.45, 0.16, 0.92);
  vec3 wp = c + right * (aCorner.x * w) - fd * (aCorner.y * len);
  vec4 vp = uView * vec4(wp, 1.0);
  gl_Position = uProj * vp;
  vUv = vec2(aCorner.x + 0.5, aCorner.y);
  vSpeed = clamp((spd - 6.0) / 8.0, 0.25, 1.0);
  vDepth = -vp.z; vAlpha = aVelAlpha.w;
}`;

const GL2_RAIN_FS = `#version 300 es
precision highp float;
in vec2 vUv; in float vSpeed, vDepth, vAlpha;
uniform float uFlash;
out vec4 outCol;
void main(){
  float core = smoothstep(1.0, 0.08, abs(vUv.x - 0.5) * 2.0);
  float tip = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
  float fade = clamp(1.0 - vDepth / 52.0, 0.08, 1.0);
  float a = core * tip * (0.30 + vSpeed * 0.42) * vAlpha * fade;
  if(a < 0.01) discard;
  vec3 col = vec3(0.76, 0.87, 1.0) * (1.0 + uFlash * 0.5 + core * 0.25);
  outCol = vec4(col, a);
}`;

const GL2_SNOW_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aCorner;
layout(location=1) in vec4 aPosSize;
layout(location=2) in vec4 aParams;
uniform mat4 uProj, uView;
uniform float uTime;
out vec2 vUv; out float vSize, vDepth, vAlpha;
void main(){
  float ph = aParams.x, rot = aParams.y + uTime * 1.4, amp = aParams.z;
  vec3 sw = vec3(sin(uTime * 2.0 + ph) * amp * 0.25, cos(uTime * 1.3 + ph * 1.7) * 0.05, cos(uTime * 1.8 + ph) * amp * 0.25);
  vec3 c = aPosSize.xyz + sw;
  float cr = cos(rot), sr = sin(rot);
  vec2 rc = vec2(aCorner.x * cr - aCorner.y * sr, aCorner.x * sr + aCorner.y * cr);
  vec3 right = vec3(uView[0][0], uView[1][0], uView[2][0]);
  vec3 up = vec3(uView[0][1], uView[1][1], uView[2][1]);
  float sz = aPosSize.w * 2.8;
  vec4 vp = uView * vec4(c + right * (rc.x * sz) + up * (rc.y * sz), 1.0);
  gl_Position = uProj * vp;
  vUv = aCorner; vSize = aPosSize.w; vDepth = -vp.z; vAlpha = aParams.w;
}`;

const GL2_SNOW_FS = `#version 300 es
precision highp float;
in vec2 vUv; in float vSize, vDepth, vAlpha;
out vec4 outCol;
void main(){
  float d = length(vUv); if(d > 1.0) discard;
  float soft = smoothstep(1.0, 0.15, d);
  float sa = clamp((vSize - 0.008) / 0.024, 0.45, 1.0);
  float df = clamp(1.0 - vDepth / 54.0, 0.05, 1.0);
  float a = soft * sa * vAlpha * df * 0.9;
  if(a < 0.01) discard;
  outCol = vec4(vec3(0.94, 0.97, 1.0) * (1.0 + smoothstep(0.55, 0.0, d) * 0.3), a);
}`;

const GL2_FLAT_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aCorner;
layout(location=1) in vec4 aPosRad;
layout(location=2) in vec4 aMeta;
uniform mat4 uProj, uView;
uniform highp int uFlatMode;
out vec2 vUv; out vec3 vWPos; out float vDepth; out vec4 vMeta;
void main(){
  float r = aPosRad.w;
  if(uFlatMode == 0){ r *= (0.25 + clamp(aMeta.x, 0.0, 1.0) * 1.65); }
  vec3 wp;
  if(uFlatMode == 2){
    vec3 right = vec3(uView[0][0], uView[1][0], uView[2][0]);
    wp = aPosRad.xyz + right * (aCorner.x * r) + vec3(0.0, (aCorner.y * 0.5 + 0.5) * r * 0.38, 0.0);
  } else {
    wp = vec3(aPosRad.x + aCorner.x * r, aPosRad.y + 0.02, aPosRad.z + aCorner.y * r);
  }
  vec4 vp = uView * vec4(wp, 1.0);
  gl_Position = uProj * vp;
  vUv = aCorner; vWPos = wp; vDepth = -vp.z; vMeta = aMeta;
}`;

const GL2_FLAT_FS = `#version 300 es
precision highp float;
in vec2 vUv; in vec3 vWPos; in float vDepth; in vec4 vMeta;
uniform vec3 uCamPos, uFogCol;
uniform float uTime, uRainInt, uFlash, uFogDens;
uniform highp int uFlatMode;
out vec4 outCol;
float n2(vec2 p){ vec2 i=floor(p), f=fract(p), u=f*f*(3.0-2.0*f);
  float a=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5453);
  float b=fract(sin(dot(i+vec2(1.0,0.0),vec2(127.1,311.7)))*43758.5453);
  float c=fract(sin(dot(i+vec2(0.0,1.0),vec2(127.1,311.7)))*43758.5453);
  float d=fract(sin(dot(i+vec2(1.0,1.0),vec2(127.1,311.7)))*43758.5453);
  return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);
}
void main(){
  if(uFlatMode == 0){
    float r = length(vUv); if(r > 1.0) discard;
    float age = clamp(vMeta.x, 0.0, 1.0);
    float ring = smoothstep(0.16 * (1.0 - age * 0.45), 0.0, abs(r - (0.25 + age * 0.65)));
    float a = (ring * 0.72 + smoothstep(0.28, 0.0, r) * (1.0 - age) * 0.35) * (1.0 - age) * (1.0 - age) * vMeta.y;
    if(a < 0.01) discard;
    outCol = vec4(0.86, 0.92, 1.0, clamp(a, 0.0, 0.85)); return;
  }
  if(uFlatMode == 1){
    float ang = atan(vUv.y, vUv.x);
    float ir = 0.78 + sin(ang * 3.0 + vMeta.y) * 0.11 + cos(ang * 5.0 - vMeta.y * 1.3) * 0.07;
    float r = length(vUv); if(r > ir) discard;
    float wave = (sin(r * 26.0 - uTime * 9.5 + vMeta.y * 6.0) * 0.5 + 0.5) * uRainInt;
    vec3 vd = normalize(uCamPos - vWPos);
    float fr = clamp(0.28 + pow(1.0 - max(vd.y, 0.0), 3.0) * 0.72, 0.25, 0.98);
    vec3 refl = vec3(0.10, 0.16, 0.29) + vec3(0.45, 0.58, 0.82) * uFlash * 0.45 + vec3(0.98, 0.74, 0.38) * (0.26 + wave * 0.35) * smoothstep(0.95, 0.1, r);
    float a = smoothstep(ir, ir * 0.62, r) * (0.35 + vMeta.x * 0.55) * (1.0 - smoothstep(45.0, 95.0, vDepth));
    if(a < 0.01) discard;
    outCol = vec4(mix(vec3(0.03, 0.04, 0.07), refl, fr), clamp(a, 0.0, 0.84)); return;
  }
  float rad = length(vUv); if(rad > 1.0) discard;
  vec2 uv01 = vUv * 0.5 + 0.5;
  float wisp = n2(uv01 * 3.5 + vec2(uTime * 0.14 + vMeta.y, uTime * 0.06)) * 0.65 + n2(uv01 * 7.2 - vec2(uTime * 0.09, uTime * 0.04)) * 0.35;
  float hf = exp(-max(vWPos.y, 0.0) / 2.2);
  float df = smoothstep(2.0, 16.0, vDepth) * (1.0 - smoothstep(65.0, 115.0, vDepth));
  float a = smoothstep(1.0, 0.18, rad) * wisp * hf * df * vMeta.x * uFogDens * 0.36;
  if(a < 0.008) discard;
  outCol = vec4(uFogCol + vec3(0.06, 0.07, 0.10) + vec3(0.42, 0.50, 0.68) * uFlash * 0.35, clamp(a, 0.0, 0.44));
}`;

const GL2_BOLT_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec4 aParams;
uniform mat4 uProj, uView;
uniform float uFlash;
out float vInt, vEdge, vAge;
void main(){
  vec3 right = vec3(uView[0][0], uView[1][0], uView[2][0]);
  vec3 wp = aPos + right * (aParams.z * aParams.y);
  gl_Position = uProj * uView * vec4(wp, 1.0);
  vInt = aParams.x * max(0.35, uFlash); vEdge = abs(aParams.z); vAge = aParams.w;
}`;

const GL2_BOLT_FS = `#version 300 es
precision highp float;
in float vInt, vEdge, vAge;
out vec4 outCol;
void main(){
  float core = smoothstep(0.55, 0.0, vEdge);
  float halo = smoothstep(1.0, 0.15, vEdge);
  float fade = clamp(1.0 - vAge, 0.0, 1.0);
  float a = clamp((halo * 0.85 + core * 0.5) * fade, 0.0, 1.0);
  if(a < 0.01) discard;
  vec3 col = mix(vec3(0.55, 0.78, 1.0) * 1.9, vec3(1.0) * 3.2, core) * vInt * fade;
  outCol = vec4(col, a);
}`;

const FOG_LAYER_COUNT = 28;

/**
 * پاس رندر پشتیبان WebGL2 برای باران، پاشش، برف، چاله‌های آب، مه حجمی و رعد و برق با GPU Instancing
 */
export class WebGL2WeatherPass {
  private readonly gl: WebGL2RenderingContext;
  private rainProg: WebGLProgram | null = null;
  private snowProg: WebGLProgram | null = null;
  private flatProg: WebGLProgram | null = null;
  private boltProg: WebGLProgram | null = null;

  private rainVao: WebGLVertexArrayObject | null = null;
  private snowVao: WebGLVertexArrayObject | null = null;
  private flatVao: WebGLVertexArrayObject | null = null;
  private boltVao: WebGLVertexArrayObject | null = null;

  private rainInstBuf: WebGLBuffer | null = null;
  private snowInstBuf: WebGLBuffer | null = null;
  private flatInstBuf: WebGLBuffer | null = null;
  private boltBuf: WebGLBuffer | null = null;
  private readonly ownedBufs: WebGLBuffer[] = [];
  private readonly fogLayerData = new Float32Array(FOG_LAYER_COUNT * 8);

  public constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
  }

  public init(): void {
    const gl = this.gl;
    this.rainProg = this.makeProg(GL2_RAIN_VS, GL2_RAIN_FS);
    this.snowProg = this.makeProg(GL2_SNOW_VS, GL2_SNOW_FS);
    this.flatProg = this.makeProg(GL2_FLAT_VS, GL2_FLAT_FS);
    this.boltProg = this.makeProg(GL2_BOLT_VS, GL2_BOLT_FS);

    const rainQuad = new Float32Array([-0.5, 0, 0.5, 0, 0.5, 1, -0.5, 0, 0.5, 1, -0.5, 1]);
    const symQuad = new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]);

    const r = this.makeInstVao(rainQuad, 14000 * 32);
    this.rainVao = r.vao; this.rainInstBuf = r.instBuf;

    const s = this.makeInstVao(symQuad, 10000 * 32);
    this.snowVao = s.vao; this.snowInstBuf = s.instBuf;

    const f = this.makeInstVao(symQuad, 450 * 32);
    this.flatVao = f.vao; this.flatInstBuf = f.instBuf;

    this.boltVao = gl.createVertexArray();
    this.boltBuf = gl.createBuffer();
    if (this.boltVao && this.boltBuf) {
      gl.bindVertexArray(this.boltVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.boltBuf);
      gl.bufferData(gl.ARRAY_BUFFER, 4200 * 28, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
      gl.bindVertexArray(null);
      this.ownedBufs.push(this.boltBuf);
    }
  }

  public render(
    batch: WeatherRenderBatch,
    camera: Camera,
    proj: Float32Array,
    view: Float32Array,
    time: number
  ): void {
    const gl = this.gl;
    if (!this.rainProg || !this.snowProg || !this.flatProg || !this.boltProg) return;

    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    // ۱ تا ۳: چاله‌ها، پاشش‌ها و مه حجمی
    if (this.flatVao && this.flatInstBuf) {
      gl.useProgram(this.flatProg);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.flatProg, 'uProj'), false, proj);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.flatProg, 'uView'), false, view);
      gl.uniform3f(gl.getUniformLocation(this.flatProg, 'uCamPos'), camera.position.x, camera.position.y, camera.position.z);
      gl.uniform3f(gl.getUniformLocation(this.flatProg, 'uFogCol'), batch.fog.color[0], batch.fog.color[1], batch.fog.color[2]);
      gl.uniform1f(gl.getUniformLocation(this.flatProg, 'uTime'), time);
      gl.uniform1f(gl.getUniformLocation(this.flatProg, 'uRainInt'), batch.rainIntensity);
      gl.uniform1f(gl.getUniformLocation(this.flatProg, 'uFlash'), batch.lightningFlash);
      gl.uniform1f(gl.getUniformLocation(this.flatProg, 'uFogDens'), batch.fog.density);
      const uMode = gl.getUniformLocation(this.flatProg, 'uFlatMode');
      gl.bindVertexArray(this.flatVao);

      if (batch.puddleCount > 0) {
        gl.uniform1i(uMode, 1);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.flatInstBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, batch.puddleInstances.subarray(0, batch.puddleCount * 8));
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, batch.puddleCount);
      }
      if (batch.splashCount > 0) {
        gl.uniform1i(uMode, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.flatInstBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, batch.splashInstances.subarray(0, batch.splashCount * 8));
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, batch.splashCount);
      }
      if (batch.fog.active) {
        this.fillFogLayers(camera, batch);
        gl.uniform1i(uMode, 2);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.flatInstBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.fogLayerData);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, FOG_LAYER_COUNT);
      }
    }

    // ۴. باران Instanced
    if (batch.rainCount > 0 && this.rainVao && this.rainInstBuf) {
      gl.useProgram(this.rainProg);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.rainProg, 'uProj'), false, proj);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.rainProg, 'uView'), false, view);
      gl.uniform3f(gl.getUniformLocation(this.rainProg, 'uCamPos'), camera.position.x, camera.position.y, camera.position.z);
      gl.uniform3f(gl.getUniformLocation(this.rainProg, 'uWind'), batch.windVector.x, batch.windVector.y, batch.windVector.z);
      gl.uniform1f(gl.getUniformLocation(this.rainProg, 'uFlash'), batch.lightningFlash);
      gl.bindVertexArray(this.rainVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.rainInstBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, batch.rainInstances.subarray(0, batch.rainCount * 8));
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, batch.rainCount);
    }

    // ۵. برف Instanced
    if (batch.snowCount > 0 && this.snowVao && this.snowInstBuf) {
      gl.useProgram(this.snowProg);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.snowProg, 'uProj'), false, proj);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.snowProg, 'uView'), false, view);
      gl.uniform1f(gl.getUniformLocation(this.snowProg, 'uTime'), time);
      gl.bindVertexArray(this.snowVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.snowInstBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, batch.snowInstances.subarray(0, batch.snowCount * 8));
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, batch.snowCount);
    }

    // ۶. رعد و برق با ترکیب تجمعی (Additive)
    if (batch.lightningVertexCount > 0 && this.boltVao && this.boltBuf) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.useProgram(this.boltProg);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.boltProg, 'uProj'), false, proj);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.boltProg, 'uView'), false, view);
      gl.uniform1f(gl.getUniformLocation(this.boltProg, 'uFlash'), batch.lightningFlash);
      gl.bindVertexArray(this.boltVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.boltBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, batch.lightningVertices.subarray(0, batch.lightningVertexCount * 7));
      gl.drawArrays(gl.TRIANGLES, 0, batch.lightningVertexCount);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    }

    gl.bindVertexArray(null);
    gl.depthMask(true);
  }

  private fillFogLayers(camera: Camera, batch: WeatherRenderBatch): void {
    const ox = batch.fog.movementOffset[0];
    const oz = batch.fog.movementOffset[2];
    for (let i = 0; i < FOG_LAYER_COUNT; i++) {
      const ang = (i / FOG_LAYER_COUNT) * Math.PI * 2 + ox * 0.015;
      const ring = 12 + (i % 5) * 14;
      const o = i * 8;
      this.fogLayerData[o] = camera.position.x + Math.cos(ang) * ring + ((ox + i * 7) % 10) - 5;
      this.fogLayerData[o + 1] = 0.2 + (i % 3) * 1.1;
      this.fogLayerData[o + 2] = camera.position.z + Math.sin(ang) * ring + ((oz + i * 5) % 10) - 5;
      this.fogLayerData[o + 3] = 14 + (i % 4) * 5;
      this.fogLayerData[o + 4] = 0.65 + (i % 3) * 0.15;
      this.fogLayerData[o + 5] = i * 1.37;
      this.fogLayerData[o + 6] = batch.fog.heightFalloff;
      this.fogLayerData[o + 7] = 1;
    }
  }

  private makeInstVao(quad: Float32Array, instBytes: number): { vao: WebGLVertexArrayObject | null; instBuf: WebGLBuffer | null } {
    const gl = this.gl;
    const vao = gl.createVertexArray();
    const qBuf = gl.createBuffer();
    const instBuf = gl.createBuffer();
    if (!vao || !qBuf || !instBuf) return { vao: null, instBuf: null };
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, qBuf); gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, instBuf); gl.bufferData(gl.ARRAY_BUFFER, instBytes, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 16); gl.vertexAttribDivisor(2, 1);
    gl.bindVertexArray(null);
    this.ownedBufs.push(qBuf, instBuf);
    return { vao, instBuf };
  }

  private makeProg(vsSrc: string, fsSrc: string): WebGLProgram {
    const gl = this.gl;
    const compile = (type: number, src: string): WebGLShader => {
      const sh = gl.createShader(type);
      if (!sh) throw new Error('خطا در ساخت شیدر آب‌وهوا WebGL2');
      gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(sh) ?? 'خطای کامپایل شیدر آب‌وهوا';
        gl.deleteShader(sh); throw new Error(log);
      }
      return sh;
    };
    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    const prog = gl.createProgram();
    if (!prog) throw new Error('خطا در ساخت برنامه شیدر آب‌وهوا');
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    gl.deleteShader(vs); gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(prog) ?? 'خطای لینک شیدر آب‌وهوا';
      gl.deleteProgram(prog); throw new Error(log);
    }
    return prog;
  }

  public dispose(): void {
    const gl = this.gl;
    for (const b of this.ownedBufs) gl.deleteBuffer(b);
    this.ownedBufs.length = 0;
    for (const v of [this.rainVao, this.snowVao, this.flatVao, this.boltVao]) if (v) gl.deleteVertexArray(v);
    for (const p of [this.rainProg, this.snowProg, this.flatProg, this.boltProg]) if (p) gl.deleteProgram(p);
  }
}
