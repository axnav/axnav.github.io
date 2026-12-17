// Room layout: sizes, solid furniture, stations. All numbers are in room pixels (320 x 208).
export const W = 320;
export const H = 208;
export type Rect = [x: number, y: number, w: number, h: number];

export interface Station {
  id: string;
  /** Short pixel label drawn in the room. */
  label: string;
  /** Where the character stands to use it. */
  spot: [number, number];
  /** Clickable areas. */
  hits: Rect[];
  /** Outline drawn around the object when it is the nearest one. */
  frame: Rect;
  /** Centre x and top y of the label plate. */
  plate: [number, number];
}

export const STATIONS: Station[] = [
  { id: 'agentiq', label: 'AgentIQ', spot: [104, 92], hits: [[54, 30, 80, 54]], frame: [54, 30, 80, 54], plate: [94, 21] },
  { id: 'taxspanner', label: 'TaxSpanner', spot: [24, 138], hits: [[12, 84, 24, 46]], frame: [11, 83, 26, 48], plate: [24, 74] },
  { id: 'zaggle-propel', label: 'Zaggle', spot: [262, 148], hits: [[274, 104, 34, 48]], frame: [273, 103, 36, 50], plate: [291, 94] },
  { id: 'hoopsim', label: 'HoopSim', spot: [212, 110], hits: [[196, 8, 32, 46], [190, 98, 44, 14]], frame: [196, 8, 32, 44], plate: [212, 56] },
  { id: 'fire-safety-research-society', label: 'FSRS', spot: [241, 92], hits: [[234, 12, 14, 50]], frame: [234, 12, 14, 48], plate: [238, 0] },
  { id: 'skills', label: 'Skills', spot: [30, 92], hits: [[8, 6, 42, 76]], frame: [8, 6, 42, 76], plate: [29, 0] },
  { id: 'contact', label: 'Contact', spot: [271, 92], hits: [[254, 20, 34, 52], [290, 30, 18, 22]], frame: [254, 20, 54, 52], plate: [271, 10] },
];

/** Ground footprints of things you cannot walk through. */
export const SOLIDS: Rect[] = [
  [8, 60, 42, 22], // bookshelf
  [54, 72, 80, 12], // desk
  [70, 88, 14, 12], // chair
  [12, 118, 24, 12], // filing cabinet
  [274, 138, 34, 14], // shelf
  [14, 192, 16, 10], // plant
  [248, 188, 34, 14], // bean bag
  [98, 150, 22, 8], // cat
];

export const BOUNDS = { minX: 14, maxX: 306, minY: 88, maxY: 202 };
const HW = 4;
const UP = 3;
const DOWN = 1;

/** True when a character standing with its feet at (x, y) would overlap a wall or furniture. */
export function blocked(x: number, y: number): boolean {
  if (x < BOUNDS.minX || x > BOUNDS.maxX || y < BOUNDS.minY || y > BOUNDS.maxY) return true;
  for (const [rx, ry, rw, rh] of SOLIDS) {
    if (x - HW < rx + rw && x + HW > rx && y - UP < ry + rh && y + DOWN > ry) return true;
  }
  return false;
}

export function inRect(x: number, y: number, [rx, ry, rw, rh]: Rect): boolean {
  return x >= rx && x < rx + rw && y >= ry && y < ry + rh;
}

export function stationAt(x: number, y: number): Station | undefined {
  return STATIONS.find((s) => s.hits.some((r) => inRect(x, y, r)));
}

export const NEAR = 22;
export function nearest(x: number, y: number): Station | undefined {
  let best: Station | undefined;
  let bd = NEAR;
  for (const s of STATIONS) {
    const d = Math.hypot(s.spot[0] - x, s.spot[1] - y);
    if (d <= bd) { bd = d; best = s; }
  }
  return best;
}
