import type { CharacterRenderBatch, CharacterType, SkinnedMeshData } from '@/character/types';
import { GL2_CHAR_FS, GL2_CHAR_VS, GL2_NPC_INST_VS } from './shaders/webgl2CharacterShaders';

interface GlCharEntry {
  readonly vao: WebGLVertexArrayObject;
  readonly instVao: WebGLVertexArrayObject;
  readonly instBuf: WebGLBuffer;
  readonly bufs: WebGLBuffer[];
  readonly tex: WebGLTexture;
  readonly indexCount: number;
}

/**
 * زیرسیستم رندر WebGL2 کاراکترها: پوسته‌بندی اسکلتی ۶۴ استخوانی و Instanced Rendering برای NPCها
 */
export class WebGL2CharacterPass {
  private readonly gl: WebGL2RenderingContext;
  private readonly skinProg: WebGLProgram;
  private readonly npcProg: WebGLProgram;
  private readonly entries: Map<CharacterType, GlCharEntry> = new Map();

  public constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    this.skinProg = this.compileProgram(GL2_CHAR_VS, GL2_CHAR_FS);
    this.npcProg = this.compileProgram(GL2_NPC_INST_VS, GL2_CHAR_FS);
  }

  private compileProgram(vsSrc: string, fsSrc: string): WebGLProgram {
    const gl = this.gl;
    const make = (type: number, src: string): WebGLShader => {
      const s = gl.createShader(type);
      if (!s) throw new Error('خطا در ساخت شیدر کاراکتر WebGL2');
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(s) ?? 'خطای کامپایل شیدر کاراکتر';
        gl.deleteShader(s);
        throw new Error(log);
      }
      return s;
    };
    const vs = make(gl.VERTEX_SHADER, vsSrc);
    const fs = make(gl.FRAGMENT_SHADER, fsSrc);
    const p = gl.createProgram();
    if (!p) throw new Error('خطا در ساخت برنامه شیدر کاراکتر WebGL2');
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(p) ?? 'خطای لینک شیدر کاراکتر';
      gl.deleteProgram(p);
      throw new Error(log);
    }
    return p;
  }

  private ensureEntry(type: CharacterType, mesh: SkinnedMeshData, atlas: HTMLCanvasElement): GlCharEntry {
    const existing = this.entries.get(type);
    if (existing) return existing;

    const gl = this.gl;
    const bufs: WebGLBuffer[] = [];

    const makeBuf = (data: Float32Array): WebGLBuffer => {
      const b = gl.createBuffer();
      if (!b) throw new Error('خطا در ساخت بافر کاراکتر WebGL2');
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      bufs.push(b);
      return b;
    };

    const posB = makeBuf(mesh.positions);
    const normB = makeBuf(mesh.normals);
    const uvB = makeBuf(mesh.uvs);
    const biB = makeBuf(mesh.boneIndices);
    const bwB = makeBuf(mesh.boneWeights);
    const mtB = makeBuf(mesh.materialTags);

    const idxB = gl.createBuffer();
    const instBuf = gl.createBuffer();
    const vao = gl.createVertexArray();
    const instVao = gl.createVertexArray();
    const tex = gl.createTexture();
    if (!idxB || !instBuf || !vao || !instVao || !tex) {
      throw new Error('خطا در تخصیص منابع WebGL2 کاراکتر');
    }
    bufs.push(idxB, instBuf);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxB);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);

    const bindBase = (): void => {
      const bindAttr = (loc: number, b: WebGLBuffer, comps: number): void => {
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, comps, gl.FLOAT, false, 0, 0);
      };
      bindAttr(0, posB, 3);
      bindAttr(1, normB, 3);
      bindAttr(2, uvB, 2);
      bindAttr(3, biB, 4);
      bindAttr(4, bwB, 4);
      bindAttr(5, mtB, 1);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxB);
    };

    gl.bindVertexArray(vao);
    bindBase();

    gl.bindVertexArray(instVao);
    bindBase();
    gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(50 * 8), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(6);
    gl.vertexAttribPointer(6, 4, gl.FLOAT, false, 32, 0);
    gl.vertexAttribDivisor(6, 1);
    gl.enableVertexAttribArray(7);
    gl.vertexAttribPointer(7, 4, gl.FLOAT, false, 32, 16);
    gl.vertexAttribDivisor(7, 1);
    gl.bindVertexArray(null);

    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindTexture(gl.TEXTURE_2D, null);

    const entry: GlCharEntry = { vao, instVao, instBuf, bufs, tex, indexCount: mesh.indexCount };
    this.entries.set(type, entry);
    return entry;
  }

  /** رندر کاراکتر بازیکن (پوسته‌بندی کامل) و دسته‌های NPC (Instanced) */
  public render(
    batch: CharacterRenderBatch,
    proj: Float32Array,
    view: Float32Array,
    camPos: readonly [number, number, number],
    lightDir: readonly [number, number, number],
    amb: readonly [number, number, number],
    sun: readonly [number, number, number],
    fog: readonly [number, number, number],
    fogDensity: number,
    lightCount: number,
    lightPosArr: Float32Array,
    lightColArr: Float32Array
  ): void {
    const gl = this.gl;
    const setShared = (prog: WebGLProgram): void => {
      gl.useProgram(prog);
      gl.uniformMatrix4fv(gl.getUniformLocation(prog, 'uProj'), false, proj);
      gl.uniformMatrix4fv(gl.getUniformLocation(prog, 'uView'), false, view);
      gl.uniform3f(gl.getUniformLocation(prog, 'uCamPos'), camPos[0], camPos[1], camPos[2]);
      gl.uniform3f(gl.getUniformLocation(prog, 'uLightDir'), lightDir[0], lightDir[1], lightDir[2]);
      gl.uniform3f(gl.getUniformLocation(prog, 'uAmb'), amb[0], amb[1], amb[2]);
      gl.uniform3f(gl.getUniformLocation(prog, 'uSun'), sun[0], sun[1], sun[2]);
      gl.uniform3f(gl.getUniformLocation(prog, 'uFog'), fog[0], fog[1], fog[2]);
      gl.uniform1f(gl.getUniformLocation(prog, 'uFogDensity'), fogDensity);
      gl.uniform1i(gl.getUniformLocation(prog, 'uLightCount'), lightCount);
      gl.uniform4fv(gl.getUniformLocation(prog, 'uLightPos'), lightPosArr);
      gl.uniform4fv(gl.getUniformLocation(prog, 'uLightCol'), lightColArr);
      gl.uniform1i(gl.getUniformLocation(prog, 'uTex'), 0);
    };

    if (batch.activeCharacters.length > 0) {
      setShared(this.skinProg);
      const uModel = gl.getUniformLocation(this.skinProg, 'uModel');
      const uBones = gl.getUniformLocation(this.skinProg, 'uBones[0]');
      for (const unit of batch.activeCharacters) {
        const entry = this.ensureEntry(unit.type, unit.meshData, unit.atlasTexture);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, entry.tex);
        gl.uniformMatrix4fv(uModel, false, unit.modelMatrix);
        gl.uniformMatrix4fv(uBones, false, unit.boneMatrices.subarray(0, 52 * 16));
        gl.bindVertexArray(entry.vao);
        gl.drawElements(gl.TRIANGLES, entry.indexCount, gl.UNSIGNED_INT, 0);
      }
    }

    if (batch.npcBatches.length > 0) {
      setShared(this.npcProg);
      for (const nb of batch.npcBatches) {
        if (nb.count <= 0) continue;
        const entry = this.ensureEntry(nb.type, nb.meshData, nb.atlasTexture);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, entry.tex);
        gl.bindBuffer(gl.ARRAY_BUFFER, entry.instBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, nb.instances);
        gl.bindVertexArray(entry.instVao);
        gl.drawElementsInstanced(gl.TRIANGLES, entry.indexCount, gl.UNSIGNED_INT, 0, nb.count);
      }
    }
    gl.bindVertexArray(null);
  }

  public dispose(): void {
    const gl = this.gl;
    for (const e of this.entries.values()) {
      gl.deleteVertexArray(e.vao);
      gl.deleteVertexArray(e.instVao);
      gl.deleteTexture(e.tex);
      for (const b of e.bufs) gl.deleteBuffer(b);
    }
    this.entries.clear();
    gl.deleteProgram(this.skinProg);
    gl.deleteProgram(this.npcProg);
  }
}
