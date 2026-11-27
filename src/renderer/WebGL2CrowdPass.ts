import type { CrowdRenderBatch } from '@/crowd/types';
import { buildCrowdLodMeshes, type CrowdLodGeometry } from './InstancedRenderer';

const CROWD_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNorm;
layout(location=2) in vec2 aUv;
layout(location=3) in float aPartTag;
layout(location=4) in vec4 iCol0;
layout(location=5) in vec4 iCol1;
layout(location=6) in vec4 iCol2;
layout(location=7) in vec4 iCol3;
layout(location=8) in vec4 iAnim0;
layout(location=9) in vec4 iAnim1;
layout(location=10) in vec3 iTint;
layout(location=11) in vec3 iScale;

uniform mat4 uProj;
uniform mat4 uView;

out vec3 vWorldPos;
out vec3 vWorldNorm;
out vec2 vUv;
out vec3 vTint;
out vec2 vPartSkin;
out float vDepth;

void main() {
  float wIdle = iAnim0.x, wWalk = iAnim0.y, wMarch = iAnim0.z, wChant = iAnim0.w;
  float wCeleb = iAnim1.x, wFear = iAnim1.y, phase = iAnim1.z, amp = max(iAnim1.w, 0.25);

  vec3 p = vec3(aPos.x * iScale.x, aPos.y * iScale.y, aPos.z * iScale.x);
  float tag = floor(aPartTag + 0.5);
  float stride = wWalk + wMarch * 1.2;
  p.y += abs(sin(phase * 3.2)) * 0.035 * stride + sin(phase * 1.3) * 0.01 * wIdle
       + max(0.0, sin(phase * 5.2)) * 0.16 * wCeleb * amp + max(0.0, sin(phase)) * 0.045 * wChant * amp;

  float legSwing = sin(phase * 3.2) * 0.26 * stride;
  if (tag == 5.0) {
    p.z += legSwing * clamp((0.88 * iScale.y - p.y) / max(0.2, iScale.y), 0.0, 1.0);
  } else if (tag == 6.0) {
    p.z -= legSwing * clamp((0.88 * iScale.y - p.y) / max(0.2, iScale.y), 0.0, 1.0);
  } else if (tag == 3.0 || tag == 4.0) {
    float side = tag == 3.0 ? -1.0 : 1.0;
    float shoulderY = 1.38 * iScale.y;
    float armDelta = max(0.0, shoulderY - p.y);
    p.z -= side * legSwing * 0.72 * armDelta;
    float raiseW = clamp(wChant * 1.15 + wCeleb * 0.95, 0.0, 1.0);
    if (raiseW > 0.01) {
      float pump = sin(phase * (wCeleb > wChant ? 2.2 : 1.0)) * 0.12 * amp;
      p.y = mix(p.y, shoulderY + armDelta * 0.92 + pump, raiseW);
      p.z += 0.12 * raiseW * armDelta;
    }
    if (wFear > 0.01) { p.z += 0.14 * wFear; p.y -= 0.08 * wFear; }
  }

  mat4 model = mat4(iCol0, iCol1, iCol2, iCol3);
  vec4 wp = model * vec4(p, 1.0);
  vec4 vp = uView * wp;
  gl_Position = uProj * vp;
  vWorldPos = wp.xyz;
  vWorldNorm = normalize((model * vec4(aNorm, 0.0)).xyz);
  vUv = aUv;
  vTint = iTint;
  vPartSkin = vec2(tag, iScale.z);
  vDepth = -vp.z;
}`;

const CROWD_FS = `#version 300 es
precision highp float;
in vec3 vWorldPos;
in vec3 vWorldNorm;
in vec2 vUv;
in vec3 vTint;
in vec2 vPartSkin;
in float vDepth;

uniform vec3 uCamPos;
uniform vec3 uLightDir;
uniform vec3 uAmbient;
uniform vec3 uSunColor;
uniform vec3 uFogColor;
uniform float uFogDensity;
uniform int uLightCount;
uniform vec4 uLightPos[16];
uniform vec4 uLightCol[16];

out vec4 fragColor;

