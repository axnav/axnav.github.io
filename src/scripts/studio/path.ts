// Grid pathfinding (A*) with line-of-sight smoothing.
import { W, H, blocked } from './world';

const CS = 8;
const GW = W / CS;
const GH = H / CS;
type P = [number, number];

const cellFree = (cx: number, cy: number): boolean =>
  cx >= 0 && cy >= 0 && cx < GW && cy < GH && !blocked(cx * CS + CS / 2, cy * CS + CS / 2);

function clear(a: P, b: P): boolean {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n = Math.ceil(d / 2);
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    if (blocked(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)) return false;
  }
  return true;
}

function nearestFree(x: number, y: number): [number, number] | null {
  const cx = Math.floor(x / CS);
  const cy = Math.floor(y / CS);
  let best: [number, number] | null = null;
  let bd = Infinity;
  for (let r = 0; r <= 8 && !best; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !cellFree(cx + dx, cy + dy)) continue;
        const d = Math.hypot((cx + dx + 0.5) * CS - x, (cy + dy + 0.5) * CS - y);
        if (d < bd) { bd = d; best = [cx + dx, cy + dy]; }
      }
    }
  }
  return best;
}

/** Waypoints from `from` to `to` (or the nearest reachable spot), not including the start. Empty when there is none. */
export function findPath(from: P, to: P): P[] {
  const goal = nearestFree(to[0], to[1]);
  if (!goal) return [];
  const sx = Math.min(GW - 1, Math.max(0, Math.floor(from[0] / CS)));
  const sy = Math.min(GH - 1, Math.max(0, Math.floor(from[1] / CS)));
  const key = (x: number, y: number): number => y * GW + x;
  const g = new Map<number, number>([[key(sx, sy), 0]]);
  const prev = new Map<number, number>();
  const open: [number, number, number][] = [[sx, sy, 0]];
  const closed = new Set<number>();
  const h = (x: number, y: number): number => Math.hypot(x - goal[0], y - goal[1]);
  let found = false;
  while (open.length) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i]![2] < open[bi]![2]) bi = i;
    const [cx, cy] = open.splice(bi, 1)[0]!;
    const ck = key(cx, cy);
    if (closed.has(ck)) continue;
    closed.add(ck);
    if (cx === goal[0] && cy === goal[1]) { found = true; break; }
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = cx + dx;
        const ny = cy + dy;
        if (!cellFree(nx, ny)) continue;
        if (dx && dy && (!cellFree(cx + dx, cy) || !cellFree(cx, cy + dy))) continue;
        const nk = key(nx, ny);
        const ng = g.get(ck)! + (dx && dy ? 1.414 : 1);
        if (ng < (g.get(nk) ?? Infinity)) {
          g.set(nk, ng);
          prev.set(nk, ck);
          open.push([nx, ny, ng + h(nx, ny)]);
        }
      }
    }
  }
  if (!found) return [];
  const cells: P[] = [];
  for (let k: number | undefined = key(goal[0], goal[1]); k !== undefined && k !== key(sx, sy); k = prev.get(k)) {
    cells.unshift([(k % GW) * CS + CS / 2, Math.floor(k / GW) * CS + CS / 2]);
  }
  if (!blocked(to[0], to[1]) && cells.length) cells[cells.length - 1] = [to[0], to[1]];
  // Smooth: jump to the farthest waypoint that can be seen straight from here.
  const out: P[] = [];
  let cur: P = from;
  let i = 0;
  while (i < cells.length) {
    let j = cells.length - 1;
    while (j > i && !clear(cur, cells[j]!)) j--;
    out.push(cells[j]!);
    cur = cells[j]!;
    i = j + 1;
  }
  return out;
}
