import { NIGHT_LIGHTING } from '@/config/constants';
import type { GraphicsBackend, MeshData, RenderSceneData } from '@/config/types';
import { Mat4 } from '@/math/Mat4';
import type { WorldRenderBatch } from '@/world/types';
import type { Camera } from './Camera';
import { Renderer } from './Renderer';
import { WebGL2CharacterPass } from './WebGL2CharacterPass';
import { WebGL2CrowdPass } from './WebGL2CrowdPass';
import { WebGL2WeatherPass } from './WebGL2WeatherPass';
import { GL2_INST_FS, GL2_INST_VS, GL2_POST_FS, GL2_POST_VS, GL2_SKY_FS, GL2_SKY_VS, GL2_SURF_FS, GL2_SURF_VS } from './shaders/webgl2Shaders';

interface GlMesh {
  readonly vao: WebGLVertexArrayObject;
  readonly bufs: WebGLBuffer[];
  readonly indexCount: number;
}

interface GlInstBatch {
  readonly vao: WebGLVertexArrayObject;
  readonly instBuf: WebGLBuffer;
  readonly indexCount: number;
  readonly count: number;
  readonly mode: number;
  readonly texKey: string;
  readonly tint: readonly [number, number, number];
}

const IDENTITY_MAT = Mat4.identity().toArray();

/**
 * رندرر پشتیبان کامل WebGL2 با هم‌ارزی کامل بصری با WebGPU:
 * شهر پروسیجرال، ۱۶ چراغ، Instanced Rendering، پرچم واقع‌گرایانه و پس‌پردازش Bloom+ACES
 */
export class WebGL2Fallback extends Renderer {
  private gl: WebGL2RenderingContext | null = null;
  private skyProg: WebGLProgram | null = null;
  private surfProg: WebGLProgram | null = null;
  private instProg: WebGLProgram | null = null;
  private postProg: WebGLProgram | null = null;
  private charPass: WebGL2CharacterPass | null = null;
  private crowdPass: WebGL2CrowdPass | null = null;
  private weatherPass: WebGL2WeatherPass | null = null;

  private postFbo: WebGLFramebuffer | null = null;
  private postColorTex: WebGLTexture | null = null;
  private postDepthRb: WebGLRenderbuffer | null = null;
  private postVao: WebGLVertexArrayObject | null = null;

  private skyVao: WebGLVertexArrayObject | null = null;
  private skyIdxCount = 0;
  private groundMesh: GlMesh | null = null;
  private poleMesh: GlMesh | null = null;
  private asphaltMesh: GlMesh | null = null;
  private sidewalkMesh: GlMesh | null = null;
  private plazaMesh: GlMesh | null = null;

  private brickMesh: GlMesh | null = null;
  private plasterMesh: GlMesh | null = null;
  private concreteMesh: GlMesh | null = null;
  private windowMesh: GlMesh | null = null;
  private lastBrickRef: MeshData | null = null;
  private lastPlasterRef: MeshData | null = null;
  private lastConcreteRef: MeshData | null = null;
  private lastWindowRef: MeshData | null = null;

  private lampPoleBatch: GlInstBatch | null = null;
  private lampBulbBatch: GlInstBatch | null = null;
  private furnitureBatches: GlInstBatch[] = [];

  private flagVao: WebGLVertexArrayObject | null = null;
  private flagPosBuf: WebGLBuffer | null = null;
  private flagNormBuf: WebGLBuffer | null = null;
  private flagIdxCount = 0;

  private readonly textures: Map<string, WebGLTexture> = new Map();
  private readonly buffers: WebGLBuffer[] = [];
  private readonly vaos: WebGLVertexArrayObject[] = [];
  private readonly lightPosArr = new Float32Array(16 * 4);
  private readonly lightColArr = new Float32Array(16 * 4);

  private sceneUploaded = false;
  private worldUploaded = false;
  private contextLost = false;
  private readonly boundLost: (e: Event) => void;
  private readonly boundRestored: () => void;