void main() {
  vec3 n = normalize(vWorldNorm);
  vec3 lDir = normalize(uLightDir);
  vec3 vDir = normalize(uCamPos - vWorldPos);
  float tag = floor(vPartSkin.x + 0.5);
  float st = clamp(vPartSkin.y, 0.0, 1.0);

  vec3 albedo = vTint;
  if (tag == 1.0) albedo = mix(vec3(0.92, 0.76, 0.64), vec3(0.68, 0.49, 0.37), st);
  else if (tag == 2.0) albedo = mix(vec3(0.10, 0.09, 0.09), vec3(0.45, 0.43, 0.41), fract(st * 3.7) * 0.45);
  else if (tag == 5.0 || tag == 6.0) albedo = vTint * 0.48 + vec3(0.05, 0.06, 0.08);

  vec3 diff = uAmbient * 1.48 + uSunColor * max(dot(n, lDir), 0.0) * 0.65;
  for (int i = 0; i < 16; i++) {
    if (i >= uLightCount) break;
    vec3 toL = uLightPos[i].xyz - vWorldPos;
    float d = length(toL);
    float r = max(uLightPos[i].w, 1.0);
    if (d < r * 1.45) {
      float att = (1.0 / (1.0 + 0.085 * d * d)) * clamp(1.0 - d / (r * 1.45), 0.0, 1.0);
      diff += uLightCol[i].rgb * uLightCol[i].w * att * max(dot(n, toL / max(d, 0.001)), 0.0) * 1.1;
    }
  }

  float ao = clamp(0.68 + vWorldPos.y * 0.3, 0.68, 1.0);
  float rim = pow(1.0 - max(dot(n, vDir), 0.0), 2.7);
  vec3 lit = albedo * diff * ao + vec3(0.44, 0.62, 0.95) * rim * 0.42;
  float fogF = clamp(1.0 - exp(-pow(max(vDepth, 0.0) * max(uFogDensity, 0.012), 1.42)), 0.0, 0.92);
  fragColor = vec4(mix(lit, uFogColor, fogF), 1.0);
}`;

const IMP_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aQuad;
layout(location=1) in vec2 aUv;
layout(location=2) in vec3 iPos;
layout(location=3) in vec2 iSize;
layout(location=4) in vec4 iUvRect;
layout(location=5) in vec3 iTint;

uniform mat4 uProj;
uniform mat4 uView;
out vec2 vUv;
out vec3 vTint;
out float vDepth;

void main() {
  vec3 right = normalize(vec3(uView[0][0], 0.0, uView[2][0]));
  vec3 wp = iPos + right * (aQuad.x * iSize.x) + vec3(0.0, aQuad.y * iSize.y, 0.0);
  vec4 vp = uView * vec4(wp, 1.0);
  gl_Position = uProj * vp;
  vUv = vec2(iUvRect.x + aUv.x * iUvRect.z, iUvRect.y + aUv.y * iUvRect.w);
  vTint = iTint;
  vDepth = -vp.z;
}`;

const IMP_FS = `#version 300 es
precision highp float;
in vec2 vUv;
in vec3 vTint;
in float vDepth;
uniform sampler2D uAtlas;
uniform vec3 uAmbient;
uniform vec3 uSunColor;
uniform vec3 uFogColor;
uniform float uFogDensity;
out vec4 fragColor;

void main() {
  vec4 tex = texture(uAtlas, vUv);
  if (tex.a < 0.35) discard;
  vec3 baseCol = tex.rgb * mix(vec3(1.0), vTint * 1.85, 0.55);
  vec3 lit = baseCol * (uAmbient * 1.55 + uSunColor * 0.42);
  float fogF = clamp(1.0 - exp(-pow(max(vDepth, 0.0) * max(uFogDensity, 0.012), 1.42)), 0.0, 0.94);
  fragColor = vec4(mix(lit, uFogColor, fogF), 1.0);
}`;

interface GlLod {
  vao: WebGLVertexArrayObject;
  vb: WebGLBuffer;
  ib: WebGLBuffer;
  instBuf: WebGLBuffer;
  indexCount: number;
}

/**
 * پاس رندر GPU Instanced جمعیت و بیلبوردهای Impostor برای موتور پشتیبان WebGL2
 */
