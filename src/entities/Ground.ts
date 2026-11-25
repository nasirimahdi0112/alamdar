import { GROUND_SIZE } from '@/config/constants';
import type { MeshData } from '@/config/types';
import type { Renderer } from '@/renderer/Renderer';
import { TextureManager } from '@/renderer/TextureManager';
import { Entity } from './Entity';

/**
 * موجودیت زمین سنگفرش سه‌بعدی به ابعاد ۲۰۰×۲۰۰ متر در ارتفاع y=0
 */
export class Ground extends Entity {
  public readonly size: number;
  public readonly mesh: MeshData;
  public readonly textureCanvas: HTMLCanvasElement;

  public constructor(size = GROUND_SIZE, segments = 16) {
    super('Ground');
    this.size = size;
    this.mesh = this.buildPlaneMesh(size, segments);
    this.textureCanvas = TextureManager.createProceduralGroundCanvas(512);
  }

  /** ساخت مش مشبک زمین در صفحه y=0 */
  private buildPlaneMesh(size: number, segments: number): MeshData {
    const half = size * 0.5;
    const cols = segments + 1;
    const rows = segments + 1;
    const vertexCount = cols * rows;

    const positions = new Float32Array(vertexCount * 3);
    const normals = new Float32Array(vertexCount * 3);
    const uvs = new Float32Array(vertexCount * 2);
    const indices = new Uint32Array(segments * segments * 6);

    let vIdx = 0;
    let uvIdx = 0;

    for (let z = 0; z < rows; z++) {
      const vz = -half + (z / segments) * size;
      for (let x = 0; x < cols; x++) {
        const vx = -half + (x / segments) * size;

        positions[vIdx] = vx;
        positions[vIdx + 1] = 0;
        positions[vIdx + 2] = vz;

        normals[vIdx] = 0;
        normals[vIdx + 1] = 1;
        normals[vIdx + 2] = 0;
        vIdx += 3;

        uvs[uvIdx] = x;
        uvs[uvIdx + 1] = z;
        uvIdx += 2;
      }
    }

    let iPtr = 0;
    for (let z = 0; z < segments; z++) {
      for (let x = 0; x < segments; x++) {
        const a = z * cols + x;
        const b = a + 1;
        const c = (z + 1) * cols + x;
        const d = c + 1;

        indices[iPtr++] = a;
        indices[iPtr++] = c;
        indices[iPtr++] = b;

        indices[iPtr++] = b;
        indices[iPtr++] = c;
        indices[iPtr++] = d;
      }
    }

    return {
      positions,
      normals,
      uvs,
      indices,
      vertexCount,
      indexCount: indices.length,
    };
  }

  public update(_dt: number): void {
    // زمین ایستا است و نیازی به به‌روزرسانی فیزیکی ندارد
  }

  public render(_renderer: Renderer): void {
    // رندر زمین در پاس یکپارچه رندرر انجام می‌شود
  }

  public destroy(): void {
    this.visible = false;
  }
}