  public constructor() {
    super();
    this.boundLost = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
      console.warn('[WebGL2Fallback] Context lost — waiting for restoration');
    };
    this.boundRestored = () => {
      this.contextLost = false;
      this.sceneUploaded = false;
      this.worldUploaded = false;
      // Rebuild post-processing FBO after restoration
      if (this.gl && this.canvas) {
        try {
          this.resize(this.canvas.width || window.innerWidth, this.canvas.height || window.innerHeight);
          console.info('[WebGL2Fallback] Context restored');
        } catch (e) {
          console.warn('[WebGL2Fallback] Restore failed', e);
        }
      }
    };
  }

  public getBackendName(): GraphicsBackend { return 'WebGL2'; }

  public async init(canvas: HTMLCanvasElement): Promise<boolean> {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' })
      ?? canvas.getContext('webgl2', { antialias: false, alpha: false }) ?? canvas.getContext('webgl2');
    if (!gl) return false;
    this.canvas = canvas; this.gl = gl;
    canvas.addEventListener('webglcontextlost', this.boundLost, false);
    canvas.addEventListener('webglcontextrestored', this.boundRestored, false);
    try {
      this.skyProg = this.createProgram(gl, GL2_SKY_VS, GL2_SKY_FS);
      this.surfProg = this.createProgram(gl, GL2_SURF_VS, GL2_SURF_FS);
      this.instProg = this.createProgram(gl, GL2_INST_VS, GL2_INST_FS);
      this.postProg = this.createProgram(gl, GL2_POST_VS, GL2_POST_FS);
      this.charPass = new WebGL2CharacterPass(gl);
      this.crowdPass = new WebGL2CrowdPass(gl); this.crowdPass.init();
      this.weatherPass = new WebGL2WeatherPass(gl); this.weatherPass.init();
      this.postVao = gl.createVertexArray(); if (this.postVao) this.vaos.push(this.postVao);
      this.buildSky(gl);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      this.resize(canvas.width || window.innerWidth, canvas.height || window.innerHeight);
      this.initialized = true; return true;
    } catch (err) {
      console.warn('[WebGL2Fallback] Init failed:', err); this.dispose(); return false;
    }
  }

  private createProgram(gl: WebGL2RenderingContext, vsSrc: string, fsSrc: string): WebGLProgram {
    const compile = (type: number, src: string): WebGLShader => {
      const sh = gl.createShader(type);
      if (!sh) throw new Error('خطا در ساخت شیدر WebGL2');
      gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(sh) ?? 'خطای کامپایل شیدر';
        gl.deleteShader(sh); throw new Error(log);
      }
      return sh;
    };
    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    const prog = gl.createProgram();
    if (!prog) throw new Error('خطا در ساخت برنامه شیدر WebGL2');
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    gl.deleteShader(vs); gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(prog) ?? 'خطای لینک برنامه WebGL2';
      gl.deleteProgram(prog); throw new Error(log);
    }
    return prog;
  }

  private buildSky(gl: WebGL2RenderingContext): void {
    const sky = Renderer.buildSkySphereGeometry(1);
    const vao = gl.createVertexArray(); const vb = gl.createBuffer(); const ib = gl.createBuffer();
    if (!vao || !vb || !ib) return;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, sky.positions, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, sky.indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    this.skyVao = vao; this.skyIdxCount = sky.indexCount;
    this.vaos.push(vao); this.buffers.push(vb, ib);
  }

  private makeAttrib(gl: WebGL2RenderingContext, loc: number, comps: number, data: Float32Array, usage: number, target?: WebGLBuffer[]): WebGLBuffer {
    const b = gl.createBuffer();
    if (!b) throw new Error('خطا در ساخت بافر WebGL2');
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage);
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, comps, gl.FLOAT, false, 0, 0);
    if (target) target.push(b); else this.buffers.push(b);
    return b;
  }

  private makeMesh(gl: WebGL2RenderingContext, mesh: MeshData, managed = false): GlMesh | null {
    if (mesh.indexCount === 0 || mesh.vertexCount === 0) return null;
    const vao = gl.createVertexArray(); const ib = gl.createBuffer();
    if (!vao || !ib) return null;
    const localBufs: WebGLBuffer[] = [ib];
    const target = managed ? localBufs : undefined;
    const wts = mesh.weights && mesh.weights.length === mesh.vertexCount ? mesh.weights : new Float32Array(mesh.vertexCount);

    gl.bindVertexArray(vao);
    this.makeAttrib(gl, 0, 3, mesh.positions, gl.STATIC_DRAW, target);
    this.makeAttrib(gl, 1, 3, mesh.normals, gl.STATIC_DRAW, target);
    this.makeAttrib(gl, 2, 2, mesh.uvs, gl.STATIC_DRAW, target);
    this.makeAttrib(gl, 3, 1, wts, gl.STATIC_DRAW, target);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    if (!managed) { this.vaos.push(vao); this.buffers.push(ib); }
    return { vao, bufs: localBufs, indexCount: mesh.indexCount };
  }

  private deleteMesh(gl: WebGL2RenderingContext, m: GlMesh | null): void {
    if (!m) return;
    gl.deleteVertexArray(m.vao);
    for (const b of m.bufs) gl.deleteBuffer(b);
  }

  private makeInstBatch(
    gl: WebGL2RenderingContext, mesh: MeshData, instances: Float32Array, count: number,
    mode: number, texKey: string, tint: readonly [number, number, number], dynamic = false
  ): GlInstBatch | null {
    if (mesh.indexCount === 0 || count === 0) return null;
    const vao = gl.createVertexArray(); const ib = gl.createBuffer(); const instBuf = gl.createBuffer();
    if (!vao || !ib || !instBuf) return null;
    const wts = mesh.weights && mesh.weights.length === mesh.vertexCount ? mesh.weights : new Float32Array(mesh.vertexCount);

    gl.bindVertexArray(vao);
    this.makeAttrib(gl, 0, 3, mesh.positions, gl.STATIC_DRAW);
    this.makeAttrib(gl, 1, 3, mesh.normals, gl.STATIC_DRAW);
    this.makeAttrib(gl, 2, 2, mesh.uvs, gl.STATIC_DRAW);
    this.makeAttrib(gl, 3, 1, wts, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
    gl.bufferData(gl.ARRAY_BUFFER, instances, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribDivisor(4, 1);
    gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 4, gl.FLOAT, false, 32, 16); gl.vertexAttribDivisor(5, 1);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    this.vaos.push(vao); this.buffers.push(ib, instBuf);
    return { vao, instBuf, indexCount: mesh.indexCount, count, mode, texKey, tint };
  }

  private uploadTex(gl: WebGL2RenderingContext, key: string, canvas: HTMLCanvasElement, repeat: boolean): void {
    const tex = gl.createTexture();
    if (!tex) return;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.bindTexture(gl.TEXTURE_2D, null);
    this.textures.set(key, tex);
  }

  private setupPostFbo(gl: WebGL2RenderingContext, w: number, h: number): void {
    if (this.postFbo) gl.deleteFramebuffer(this.postFbo);
    if (this.postColorTex) gl.deleteTexture(this.postColorTex);
    if (this.postDepthRb) gl.deleteRenderbuffer(this.postDepthRb);

    this.postFbo = gl.createFramebuffer();
    this.postColorTex = gl.createTexture();
    this.postDepthRb = gl.createRenderbuffer();
    if (!this.postFbo || !this.postColorTex || !this.postDepthRb) return;

    gl.bindTexture(gl.TEXTURE_2D, this.postColorTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.postDepthRb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.postFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.postColorTex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.postDepthRb);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      gl.deleteFramebuffer(this.postFbo); this.postFbo = null;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  public resize(width: number, height: number): void {
    this.width = Math.max(1, Math.floor(width)); this.height = Math.max(1, Math.floor(height));
    if (this.gl) { this.gl.viewport(0, 0, this.width, this.height); this.setupPostFbo(this.gl, this.width, this.height); }
  }

  private uploadBase(gl: WebGL2RenderingContext, scene: RenderSceneData): void {
    this.groundMesh = this.makeMesh(gl, scene.groundMesh);
    this.poleMesh = this.makeMesh(gl, scene.poleMesh);
    const vao = gl.createVertexArray(); const ib = gl.createBuffer();
    if (vao && ib) {
      gl.bindVertexArray(vao);
      this.flagPosBuf = this.makeAttrib(gl, 0, 3, scene.flagPositions, gl.DYNAMIC_DRAW);
      this.flagNormBuf = this.makeAttrib(gl, 1, 3, scene.flagNormals, gl.DYNAMIC_DRAW);
      this.makeAttrib(gl, 2, 2, scene.flagUvs, gl.STATIC_DRAW);
      this.makeAttrib(gl, 3, 1, scene.flagWeights, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, scene.flagIndices, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      this.flagVao = vao; this.flagIdxCount = scene.flagIndices.length;
      this.vaos.push(vao); this.buffers.push(ib);
    }
    this.uploadTex(gl, 'flag', scene.flagTextureCanvas, false);
    this.uploadTex(gl, 'ground', scene.groundTextureCanvas, true);
    this.sceneUploaded = true;
  }

  private uploadWorld(gl: WebGL2RenderingContext, w: WorldRenderBatch): void {
    const texMap: readonly [string, HTMLCanvasElement, boolean][] = [
      ['asphalt', w.textures.asphalt, true], ['sidewalk', w.textures.sidewalk, true],
      ['brick', w.textures.brick, true], ['plaster', w.textures.plaster, true],
      ['stone', w.textures.stone, true], ['metal', w.textures.metal, true],
      ['wood', w.textures.wood, true], ['window', w.textures.windowLit, false],
    ];
    for (const [k, c, rep] of texMap) this.uploadTex(gl, k, c, rep);
    this.asphaltMesh = this.makeMesh(gl, w.asphaltMesh);
    this.sidewalkMesh = this.makeMesh(gl, w.sidewalkMesh);
    this.plazaMesh = this.makeMesh(gl, w.plazaMesh);
    this.syncBuildings(gl, w);

    this.lampPoleBatch = this.makeInstBatch(gl, w.lampPoleMesh, w.lampInstances, w.lampInstanceCount, 0, 'metal', [0.45, 0.48, 0.54], true);
    this.lampBulbBatch = this.makeInstBatch(gl, w.lampBulbMesh, w.lampInstances, w.lampInstanceCount, 1, 'window', [1, 0.92, 0.74], true);

    this.furnitureBatches = [];
    for (const fb of w.furnitureBatches) {
      const mode = fb.type === 'traffic_light' ? 5 : fb.textureKey === 'foliage' ? 2 : fb.textureKey === 'sign' ? 3 : fb.textureKey === 'hydrant' ? 4 : 0;
      const texKey = fb.textureKey === 'wood' || fb.textureKey === 'foliage' ? 'wood' : 'metal';
      const tint: readonly [number, number, number] = fb.textureKey === 'wood' ? [0.88, 0.78, 0.68] : [0.64, 0.68, 0.66];
      const b = this.makeInstBatch(gl, fb.mesh, fb.instances, fb.count, mode, texKey, tint);
      if (b) this.furnitureBatches.push(b);
    }
    this.worldUploaded = true;
  }

  private syncBuildings(gl: WebGL2RenderingContext, w: WorldRenderBatch): void {
    if (w.brickBuildingsMesh !== this.lastBrickRef) { this.deleteMesh(gl, this.brickMesh); this.brickMesh = this.makeMesh(gl, w.brickBuildingsMesh, true); this.lastBrickRef = w.brickBuildingsMesh; }
    if (w.plasterBuildingsMesh !== this.lastPlasterRef) { this.deleteMesh(gl, this.plasterMesh); this.plasterMesh = this.makeMesh(gl, w.plasterBuildingsMesh, true); this.lastPlasterRef = w.plasterBuildingsMesh; }
    if (w.concreteBuildingsMesh !== this.lastConcreteRef) { this.deleteMesh(gl, this.concreteMesh); this.concreteMesh = this.makeMesh(gl, w.concreteBuildingsMesh, true); this.lastConcreteRef = w.concreteBuildingsMesh; }
    if (w.buildingWindowsMesh !== this.lastWindowRef) { this.deleteMesh(gl, this.windowMesh); this.windowMesh = this.makeMesh(gl, w.buildingWindowsMesh, true); this.lastWindowRef = w.buildingWindowsMesh; }
  }

  private uploadLights(gl: WebGL2RenderingContext, prog: WebGLProgram, w: WorldRenderBatch | null): void {
    const cnt = w ? w.lights.count : 0;
    if (w) {
      for (let i = 0; i < cnt; i++) {
        const s = i * 8; const d = i * 4;
        this.lightPosArr[d] = w.lights.buffer[s]; this.lightPosArr[d + 1] = w.lights.buffer[s + 1]; this.lightPosArr[d + 2] = w.lights.buffer[s + 2]; this.lightPosArr[d + 3] = w.lights.buffer[s + 3];
        this.lightColArr[d] = w.lights.buffer[s + 4]; this.lightColArr[d + 1] = w.lights.buffer[s + 5]; this.lightColArr[d + 2] = w.lights.buffer[s + 6]; this.lightColArr[d + 3] = w.lights.buffer[s + 7];
      }
    }
    gl.uniform1i(gl.getUniformLocation(prog, 'uLightCount'), cnt);
    gl.uniform4fv(gl.getUniformLocation(prog, 'uLightPos'), this.lightPosArr);
    gl.uniform4fv(gl.getUniformLocation(prog, 'uLightCol'), this.lightColArr);
  }

  public render(scene: RenderSceneData, camera: Camera): void {
    const gl = this.gl;
    if (!this.initialized || !gl || this.contextLost || !this.skyProg || !this.surfProg || !this.instProg || !this.postProg) return;
    if (!this.sceneUploaded) this.uploadBase(gl, scene);

    const w = scene.worldBatch ?? null;
    if (w && !this.worldUploaded) this.uploadWorld(gl, w);
    if (w) {
      this.syncBuildings(gl, w);
      if (this.lampPoleBatch && this.lampBulbBatch && w.lampInstances.length > 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, this.lampPoleBatch.instBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, w.lampInstances);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.lampBulbBatch.instBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, w.lampInstances);
      }
    }

    const proj = camera.getProjectionMatrix(false).toArray();
    const view = camera.getViewMatrix().toArray();
    const wb = scene.weatherBatch ?? null;
    const flash = wb ? wb.lightningFlash : 0;
    const fogDens = wb ? 0.011 + wb.fog.density * 0.056 : (w ? w.fog.density : 0.015);
    const fog = wb && wb.fog.active ? wb.fog.color : (w ? w.fog.color : NIGHT_LIGHTING.fogColor);
    const fB = flash * 0.65;
    const ambR = NIGHT_LIGHTING.ambientColor[0] + fB * 0.7, ambG = NIGHT_LIGHTING.ambientColor[1] + fB * 0.8, ambB = NIGHT_LIGHTING.ambientColor[2] + fB;
    const sunR = NIGHT_LIGHTING.moonColor[0] + fB, sunG = NIGHT_LIGHTING.moonColor[1] + fB, sunB = NIGHT_LIGHTING.moonColor[2] + fB;

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.postFbo); gl.viewport(0, 0, this.width, this.height);
    gl.clearColor(fog[0], fog[1], fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    if (this.skyVao) {
      gl.depthMask(false); gl.useProgram(this.skyProg);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.skyProg, 'uProj'), false, proj);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.skyProg, 'uView'), false, view);
      gl.uniform1f(gl.getUniformLocation(this.skyProg, 'uTime'), scene.time);
      gl.uniform1f(gl.getUniformLocation(this.skyProg, 'uRocket'), scene.enableRocketStreak ? 1 : 0);
      gl.uniform3f(gl.getUniformLocation(this.skyProg, 'uLightDir'), scene.lightDirection.x, scene.lightDirection.y, scene.lightDirection.z);
      gl.uniform3f(gl.getUniformLocation(this.skyProg, 'uFogColor'), fog[0], fog[1], fog[2]);
      gl.bindVertexArray(this.skyVao); gl.drawElements(gl.TRIANGLES, this.skyIdxCount, gl.UNSIGNED_INT, 0);
      gl.depthMask(true);
    }

    gl.useProgram(this.surfProg);
    const uModel = gl.getUniformLocation(this.surfProg, 'uModel');
    const uObjCol = gl.getUniformLocation(this.surfProg, 'uObjCol');
    const uMode = gl.getUniformLocation(this.surfProg, 'uMode');
    gl.uniformMatrix4fv(gl.getUniformLocation(this.surfProg, 'uProj'), false, proj);
    gl.uniformMatrix4fv(gl.getUniformLocation(this.surfProg, 'uView'), false, view);
    gl.uniform3f(gl.getUniformLocation(this.surfProg, 'uCamPos'), camera.position.x, camera.position.y, camera.position.z);
    gl.uniform3f(gl.getUniformLocation(this.surfProg, 'uLightDir'), scene.lightDirection.x, scene.lightDirection.y, scene.lightDirection.z);
    gl.uniform3f(gl.getUniformLocation(this.surfProg, 'uAmb'), ambR, ambG, ambB);
    gl.uniform3f(gl.getUniformLocation(this.surfProg, 'uSun'), sunR, sunG, sunB);
    gl.uniform3f(gl.getUniformLocation(this.surfProg, 'uFog'), fog[0], fog[1], fog[2]);
    gl.uniform1f(gl.getUniformLocation(this.surfProg, 'uTime'), scene.time);
    gl.uniform1f(gl.getUniformLocation(this.surfProg, 'uFogDensity'), fogDens);
    gl.uniform1f(gl.getUniformLocation(this.surfProg, 'uHazeHeight'), wb ? wb.fog.height : (w ? w.fog.hazeHeight : 2.0));
    gl.uniform1f(gl.getUniformLocation(this.surfProg, 'uWetness'), wb ? wb.globalWetness : 0);
    gl.uniform1f(gl.getUniformLocation(this.surfProg, 'uSnowCover'), wb ? wb.snowCoverage : 0);
    gl.uniform1i(gl.getUniformLocation(this.surfProg, 'uTex'), 0);
    this.uploadLights(gl, this.surfProg, w);

    const drawSurf = (m: GlMesh | null, texKey: string, mode: number, mat: Float32Array, r: number, g: number, b: number): void => {
      if (!m) return;
      const t = this.textures.get(texKey);
      if (t) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); }
      gl.uniformMatrix4fv(uModel, false, mat); gl.uniform4f(uObjCol, r, g, b, 1); gl.uniform1i(uMode, mode);
      gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.indexCount, gl.UNSIGNED_INT, 0);
    };

    drawSurf(this.groundMesh, 'ground', 0, scene.groundModelMatrix, 0.72, 0.74, 0.8);
    drawSurf(this.poleMesh, 'ground', 1, scene.poleModelMatrix, 0.72, 0.75, 0.8);
    if (w) {
      drawSurf(this.asphaltMesh, 'asphalt', 5, IDENTITY_MAT, 0.92, 0.93, 0.96);
      drawSurf(this.sidewalkMesh, 'sidewalk', 6, IDENTITY_MAT, 0.95, 0.95, 0.96);
      drawSurf(this.plazaMesh, 'stone', 6, IDENTITY_MAT, 0.96, 0.94, 0.92);
      drawSurf(this.brickMesh, 'brick', 3, IDENTITY_MAT, 0.92, 0.84, 0.78);
      drawSurf(this.plasterMesh, 'plaster', 3, IDENTITY_MAT, 0.94, 0.91, 0.86);
      drawSurf(this.concreteMesh, 'stone', 3, IDENTITY_MAT, 0.82, 0.85, 0.9);
      drawSurf(this.windowMesh, 'window', 4, IDENTITY_MAT, 1, 1, 1);
    }

    // ۳. چراغ‌های خیابان و مبلمان شهری با Instanced Rendering
    if (w) {
      gl.useProgram(this.instProg);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.instProg, 'uProj'), false, proj);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.instProg, 'uView'), false, view);
      gl.uniform1f(gl.getUniformLocation(this.instProg, 'uTime'), scene.time);
      gl.uniform1f(gl.getUniformLocation(this.instProg, 'uWindStr'), scene.windStrength);
      gl.uniform3f(gl.getUniformLocation(this.instProg, 'uWindDir'), scene.windDirection.x, scene.windDirection.y, scene.windDirection.z);
      gl.uniform3f(gl.getUniformLocation(this.instProg, 'uCamPos'), camera.position.x, camera.position.y, camera.position.z);
      gl.uniform3f(gl.getUniformLocation(this.instProg, 'uLightDir'), scene.lightDirection.x, scene.lightDirection.y, scene.lightDirection.z);
      gl.uniform3f(gl.getUniformLocation(this.instProg, 'uAmb'), ambR, ambG, ambB);
      gl.uniform3f(gl.getUniformLocation(this.instProg, 'uSun'), sunR, sunG, sunB);
      gl.uniform3f(gl.getUniformLocation(this.instProg, 'uFog'), fog[0], fog[1], fog[2]);
      gl.uniform1f(gl.getUniformLocation(this.instProg, 'uFogDensity'), w.fog.density);
      gl.uniform1i(gl.getUniformLocation(this.instProg, 'uTrafficPhase'), w.trafficLightPhase);
      gl.uniform1i(gl.getUniformLocation(this.instProg, 'uTex'), 0);
      this.uploadLights(gl, this.instProg, w);

      const uIMode = gl.getUniformLocation(this.instProg, 'uInstMode');
      const uICol = gl.getUniformLocation(this.instProg, 'uObjCol');
      const drawInst = (b: GlInstBatch | null): void => {
        if (!b) return;
        const t = this.textures.get(b.texKey);
        if (t) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); }
        gl.uniform1i(uIMode, b.mode); gl.uniform4f(uICol, b.tint[0], b.tint[1], b.tint[2], 1);
        gl.bindVertexArray(b.vao); gl.drawElementsInstanced(gl.TRIANGLES, b.indexCount, gl.UNSIGNED_INT, 0, b.count);
      };
      drawInst(this.lampPoleBatch);
      drawInst(this.lampBulbBatch);
      for (const fb of this.furnitureBatches) drawInst(fb);
    }

    // ۳.۵ کاراکتر بازیکن، NPCها و جمعیت ۱۰,۰۰۰ نفری (LOD + Impostor)
    const camArr: readonly [number, number, number] = [camera.position.x, camera.position.y, camera.position.z];
    const ldArr: readonly [number, number, number] = [scene.lightDirection.x, scene.lightDirection.y, scene.lightDirection.z];
    const lCnt = w ? w.lights.count : 0;
    if (scene.characterBatch && this.charPass) {
      this.charPass.render(scene.characterBatch, proj, view, camArr, ldArr, [ambR, ambG, ambB], [sunR, sunG, sunB], fog, fogDens, lCnt, this.lightPosArr, this.lightColArr);
    }
    if (scene.crowdBatch && this.crowdPass) {
      this.crowdPass.render(scene.crowdBatch, proj, view, camArr, ldArr, [ambR, ambG, ambB], [sunR, sunG, sunB], fog, fogDens, lCnt, this.lightPosArr, this.lightColArr);
    }
    if (this.flagVao && this.flagPosBuf && this.flagNormBuf) {
      gl.useProgram(this.surfProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.flagPosBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, scene.flagPositions);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.flagNormBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, scene.flagNormals);
      const ft = this.textures.get('flag');
      if (ft) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ft); }
      const fDark = wb ? 1.0 - wb.flagWetness * 0.36 : 1.0;
      gl.uniformMatrix4fv(uModel, false, scene.flagModelMatrix); gl.uniform4f(uObjCol, fDark, fDark, fDark * 1.04, 1); gl.uniform1i(uMode, 2);
      gl.bindVertexArray(this.flagVao); gl.drawElements(gl.TRIANGLES, this.flagIdxCount, gl.UNSIGNED_INT, 0);
    }
    if (wb && this.weatherPass) this.weatherPass.render(wb, camera, proj, view, scene.time);

    if (!this.postFbo) { gl.bindVertexArray(null); return; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.width, this.height);
    gl.disable(gl.DEPTH_TEST); gl.useProgram(this.postProg);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.postColorTex);
    gl.uniform1i(gl.getUniformLocation(this.postProg, 'uSceneTex'), 0);
    gl.uniform2f(gl.getUniformLocation(this.postProg, 'uTexelSize'), 1 / this.width, 1 / this.height);
    gl.uniform1f(gl.getUniformLocation(this.postProg, 'uTime'), scene.time);
    gl.uniform1f(gl.getUniformLocation(this.postProg, 'uFlash'), flash);
    gl.uniform1f(gl.getUniformLocation(this.postProg, 'uFogHalo'), wb && wb.fog.active ? wb.fog.density : 0);
    gl.uniform1f(gl.getUniformLocation(this.postProg, 'uBloomStr'), this.postOptions.enabled && this.postOptions.bloom ? 0.52 : 0);
    gl.uniform1f(gl.getUniformLocation(this.postProg, 'uVigStr'), this.postOptions.enabled && this.postOptions.vignette ? 0.55 : 0);
    gl.uniform1f(gl.getUniformLocation(this.postProg, 'uGrainStr'), this.postOptions.enabled && this.postOptions.filmGrain ? 0.016 : 0);
    gl.bindVertexArray(this.postVao); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(null);
  }

  public dispose(): void {
    if (this.canvas) { this.canvas.removeEventListener('webglcontextlost', this.boundLost); this.canvas.removeEventListener('webglcontextrestored', this.boundRestored); }
    if (this.gl) {
      const gl = this.gl;
      this.deleteMesh(gl, this.brickMesh); this.deleteMesh(gl, this.plasterMesh);
      this.deleteMesh(gl, this.concreteMesh); this.deleteMesh(gl, this.windowMesh);
      for (const b of this.buffers) gl.deleteBuffer(b);
      for (const v of this.vaos) gl.deleteVertexArray(v);
      for (const t of this.textures.values()) gl.deleteTexture(t);
      this.charPass?.dispose(); this.charPass = null;
      this.crowdPass?.dispose(); this.crowdPass = null;
      this.weatherPass?.dispose(); this.weatherPass = null;
      if (this.postFbo) gl.deleteFramebuffer(this.postFbo);
      if (this.postColorTex) gl.deleteTexture(this.postColorTex);
      if (this.postDepthRb) gl.deleteRenderbuffer(this.postDepthRb);
      for (const p of [this.skyProg, this.surfProg, this.instProg, this.postProg]) if (p) gl.deleteProgram(p);
    }
    this.buffers.length = 0; this.vaos.length = 0; this.textures.clear(); this.furnitureBatches = [];
    this.gl = null; this.sceneUploaded = false; this.worldUploaded = false; this.initialized = false;
  }
}
