import type { MeshData } from '@/config/types';

/**
 * بهینه‌ساز هندسه و مش‌ها: حذف مثلث‌های تبهگن (Degenerate)، ادغام مش‌های ایستا و پایش حافظه هندسی
 */
export class GeometryOptimizer {
  private totalGeometryBytes = 0;
  private optimizedMeshCount = 0;

  /** حذف مثلث‌های صفر-مساحت از اندیس‌ها برای کاهش بار GPU */
  public stripDegenerateTriangles(mesh: MeshData): MeshData {
    const src = mesh.indices;
    const cleaned: number[] = [];
    for (let i = 0; i + 2 < src.length; i += 3) {
      const a = src[i];
      const b = src[i + 1];
      const c = src[i + 2];
      if (a !== b && b !== c && a !== c) {
        cleaned.push(a, b, c);
      }
    }
    const indices = new Uint32Array(cleaned);
    this.optimizedMeshCount++;
    this.totalGeometryBytes +=
      mesh.positions.byteLength + mesh.normals.byteLength + mesh.uvs.byteLength + indices.byteLength;
    return {
      ...mesh,
      indices,
      indexCount: indices.length,
    };
  }

  /** برآورد مصرف حافظه هندسی (مگابایت) برای مانیتور حافظه */
  public getEstimatedMemoryMB(): number {
    return this.totalGeometryBytes / (1024 * 1024);
  }

  public getOptimizedMeshCount(): number {
    return this.optimizedMeshCount;
  }

  public dispose(): void {
    this.totalGeometryBytes = 0;
    this.optimizedMeshCount = 0;
  }
}
