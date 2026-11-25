import { POLE_HEIGHT, POLE_RADIUS } from '@/config/constants';
import type { MeshData } from '@/config/types';
import type { Renderer } from '@/renderer/Renderer';
import { Entity } from './Entity';

/**
 * موجودیت میله فلزی پرچم شامل استوانه اصلی ۵ متری، پایه زمینی و گوی سرمیله
 */
export class FlagPole extends Entity {
  public readonly height: number;
  public readonly radius: number;
  public readonly mesh: MeshData;

  public constructor(height = POLE_HEIGHT, radius = POLE_RADIUS) {
    super('FlagPole');
    this.height = height;
    this.radius = radius;
    this.mesh = this.buildPoleMesh(height, radius, 20);
  }

  /** ساخت هندسه ترکیبی میله، پایه استقرار روی زمین و قبه بالایی */
  private buildPoleMesh(height: number, radius: number, radialSegments: number): MeshData {
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    const appendCylinder = (
      rBottom: number,
      rTop: number,
      yStart: number,
      yEnd: number,
      segments: number
    ): void => {
      const baseIndex = positions.length / 3;
      const heightSpan = Math.max(yEnd - yStart, 1e-4);
      const slope = (rBottom - rTop) / heightSpan;

      for (let i = 0; i <= segments; i++) {
        const u = i / segments;
        const theta = u * Math.PI * 2;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        const ny = slope;
        const nLen = Math.hypot(cosT, ny, sinT);
        const nx = cosT / nLen;
        const nNormY = ny / nLen;
        const nz = sinT / nLen;

        // رینگ پایین
        positions.push(cosT * rBottom, yStart, sinT * rBottom);
        normals.push(nx, nNormY, nz);
        uvs.push(u, 0);

        // رینگ بالا
        positions.push(cosT * rTop, yEnd, sinT * rTop);
        normals.push(nx, nNormY, nz);
        uvs.push(u, 1);
      }

      for (let i = 0; i < segments; i++) {
        const a = baseIndex + i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, c, b, b, c, d);
      }
    };

    const appendSphere = (centerY: number, sphereRadius: number, rings: number, sectors: number): void => {
      const baseIndex = positions.length / 3;

      for (let r = 0; r <= rings; r++) {
        const v = r / rings;
        const phi = v * Math.PI;
        const sinPhi = Math.sin(phi);
        const cosPhi = Math.cos(phi);

        for (let s = 0; s <= sectors; s++) {
          const u = s / sectors;
          const theta = u * Math.PI * 2;
          const nx = Math.cos(theta) * sinPhi;
          const ny = cosPhi;
          const nz = Math.sin(theta) * sinPhi;

          positions.push(nx * sphereRadius, centerY + ny * sphereRadius, nz * sphereRadius);
          normals.push(nx, ny, nz);
          uvs.push(u, v);
        }
      }

      for (let r = 0; r < rings; r++) {
        for (let s = 0; s < sectors; s++) {
          const first = baseIndex + r * (sectors + 1) + s;
          const second = first + sectors + 1;
          indices.push(first, second, first + 1, second, second + 1, first + 1);
        }
      }
    };

    // پایه سنگی/فلزی میله روی زمین
    appendCylinder(0.24, 0.16, 0.0, 0.18, radialSegments);
    appendCylinder(0.11, radius * 1.45, 0.18, 0.34, radialSegments);

    // بدنه استوانه‌ای اصلی میله ۵ متری
    appendCylinder(radius * 1.1, radius, 0.34, height, radialSegments);

    // دو حلقه فلزی اتصال پرچم به میله (بالا و پایین لبه اتصال)
    appendCylinder(radius * 1.55, radius * 1.55, height - 0.09, height - 0.03, radialSegments);
    appendCylinder(radius * 1.55, radius * 1.55, height - 1.89, height - 1.83, radialSegments);

    // قبه فلزی سرمیله پرچم
    appendSphere(height + radius * 1.5, radius * 1.85, 10, 14);

    return {
      positions: new Float32Array(positions),
      normals: new Float32Array(normals),
      uvs: new Float32Array(uvs),
      indices: new Uint32Array(indices),
      vertexCount: positions.length / 3,
      indexCount: indices.length,
    };
  }

  public update(_dt: number): void {
    // میله پرچم ثابت در مرکز صحنه است
  }

  public render(_renderer: Renderer): void {
    // رندر میله توسط پایپ‌لاین سطح فلزی در رندرر انجام می‌شود
  }

  public destroy(): void {
    this.visible = false;
  }
}
