import type { MeshData } from '@/config/types';
import type { Street } from './types';

/**
 * تولید مش سه‌بعدی سطح آسفالت خیابان‌ها و میدان مرکزی با مختصات UV تکرارشونده
 */
export class RoadMesh {
  public readonly street: Street;
  public readonly mesh: MeshData;

  public constructor(street: Street, elevation = 0.02) {
    this.street = street;
    this.mesh = RoadMesh.createSegmentMesh(street, elevation);
  }

  /** ساخت مش مستطیلی برای یک قطعه خیابان با تقسیم طولی جهت کیفیت بهتر نورپردازی */
  public static createSegmentMesh(street: Street, elevation = 0.02): MeshData {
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
    const halfW = street.width * 0.5;

    const segments = Math.max(1, Math.round(length / 10));
    const vertCount = (segments + 1) * 2;
    const positions = new Float32Array(vertCount * 3);
    const normals = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const indices = new Uint32Array(segments * 6);

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const cx = street.start.x + dx * t;
      const cz = street.start.z + dz * t;
      const vCoord = (t * length) / 10;

      const leftIdx = i * 2;
      const rightIdx = leftIdx + 1;

      positions[leftIdx * 3] = cx - rightX * halfW;
      positions[leftIdx * 3 + 1] = elevation;
      positions[leftIdx * 3 + 2] = cz - rightZ * halfW;
      normals[leftIdx * 3 + 1] = 1;
      uvs[leftIdx * 2] = 0;
      uvs[leftIdx * 2 + 1] = vCoord;

      positions[rightIdx * 3] = cx + rightX * halfW;
      positions[rightIdx * 3 + 1] = elevation;
      positions[rightIdx * 3 + 2] = cz + rightZ * halfW;
      normals[rightIdx * 3 + 1] = 1;
      uvs[rightIdx * 2] = 1;
      uvs[rightIdx * 2 + 1] = vCoord;
    }

    let ptr = 0;
    for (let i = 0; i < segments; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices[ptr++] = a;
      indices[ptr++] = c;
      indices[ptr++] = b;
      indices[ptr++] = b;
      indices[ptr++] = c;
      indices[ptr++] = d;
    }

    return {
      positions,
      normals,
      uvs,
      indices,
      vertexCount: vertCount,
      indexCount: indices.length,
    };
  }

  /** ساخت میدان دایره‌ای مرکزی سنگفرش پیرامون میله پرچم ایران */
  public static createPlazaMesh(radius: number, elevation = 0.055, slices = 40): MeshData {
    const vertCount = slices + 2;
    const positions = new Float32Array(vertCount * 3);
    const normals = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const indices = new Uint32Array(slices * 3);

    positions[0] = 0;
    positions[1] = elevation;
    positions[2] = 0;
    normals[1] = 1;
    uvs[0] = 0.5;
    uvs[1] = 0.5;

    for (let i = 0; i <= slices; i++) {
      const angle = (i / slices) * Math.PI * 2;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const v = i + 1;
      positions[v * 3] = x;
      positions[v * 3 + 1] = elevation;
      positions[v * 3 + 2] = z;
      normals[v * 3 + 1] = 1;
      uvs[v * 2] = 0.5 + (x / radius) * 3.5;
      uvs[v * 2 + 1] = 0.5 + (z / radius) * 3.5;
    }

    let ptr = 0;
    for (let i = 0; i < slices; i++) {
      indices[ptr++] = 0;
      indices[ptr++] = i + 2;
      indices[ptr++] = i + 1;
    }

    return {
      positions,
      normals,
      uvs,
      indices,
      vertexCount: vertCount,
      indexCount: indices.length,
    };
  }
}