export class WebGL2CrowdPass {
  private readonly gl: WebGL2RenderingContext;
  private crowdProg: WebGLProgram | null = null;
  private impProg: WebGLProgram | null = null;
  private lod0: GlLod | null = null;
  private lod1: GlLod | null = null;
  private lod2: GlLod | null = null;
  private impVao: WebGLVertexArrayObject | null = null;
  private impQuadVb: WebGLBuffer | null = null;
  private impQuadIb: WebGLBuffer | null = null;
  private impInstBuf: WebGLBuffer | null = null;
  private impTex: WebGLTexture | null = null;
  private impUploaded = false;

  public constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
  }

  public init(): void {
    const gl = this.gl;
    this.crowdProg = this.createProgram(CROWD_VS, CROWD_FS);
    this.impProg = this.createProgram(IMP_VS, IMP_FS);

    const geoms = buildCrowdLodMeshes();
    this.lod0 = this.createLodVao(geoms.lod0);
    this.lod1 = this.createLodVao(geoms.lod1);
    this.lod2 = this.createLodVao(geoms.lod2);

    // ساخت VAO بیلبورد Impostor
    this.impVao = gl.createVertexArray();
    gl.bindVertexArray(this.impVao);
    this.impQuadVb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.impQuadVb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, 0, 0, 1, 0.5, 0, 1, 1, 0.5, 1, 1, 0, -0.5, 1, 0, 0]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8);

    this.impInstBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.impInstBuf);
    gl.bufferData(gl.ARRAY_BUFFER, 5000 * 48, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 48, 0); gl.vertexAttribDivisor(2, 1);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 48, 12); gl.vertexAttribDivisor(3, 1);
    gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 48, 20); gl.vertexAttribDivisor(4, 1);
    gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 3, gl.FLOAT, false, 48, 36); gl.vertexAttribDivisor(5, 1);

    this.impQuadIb = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.impQuadIb);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
  }

  public render(
    batch: CrowdRenderBatch,
    proj: Float32Array,
    view: Float32Array,
    camPos: readonly [number, number, number],
    lightDir: readonly [number, number, number],
    ambient: readonly [number, number, number],
    sunColor: readonly [number, number, number],
    fogColor: readonly [number, number, number],
    fogDensity: number,
    lightCount: number,
    lightPosArr: Float32Array,
    lightColArr: Float32Array
  ): void {
    const gl = this.gl;
    if (!this.crowdProg) return;

    gl.useProgram(this.crowdProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.crowdProg, 'uProj'), false, proj);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.crowdProg, 'uView'), false, view);
    gl.uniform3f(gl.getUniformLocation(this.crowdProg, 'uCamPos'), camPos[0], camPos[1], camPos[2]);
    gl.uniform3f(gl.getUniformLocation(this.crowdProg, 'uLightDir'), lightDir[0], lightDir[1], lightDir[2]);
    gl.uniform3f(gl.getUniformLocation(this.crowdProg, 'uAmbient'), ambient[0], ambient[1], ambient[2]);
    gl.uniform3f(gl.getUniformLocation(this.crowdProg, 'uSunColor'), sunColor[0], sunColor[1], sunColor[2]);
    gl.uniform3f(gl.getUniformLocation(this.crowdProg, 'uFogColor'), fogColor[0], fogColor[1], fogColor[2]);
    gl.uniform1f(gl.getUniformLocation(this.crowdProg, 'uFogDensity'), fogDensity);
    gl.uniform1i(gl.getUniformLocation(this.crowdProg, 'uLightCount'), lightCount);
    gl.uniform4fv(gl.getUniformLocation(this.crowdProg, 'uLightPos'), lightPosArr);
    gl.uniform4fv(gl.getUniformLocation(this.crowdProg, 'uLightCol'), lightColArr);

    this.drawLod(this.lod0, batch.lod0Data, batch.lod0Count);
    this.drawLod(this.lod1, batch.lod1Data, batch.lod1Count);
    this.drawLod(this.lod2, batch.lod2Data, batch.lod2Count);

    // رندر بیلبوردهای Impostor برای افراد دور
    if (batch.impostorCount > 0 && this.impProg && this.impVao && this.impInstBuf) {
      if (!this.impUploaded && batch.impostorAtlas) {
        this.uploadImpostorAtlas(batch.impostorAtlas);
      }
      if (this.impTex) {
        gl.useProgram(this.impProg);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.impProg, 'uProj'), false, proj);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.impProg, 'uView'), false, view);
        gl.uniform3f(gl.getUniformLocation(this.impProg, 'uAmbient'), ambient[0], ambient[1], ambient[2]);
        gl.uniform3f(gl.getUniformLocation(this.impProg, 'uSunColor'), sunColor[0], sunColor[1], sunColor[2]);
        gl.uniform3f(gl.getUniformLocation(this.impProg, 'uFogColor'), fogColor[0], fogColor[1], fogColor[2]);
        gl.uniform1f(gl.getUniformLocation(this.impProg, 'uFogDensity'), fogDensity);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.impTex);
        gl.uniform1i(gl.getUniformLocation(this.impProg, 'uAtlas'), 0);

        const count = Math.min(batch.impostorCount, 5000);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.impInstBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, batch.impostorData.subarray(0, count * 12));
        gl.bindVertexArray(this.impVao);
        gl.drawElementsInstanced(gl.TRIANGLES, 6, gl.UNSIGNED_INT, 0, count);
      }
    }
    gl.bindVertexArray(null);
  }

  private drawLod(lod: GlLod | null, data: Float32Array, rawCount: number): void {
    const count = Math.min(rawCount, 5000);
    if (!lod || count <= 0) return;
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, lod.instBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, count * 30));
    gl.bindVertexArray(lod.vao);
    gl.drawElementsInstanced(gl.TRIANGLES, lod.indexCount, gl.UNSIGNED_INT, 0, count);
  }

  private createLodVao(geom: CrowdLodGeometry): GlLod {
    const gl = this.gl;
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    const vb = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, geom.vertices, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 36, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 36, 24);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 36, 32);

    const instBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
    gl.bufferData(gl.ARRAY_BUFFER, 5000 * 120, gl.DYNAMIC_DRAW);
    const attrs: ReadonlyArray<[number, number, number]> = [
      [4, 4, 0], [5, 4, 16], [6, 4, 32], [7, 4, 48],
      [8, 4, 64], [9, 4, 80], [10, 3, 96], [11, 3, 108],
    ];
    for (const [loc, size, off] of attrs) {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 120, off);
      gl.vertexAttribDivisor(loc, 1);
    }

    const ib = gl.createBuffer()!;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geom.indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, vb, ib, instBuf, indexCount: geom.indexCount };
  }

  private uploadImpostorAtlas(canvas: HTMLCanvasElement): void {
    const gl = this.gl;
    this.impTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.impTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.impUploaded = true;
  }

  private createProgram(vsSrc: string, fsSrc: string): WebGLProgram | null {
    const gl = this.gl;
    const vs = gl.createShader(gl.VERTEX_SHADER);
    const fs = gl.createShader(gl.FRAGMENT_SHADER);
    if (!vs || !fs) return null;
    gl.shaderSource(vs, vsSrc); gl.compileShader(vs);
    gl.shaderSource(fs, fsSrc); gl.compileShader(fs);
    if (!gl.getShaderParameter(vs, gl.COMPILE_STATUS) || !gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(vs) || gl.getShaderInfoLog(fs) || 'WebGL2 crowd shader compile failed';
      gl.deleteShader(vs); gl.deleteShader(fs);
      throw new Error(log);
    }
    const prog = gl.createProgram();
    if (!prog) { gl.deleteShader(vs); gl.deleteShader(fs); return null; }
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    gl.deleteShader(vs); gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(prog) || 'WebGL2 crowd shader link failed';
      gl.deleteProgram(prog);
      throw new Error(log);
    }
    return prog;
  }

  public dispose(): void {
    const gl = this.gl;
    for (const l of [this.lod0, this.lod1, this.lod2]) {
      if (!l) continue;
      gl.deleteVertexArray(l.vao); gl.deleteBuffer(l.vb); gl.deleteBuffer(l.ib); gl.deleteBuffer(l.instBuf);
    }
    if (this.impVao) gl.deleteVertexArray(this.impVao);
    if (this.impQuadVb) gl.deleteBuffer(this.impQuadVb);
    if (this.impQuadIb) gl.deleteBuffer(this.impQuadIb);
    if (this.impInstBuf) gl.deleteBuffer(this.impInstBuf);
    if (this.impTex) gl.deleteTexture(this.impTex);
    if (this.crowdProg) gl.deleteProgram(this.crowdProg);
    if (this.impProg) gl.deleteProgram(this.impProg);
  }
}
