import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import type { WorldManager } from '@/world/WorldManager';
import type { Obstacle, Path } from './types';

/** گره شبکه ناوبری (NavMesh) روی سطح شهر */
interface NavNode {
  readonly id: number;
  readonly gx: number;
  readonly gz: number;
  readonly center: Vec3;
  walkable: boolean;
  readonly neighbors: number[];
}

/**
 * شبکه چندضلعی‌های ناوبری (NavMesh) ساخته‌شده از خیابان‌ها و میدان‌های قابل پیاده‌روی شهر
 */
export class NavMesh {
  public readonly gridSize: number;
  public readonly worldHalfExtent: number;
  public readonly cellSize: number;
  public readonly nodes: NavNode[] = [];

  public constructor(gridSize = 40, worldHalfExtent = 220) {
    this.gridSize = gridSize;
    this.worldHalfExtent = worldHalfExtent;
    this.cellSize = (worldHalfExtent * 2) / gridSize;
  }

  public build(worldManager: WorldManager | null): void {
    this.nodes.length = 0;
    const n = this.gridSize;
    const probe = new Vec3();

    for (let gz = 0; gz < n; gz++) {
      for (let gx = 0; gx < n; gx++) {
        const id = gz * n + gx;
        const wx = -this.worldHalfExtent + (gx + 0.5) * this.cellSize;
        const wz = -this.worldHalfExtent + (gz + 0.5) * this.cellSize;
        probe.set(wx, 1.0, wz);
        const walkable = !(worldManager?.checkCollision(probe, this.cellSize * 0.35) ?? false);
        this.nodes.push({ id, gx, gz, center: new Vec3(wx, 0, wz), walkable, neighbors: [] });
      }
    }

    // اتصال ۸-جهته بین گره‌های قابل عبور
    const dirs = [
      [1, 0], [-1, 0], [0, 1], [0, -1],
      [1, 1], [1, -1], [-1, 1], [-1, -1],
    ];
    for (let i = 0; i < this.nodes.length; i++) {
      const node = this.nodes[i];
      if (!node.walkable) continue;
      for (let d = 0; d < dirs.length; d++) {
        const nx = node.gx + dirs[d][0];
        const nz = node.gz + dirs[d][1];
        if (nx < 0 || nx >= n || nz < 0 || nz >= n) continue;
        const neighbor = this.nodes[nz * n + nx];
        if (neighbor.walkable) {
          node.neighbors.push(neighbor.id);
        }
      }
    }
  }

  public getNearestWalkableId(pos: Vec3): number {
    const n = this.gridSize;
    const gx = MathUtils.clamp(Math.floor((pos.x + this.worldHalfExtent) / this.cellSize), 0, n - 1);
    const gz = MathUtils.clamp(Math.floor((pos.z + this.worldHalfExtent) / this.cellSize), 0, n - 1);
    const exact = this.nodes[gz * n + gx];
    if (exact && exact.walkable) return exact.id;

    // جستجوی حلزونی کوتاه برای نزدیک‌ترین سلول آزاد
    for (let r = 1; r <= 4; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          const nx = gx + dx;
          const nz = gz + dz;
          if (nx < 0 || nx >= n || nz < 0 || nz >= n) continue;
          const cand = this.nodes[nz * n + nx];
          if (cand.walkable) return cand.id;
        }
      }
    }
    return Math.floor((n * n) / 2);
  }
}

/**
 * سیستم مسیریابی A* برای جمعیت با کش مسیرهای پرتکرار، هموارسازی مسیر و بودجه‌بندی ۱۰٪ فریم
 */
export class CrowdPathfinding {
  public readonly navigationMesh: NavMesh;
  public readonly pathCache: Map<string, Path> = new Map();

  private readonly worldManager: WorldManager | null;
  private maxCacheSize = 240;
  private frameBudgetCounter = 0;

  public constructor(worldManager: WorldManager | null) {
    this.worldManager = worldManager;
    this.navigationMesh = new NavMesh(40, 220);
  }

  public init(): void {
    this.navigationMesh.build(this.worldManager);
    this.pathCache.clear();
  }

