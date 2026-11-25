import type { MeshData } from '@/config/types';
import type { Street } from './types';

/**
 * ساخت هندسه پیاده‌روهای برجسته با جدول سنگی در دو سوی هر خیابان
 */
export class Sidewalk {
  public readonly street: Street;
  public readonly width: number;
  public readonly height: number;
  public readonly mesh: MeshData;

  public constructor(street: Street, width = 2.0, height = 0.16) {
    this.street = street;
    this.width = width;
    this.height = height;
    this.mesh = Sidewalk.createForStreet(street, width, height);
  }

  /** تولید دو نوار پیاده‌رو (چپ و راست خیابان) همراه با لبه جدول عمودی */
  public static createForStreet(street: Street, width: number, height = 0.16): MeshData {
    const dx = street.end.x - street.start.x;
    const dz = street.end.z - street.start.z;
    const length = Math.hypot(dx, dz);
    if (length < 1e-4) {
      return {
        positions: new Float32Array(0),
        normals: new Float32Array(0),
        uvs: new Float32Array(0),
        indices: new Uint32Array(0),
        vertexCount: 0,
        indexCount: 0,
      };
    }

    const dirX = dx / length;
    const dirZ = dz / length;
    const rightX = -dirZ;
    const rightZ = dirX;
    const roadHalf = street.width * 0.5;

    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    const addStrip = (side: -1 | 1): void => {
      const innerOffset = (roadHalf + 0.02) * side;
      const outerOffset = (roadHalf + width) * side;
      const vMax = length / 2.4;

      // سطح افقی روی پیاده‌رو
      const base = positions.length / 3;
      const sx0 = street.start.x + rightX * innerOffset;
      const sz0 = street.start.z + rightZ * innerOffset;
      const sx1 = street.start.x + rightX * outerOffset;
      const sz1 = street.start.z + rightZ * outerOffset;
      const ex0 = street.end.x + rightX * innerOffset;
      const ez0 = street.end.z + rightZ * innerOffset;
      const ex1 = street.end.x + rightX * outerOffset;
      const ez1 = street.end.z + rightZ * outerOffset;

      positions.push(
        sx0, height, sz0,
        sx1, height, sz1,
        ex0, height, ez0,
        ex1, height, ez1
      );
      normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
      uvs.push(0, 0, width / 2.4, 0, 0, vMax, width / 2.4, vMax);
      if (side > 0) {
        indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
      } else {
        indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      }

      // دیواره عمودی جدول رو به خیابان
      const curbBase = positions.length / 3;
      const nx = -rightX * side;
      const nz = -rightZ * side;
      positions.push(
        sx0, 0.02, sz0,
        sx0, height, sz0,
        ex0, 0.02, ez0,
        ex0, height, ez0
      );
      normals.push(nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz);
      uvs.push(0, 0, 0.15, 0, 0, vMax, 0.15, vMax);
      indices.push(curbBase, curbBase + 1, curbBase + 2, curbBase + 1, curbBase + 3, curbBase + 2);
    };

    addStrip(-1);
    addStrip(1);

    return {
      positions: new Float32Array(positions),
      normals: new Float32Array(normals),
      uvs: new Float32Array(uvs),
      indices: new Uint32Array(indices),
      vertexCount: positions.length / 3,
      indexCount: indices.length,
    };
  }
}