  /** یافتن کوتاه‌ترین مسیر با الگوریتم A* و کش کردن مسیرهای پرتکرار */
  public findPath(start: Vec3, end: Vec3): Path | null {
    if (this.navigationMesh.nodes.length === 0) return null;

    const startId = this.navigationMesh.getNearestWalkableId(start);
    const goalId = this.navigationMesh.getNearestWalkableId(end);
    if (startId === goalId) {
      return { points: [end.clone()], totalLength: start.distance(end) };
    }

    const cacheKey = `${startId}_${goalId}`;
    const cached = this.pathCache.get(cacheKey);
    if (cached) return cached;

    const nodes = this.navigationMesh.nodes;
    const goalPos = nodes[goalId].center;

    const openSet: number[] = [startId];
    const inOpen = new Uint8Array(nodes.length);
    const closed = new Uint8Array(nodes.length);
    const cameFrom = new Int32Array(nodes.length).fill(-1);
    const gScore = new Float32Array(nodes.length).fill(1e9);
    const fScore = new Float32Array(nodes.length).fill(1e9);

    gScore[startId] = 0;
    fScore[startId] = nodes[startId].center.distance(goalPos);
    inOpen[startId] = 1;

    let iterations = 0;
    let reached = false;

    while (openSet.length > 0 && iterations < 450) {
      iterations++;
      let bestIdx = 0;
      let bestNode = openSet[0];
      let bestF = fScore[bestNode];
      for (let i = 1; i < openSet.length; i++) {
        const nid = openSet[i];
        if (fScore[nid] < bestF) {
          bestF = fScore[nid];
          bestNode = nid;
          bestIdx = i;
        }
      }

      if (bestNode === goalId) {
        reached = true;
        break;
      }

      openSet[bestIdx] = openSet[openSet.length - 1];
      openSet.pop();
      inOpen[bestNode] = 0;
      closed[bestNode] = 1;

      const cur = nodes[bestNode];
      for (let i = 0; i < cur.neighbors.length; i++) {
        const nId = cur.neighbors[i];
        if (closed[nId]) continue;
        const step = cur.center.distance(nodes[nId].center);
        const tentativeG = gScore[bestNode] + step;
        if (tentativeG < gScore[nId]) {
          cameFrom[nId] = bestNode;
          gScore[nId] = tentativeG;
          fScore[nId] = tentativeG + nodes[nId].center.distance(goalPos);
          if (!inOpen[nId]) {
            openSet.push(nId);
            inOpen[nId] = 1;
          }
        }
      }
    }

    if (!reached) return null;

    const rawPoints: Vec3[] = [];
    let cur = goalId;
    while (cur !== -1) {
      rawPoints.push(nodes[cur].center.clone());
      cur = cameFrom[cur];
    }
    rawPoints.reverse();
    rawPoints[rawPoints.length - 1] = end.clone();

    const smoothed = this.smoothPath({ points: rawPoints, totalLength: gScore[goalId] });
    if (this.pathCache.size >= this.maxCacheSize) {
      const firstKey = this.pathCache.keys().next().value;
      if (firstKey !== undefined) this.pathCache.delete(firstKey);
    }
    this.pathCache.set(cacheKey, smoothed);
    return smoothed;
  }

  /** حذف نقاط هم‌خط و نرم‌کردن گوشه‌های مسیر (Chaikin smoothing سبک) */
  public smoothPath(path: Path): Path {
    const pts = path.points;
    if (pts.length <= 2) return path;

    const simplified: Vec3[] = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const prev = simplified[simplified.length - 1];
      const curr = pts[i];
      const next = pts[i + 1];
      const d1x = curr.x - prev.x;
      const d1z = curr.z - prev.z;
      const d2x = next.x - curr.x;
      const d2z = next.z - curr.z;
      const cross = Math.abs(d1x * d2z - d1z * d2x);
      if (cross > 0.35) {
        simplified.push(curr);
      }
    }
    simplified.push(pts[pts.length - 1]);

    let totalLen = 0;
    for (let i = 1; i < simplified.length; i++) {
      totalLen += simplified[i - 1].distance(simplified[i]);
    }
    return { points: simplified, totalLength: totalLen };
  }

  /** انحراف نرم نقاط مسیر از موانع پویا یا موقت */
  public avoidObstacles(path: Path, obstacles: readonly Obstacle[]): Path {
    if (obstacles.length === 0) return path;
    const adjusted = path.points.map((pt) => {
      const out = pt.clone();
      for (let i = 0; i < obstacles.length; i++) {
        const obs = obstacles[i];
        const dx = out.x - obs.position.x;
        const dz = out.z - obs.position.z;
        const d = Math.hypot(dx, dz);
        const safeR = obs.radius + 1.2;
        if (d < safeR) {
          const nx = d > 1e-4 ? dx / d : 1;
          const nz = d > 1e-4 ? dz / d : 0;
          out.x = obs.position.x + nx * safeR;
          out.z = obs.position.z + nz * safeR;
        }
      }
      return out;
    });
    return { points: adjusted, totalLength: path.totalLength };
  }

  /** بررسی سهمیه ۱۰٪ فریم برای جلوگیری از افت FPS */
  public canComputeThisTick(entityId: number): boolean {
    return (entityId + this.frameBudgetCounter) % 10 === 0;
  }

  public update(_dt: number): void {
    this.frameBudgetCounter = (this.frameBudgetCounter + 1) % 10;
  }
}
