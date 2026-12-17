// All art for the room, drawn from rectangles. Nothing here is loaded from a file.
import { pixelText } from '../../lib/pixelfont';
import { W, H } from './world';

type Ctx = CanvasRenderingContext2D;

const nightCache = new Map<string, string>();
/** Colours are written for daylight; at night every lit colour is mapped to a darker, bluer one. */
function lit(hex: string, night: boolean): string {
  if (!night) return hex;
  let v = nightCache.get(hex);
  if (!v) {
    const n = parseInt(hex.slice(1), 16);
    v = `rgb(${Math.round(((n >> 16) & 255) * 0.5)},${Math.round(((n >> 8) & 255) * 0.6 + 4)},${Math.round((n & 255) * 0.72 + 14)})`;
    nightCache.set(hex, v);
  }
  return v;
}

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** A drawing helper that works in local coordinates. */
class Pen {
  constructor(readonly c: Ctx, readonly night: boolean, readonly ox = 0, readonly oy = 0) {}
  /** Lit colour (darkens at night). */
  r(x: number, y: number, w: number, h: number, col: string): void {
    this.c.fillStyle = lit(col, this.night);
    this.c.fillRect(this.ox + x, this.oy + y, w, h);
  }
  /** Glowing colour (the same day and night). */
  e(x: number, y: number, w: number, h: number, col: string): void {
    this.c.fillStyle = col;
    this.c.fillRect(this.ox + x, this.oy + y, w, h);
  }
  /** Translucent colour. */
  a(x: number, y: number, w: number, h: number, col: string, alpha: number): void {
    this.c.globalAlpha = alpha;
    this.c.fillStyle = col;
    this.c.fillRect(this.ox + x, this.oy + y, w, h);
    this.c.globalAlpha = 1;
  }
  /** Draws a picture from text rows. '.' is empty; other letters look up `pal`. */
  m(x: number, y: number, rows: string[], pal: Record<string, string>, glow = false): void {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const col = pal[row[i]!];
        if (col) (glow ? this.e : this.r).call(this, x + i, y + j, 1, 1, col);
      }
    });
  }
}

function canvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d')!;
  c.imageSmoothingEnabled = false;
  return [cv, c];
}

export interface Sprite {
  x: number;
  y: number;
  /** Floor line used to sort against the character. */
  base: number;
  frames: HTMLCanvasElement[];
}
export interface Scene { back: HTMLCanvasElement; sprites: Sprite[] }

function sprite(night: boolean, x: number, y: number, w: number, h: number, base: number, draw: (p: Pen, f: number) => void, frames = 1): Sprite {
  const fr: HTMLCanvasElement[] = [];
  for (let f = 0; f < frames; f++) {
    const [cv, c] = canvas(w, h);
    draw(new Pen(c, night), f);
    fr.push(cv);
  }
  return { x, y, base, frames: fr };
}

const BOOKS = ['#f08a3c', '#3d5a96', '#f4ecd8', '#2f9e8f', '#d63a2f', '#1d3347', '#e0b04a', '#2f7fe0', '#4e9a5e'];

function background(p: Pen): void {
  const night = p.night;
  // Wall, with faint stripes and a panelled lower half.
  p.r(0, 0, W, 72, '#d8c8a4');
  for (let x = 4; x < W; x += 12) p.r(x, 0, 2, 48, '#d1c09b');
  p.a(0, 0, W, 5, '#000000', 0.08);
  p.r(0, 48, W, 18, '#bfa57a');
  p.r(0, 48, W, 2, '#eadfc4');
  p.r(0, 50, W, 1, '#a58b60');
  for (let x = 4; x < W - 12; x += 26) {
    p.r(x, 53, 22, 10, '#b39a6e');
    p.r(x, 53, 22, 1, '#9f865b');
    p.r(x, 62, 22, 1, '#d0b98e');
  }
  // Skirting board.
  p.r(0, 66, W, 6, '#efe6d0');
  p.r(0, 66, W, 1, '#fff8e6');
  p.r(0, 71, W, 1, '#c9bda2');

  // Wooden floor.
  const rnd = rng(7);
  for (let row = 0; row < 23; row++) {
    const y = 72 + row * 6;
    p.r(0, y, W, 5, row % 2 ? '#c08a54' : '#b9834d');
    p.r(0, y + 5, W, 1, '#8f6038');
    for (let x = (row * 37) % 52; x < W; x += 52) p.r(x, y, 1, 5, '#9a6a3e');
    for (let k = 0; k < 4; k++) p.r(Math.floor(rnd() * 300), y + 1 + Math.floor(rnd() * 3), 3 + Math.floor(rnd() * 5), 1, '#a9743f');
  }
  p.a(0, 72, W, 4, '#000000', 0.2);
  p.a(0, 76, W, 3, '#000000', 0.08);

  // Side walls.
  for (const x of [0, W - 6]) {
    p.r(x, 0, 6, H, '#a58d66');
    p.r(x === 0 ? 5 : W - 6, 0, 1, H, '#7e6a49');
    p.r(x, 66, 6, 6, '#d8ceb5');
  }
  p.a(6, 72, 2, H - 72, '#000000', 0.16);
  p.a(W - 8, 72, 2, H - 72, '#000000', 0.16);

  // Rug.
  const rx = 58;
  const ry = 118;
  const rw = 122;
  const rh = 68;
  p.r(rx + 2, ry, rw - 4, rh, '#34466e');
  p.r(rx, ry + 2, rw, rh - 4, '#34466e');
  p.r(rx + 4, ry + 4, rw - 8, rh - 8, '#f08a3c');
  p.r(rx + 6, ry + 6, rw - 12, rh - 12, '#f4ecd8');
  p.r(rx + 8, ry + 8, rw - 16, rh - 16, '#34466e');
  for (let i = 0; i < 5; i++) {
    const cx = rx + 20 + i * 20;
    const cy = ry + rh / 2;
    p.r(cx - 1, cy - 9, 2, 18, '#f08a3c');
    p.r(cx - 5, cy - 5, 10, 10, '#34466e');
    p.r(cx - 3, cy - 3, 6, 6, '#f4ecd8');
    p.r(cx - 1, cy - 1, 2, 2, '#d63a2f');
  }
  for (let y = ry + 3; y < ry + rh - 3; y += 2) {
    p.r(rx - 2, y, 2, 1, '#f4ecd8');
    p.r(rx + rw, y, 2, 1, '#f4ecd8');
  }

  // Basketball key and free-throw line.
  p.a(196, 74, 32, 30, '#d9703a', 0.3);
  p.r(196, 74, 1, 30, '#f4ecd8');
  p.r(227, 74, 1, 30, '#f4ecd8');
  p.r(192, 104, 40, 2, '#f4ecd8');
  for (let dy = 0; dy <= 14; dy++) {
    const dx = Math.round(Math.sqrt(14 * 14 - dy * dy));
    if (dy % 3 !== 2) { p.r(212 - dx, 106 + dy, 1, 1, '#f4ecd8'); p.r(212 + dx, 106 + dy, 1, 1, '#f4ecd8'); }
  }
  p.r(210, 120, 5, 1, '#f4ecd8');

  // Light from the window.
  const beam = night ? '#a8c4ff' : '#fff2b0';
  for (let y = 74; y < 150; y += 2) {
    const off = Math.round((y - 74) * 0.55);
    p.a(150 + off, y, 34, 2, beam, night ? 0.08 : 0.13);
  }

  // Window.
  p.r(140, 8, 46, 2, '#6b4628');
  p.r(142, 10, 42, 43, '#f1e8d2');
  p.r(145, 13, 36, 37, '#c9bda2');
  const sky = night ? ['#0a1a2b', '#0f2438', '#163049'] : ['#7cc6ee', '#93d2f2', '#aedcf4'];
  sky.forEach((c, i) => p.e(146, 14 + i * 12, 34, 12, c));
  if (night) {
    for (const [sx, sy] of [[150, 16], [158, 20], [174, 16], [168, 24], [152, 28], [177, 30], [162, 17]] as const) p.e(sx, sy, 1, 1, '#f3ede2');
    p.e(167, 17, 6, 6, '#f3ede2');
    p.e(169, 16, 5, 5, '#0a1a2b');
  } else {
    p.e(168, 17, 6, 6, '#ffe27a');
    p.e(167, 18, 8, 4, '#ffe27a');
    p.e(155, 22, 10, 3, '#ffffff');
    p.e(158, 20, 6, 3, '#ffffff');
  }
  const bld = night ? '#07121d' : '#6f9db4';
  const bld2 = night ? '#0d1f30' : '#5d8aa3';
  p.e(146, 42, 6, 8, bld);
  p.e(152, 38, 7, 12, bld2);
  p.e(159, 43, 5, 7, bld);
  p.e(164, 35, 8, 15, bld2);
  p.e(172, 40, 8, 10, bld);
  if (night) for (const [wx, wy] of [[148, 44], [154, 41], [156, 46], [166, 38], [169, 43], [174, 43], [177, 46], [166, 46]] as const) p.e(wx, wy, 1, 2, '#f08a3c');
  p.r(162, 13, 2, 37, '#f1e8d2');
  p.r(145, 30, 36, 2, '#f1e8d2');
  p.r(140, 52, 46, 3, '#e4d8bd');
  p.a(140, 55, 46, 2, '#000000', 0.15);
  // Curtains.
  for (const x of [143, 177]) {
    p.r(x, 10, 7, 41, '#d96b3a');
    for (let k = 1; k < 7; k += 2) p.r(x + k, 11, 1, 39, '#bf5a2e');
    p.r(x, 49, 7, 2, '#a64b25');
  }

  // Clock.
  p.r(72, 6, 12, 12, '#6b4628');
  p.r(73, 5, 10, 14, '#6b4628');
  p.r(73, 7, 10, 10, '#f4ecd8');
  p.r(74, 6, 8, 12, '#f4ecd8');
  p.r(77, 8, 1, 5, '#1d3347');
  p.r(77, 12, 3, 1, '#1d3347');
  p.r(77, 12, 1, 1, '#d63a2f');

  // Poster of a sunset, above the desk.
  p.r(110, 3, 20, 18, '#3a2a1e');
  p.r(111, 4, 18, 16, '#f4ecd8');
  p.r(112, 5, 16, 11, '#f7b267');
  p.r(112, 5, 16, 4, '#f9d29b');
  p.r(118, 8, 5, 5, '#d63a2f');
  p.r(112, 14, 6, 2, '#1f4a73');
  p.r(116, 12, 7, 4, '#1f4a73');
  p.r(122, 13, 6, 3, '#3d5a96');
  p.r(114, 17, 12, 1, '#1d3347');
  p.r(114, 18, 7, 1, '#1d3347');

  // Hoop on the wall.
  p.r(198, 10, 28, 26, '#e8e2d4');
  p.r(199, 11, 26, 24, '#faf6ec');
  p.r(206, 20, 12, 10, '#d9703a');
  p.r(207, 21, 10, 8, '#faf6ec');
  p.r(209, 36, 6, 3, '#6c6c78');
  p.r(204, 38, 16, 2, '#e8642a');
  p.r(204, 38, 2, 3, '#c9501b');
  p.r(219, 38, 2, 2, '#c9501b');
  for (let i = 0; i < 9; i++) {
    const l = 205 + Math.floor(i / 2);
    const r = 219 - Math.floor(i / 2);
    for (let x = l + (i % 2); x <= r; x += 2) p.r(x, 40 + i, 1, 1, '#f4ecd8');
  }

  // Fire extinguisher, its bracket and its sign.
  p.r(235, 12, 12, 13, '#d63a2f');
  p.r(236, 13, 10, 11, '#e84c3f');
  p.m(238, 14, ['...#..', '..##..', '.###.#', '.#####', '.#####', '..###.'].map((s) => s.padEnd(6, '.')), { '#': '#faf6ec' });
  p.a(236, 32, 12, 28, '#000000', 0.12);
  p.r(236, 44, 10, 2, '#4d4d5a');
  p.r(236, 52, 10, 2, '#4d4d5a');
  p.r(237, 40, 8, 19, '#d63a2f');
  p.r(238, 39, 6, 1, '#d63a2f');
  p.r(237, 41, 2, 17, '#ec6a5e');
  p.r(239, 34, 4, 5, '#2a2a30');
  p.r(235, 33, 5, 2, '#2a2a30');
  p.r(243, 35, 2, 1, '#2a2a30');
  p.r(245, 36, 2, 14, '#2a2a30');
  p.r(243, 48, 3, 2, '#2a2a30');
  p.r(238, 47, 6, 6, '#faf6ec');
  p.r(240, 48, 2, 4, '#f08a3c');
  p.r(239, 50, 4, 2, '#f08a3c');
  p.r(240, 34, 2, 2, '#e0b04a');

  // Door and doormat.
  p.r(254, 20, 34, 52, '#efe6d0');
  p.r(257, 22, 28, 50, '#8a5c36');
  p.r(259, 25, 10, 20, '#6b4628');
  p.r(260, 26, 8, 18, '#9c6a3c');
  p.r(273, 25, 10, 20, '#6b4628');
  p.r(274, 26, 8, 18, '#9c6a3c');
  p.r(259, 49, 10, 19, '#6b4628');
  p.r(260, 50, 8, 17, '#9c6a3c');
  p.r(273, 49, 10, 19, '#6b4628');
  p.r(274, 50, 8, 17, '#9c6a3c');
  p.r(280, 46, 3, 3, '#e0b04a');
  p.r(281, 45, 1, 1, '#fff2b0');
  p.a(257, 22, 3, 50, '#000000', 0.12);
  p.r(258, 74, 26, 8, '#55402e');
  p.r(259, 75, 24, 6, '#6b5238');
  for (let x = 260; x < 283; x += 4) p.r(x, 76, 2, 4, '#55402e');

  // Mailbox on the wall.
  p.r(293, 31, 10, 5, '#f4ecd8');
  p.r(295, 32, 3, 2, '#e8642a');
  p.r(294, 35, 12, 1, '#c9bda2');
  p.r(291, 37, 16, 13, '#3d5a96');
  p.r(292, 36, 14, 1, '#3d5a96');
  p.r(291, 37, 16, 2, '#5577b8');
  p.r(294, 42, 10, 2, '#14213d');
  p.r(307, 38, 2, 9, '#e8642a');
  p.r(303, 38, 5, 2, '#e8642a');
  p.r(295, 50, 8, 2, '#1d3347');
  p.a(291, 50, 16, 2, '#000000', 0.15);
}

// --- Furniture --------------------------------------------------------------

function bookshelf(p: Pen): void {
  // Plant and a small basketball on top.
  p.r(4, 6, 8, 4, '#c4552e');
  p.r(3, 5, 10, 2, '#d9693c');
  p.r(2, 1, 4, 5, '#4e9a5e');
  p.r(6, 0, 4, 6, '#6cb77a');
  p.r(9, 2, 4, 4, '#3d7e4c');
  p.r(30, 4, 7, 6, '#f08a3c');
  p.r(33, 4, 1, 6, '#5f2e10');
  p.r(30, 7, 7, 1, '#5f2e10');
  p.r(37, 8, 4, 2, '#e0b04a');
  // Frame and shelves.
  p.r(0, 10, 42, 64, '#8a5c36');
  p.r(2, 12, 38, 58, '#4f321d');
  const rnd = rng(11);
  const boards = [24, 38, 52];
  const tops = [12, 26, 40, 54];
  tops.forEach((t, row) => {
    const bottom = row < 3 ? boards[row]! : 70;
    let x = 3;
    const room = bottom - t;
    while (x < 36) {
      if (row === 3 && x > 14 && x < 26) { x += 1; continue; }
      const w = 2 + Math.floor(rnd() * 3);
      const h = Math.min(room - 1, 7 + Math.floor(rnd() * 5));
      const col = BOOKS[Math.floor(rnd() * BOOKS.length)]!;
      p.r(x, bottom - h, w, h, col);
      p.a(x, bottom - h, 1, h, '#ffffff', 0.25);
      p.a(x + w - 1, bottom - h, 1, h, '#000000', 0.2);
      if (w > 2) p.r(x + 1, bottom - h + 2, 1, 1, '#f4ecd8');
      x += w + (rnd() < 0.2 ? 2 : 0);
    }
  });
  // Row 4 holds a stack of folders and a lamp-like globe.
  p.r(17, 58, 8, 12, '#d9a06a');
  p.r(18, 59, 6, 4, '#f4ecd8');
  p.r(19, 63, 4, 1, '#8a5c36');
  p.r(20, 64, 2, 3, '#8a5c36');
  p.r(16, 70, 10, 1, '#8a5c36');
  for (const b of boards) { p.r(0, b, 42, 2, '#a8723f'); p.r(0, b + 2, 42, 1, '#6b4628'); }
  p.r(0, 70, 42, 4, '#6b4628');
  p.r(0, 70, 42, 1, '#a8723f');
  p.a(0, 74, 42, 2, '#000000', 0.2);
}

function desk(p: Pen): void {
  // Two monitors.
  const mon = (x: number, draw: () => void): void => {
    p.r(x, 4, 30, 24, '#12222f');
    p.r(x + 1, 3, 28, 1, '#12222f');
    p.e(x + 2, 6, 26, 19, '#142238');
    draw();
    p.r(x + 13, 28, 4, 3, '#1d3347');
    p.r(x + 8, 30, 14, 1, '#1d3347');
  };
  mon(7, () => {
    p.e(9, 8, 12, 2, '#7cc7e8'); p.e(9, 11, 8, 1, '#4a7d96');
    p.e(17, 14, 11, 2, '#74c69d'); p.e(19, 17, 9, 1, '#4a8a6d');
    p.e(9, 20, 14, 2, '#f08a3c'); p.e(9, 23, 4, 1, '#f08a3c');
  });
  mon(42, () => {
    p.e(44, 8, 22, 1, '#2f4468');
    p.e(45, 18, 3, 6, '#74c69d'); p.e(50, 14, 3, 10, '#7cc7e8'); p.e(55, 16, 3, 8, '#74c69d'); p.e(60, 11, 3, 13, '#f08a3c');
    p.e(44, 13, 2, 1, '#f3ede2'); p.e(46, 11, 2, 1, '#f3ede2'); p.e(48, 12, 2, 1, '#f3ede2');
  });
  p.r(2, 4, 2, 2, '#f0c04a');
  // Desk top and body.
  p.r(0, 31, 80, 6, '#c48f58');
  p.r(0, 31, 80, 1, '#e0b07a');
  p.r(0, 37, 80, 3, '#8a5c36');
  p.r(2, 40, 4, 14, '#6b4628');
  p.r(74, 40, 4, 14, '#6b4628');
  p.r(6, 40, 46, 9, '#5a3a22');
  p.r(52, 40, 22, 14, '#8a5c36');
  p.r(53, 41, 20, 6, '#9c6a3c');
  p.r(53, 48, 20, 5, '#9c6a3c');
  p.r(60, 43, 6, 2, '#e0b04a');
  p.r(60, 50, 6, 2, '#e0b04a');
  // Keyboard, mouse, mug.
  p.r(20, 32, 24, 3, '#1d3347');
  for (let x = 21; x < 43; x += 2) p.r(x, 33, 1, 1, '#647d94');
  p.r(48, 33, 3, 2, '#1d3347');
  p.r(64, 25, 6, 6, '#f4ecd8');
  p.r(70, 26, 2, 3, '#f4ecd8');
  p.r(65, 26, 4, 1, '#6b3b1f');
  p.r(66, 27, 2, 2, '#f08a3c');
  // Notebook.
  p.r(8, 32, 9, 3, '#d9703a');
  p.r(8, 32, 9, 1, '#f08a3c');
  if (p.night) {
    p.a(2, 30, 76, 9, '#7cc7e8', 0.12);
    p.a(8, 28, 60, 3, '#7cc7e8', 0.1);
  }
  p.a(0, 54, 80, 2, '#000000', 0.2);
}

function chair(p: Pen): void {
  p.r(2, 0, 14, 12, '#1d3347');
  p.r(3, 1, 12, 1, '#f08a3c');
  p.r(2, 0, 1, 12, '#2d465d');
  p.r(15, 1, 1, 11, '#0f2030');
  p.r(8, 12, 2, 4, '#4d4d5a');
  p.r(1, 14, 16, 4, '#1d3347');
  p.r(1, 14, 16, 1, '#2d465d');
  p.r(0, 19, 18, 2, '#4d4d5a');
  p.r(1, 21, 2, 2, '#0f2030');
  p.r(8, 21, 2, 2, '#0f2030');
  p.r(15, 21, 2, 2, '#0f2030');
  p.a(0, 23, 18, 1, '#000000', 0.2);
}

function cabinet(p: Pen): void {
  // Tax forms on top: a stack and a standing form.
  p.r(3, 5, 16, 5, '#f4ecd8');
  p.r(3, 8, 16, 1, '#c9bda2');
  p.r(5, 3, 14, 3, '#faf6ec');
  p.r(5, 3, 14, 1, '#d63a2f');
  p.r(7, 5, 7, 1, '#8a8fa3');
  p.r(14, 0, 9, 10, '#faf6ec');
  p.r(14, 0, 9, 2, '#3d5a96');
  p.r(15, 3, 6, 1, '#8a8fa3'); p.r(15, 5, 6, 1, '#8a8fa3');
  p.r(15, 7, 2, 2, '#74c69d'); p.r(18, 7, 4, 1, '#8a8fa3');
  // Metal body.
  p.r(0, 10, 24, 36, '#6f7f9a');
  p.r(0, 10, 24, 3, '#a7b2c6');
  p.r(0, 13, 24, 1, '#55627b');
  for (let i = 0; i < 3; i++) {
    const y = 14 + i * 10;
    p.r(1, y, 22, 9, '#7b8db0');
    p.r(1, y, 22, 1, '#9db0d2');
    p.r(1, y + 8, 22, 1, '#55627b');
    p.r(8, y + 3, 8, 2, '#d5dbe8');
    p.r(9, y + 1, 6, 1, '#f4ecd8');
  }
  // The middle drawer is a little open, with folder tabs showing.
  p.r(2, 22, 20, 2, '#262a38');
  p.r(3, 21, 5, 2, '#f0c04a');
  p.r(10, 21, 5, 2, '#d9703a');
  p.r(17, 21, 4, 2, '#74c69d');
  p.r(0, 46, 24, 2, '#3b4258');
  p.a(0, 48, 24, 3, '#000000', 0.22);
}

function shelf(p: Pen): void {
  p.r(0, 0, 34, 50, '#8a5c36');
  p.r(2, 2, 30, 44, '#4f321d');
  // Top: gift boxes.
  p.r(4, 8, 10, 8, '#f08a3c'); p.r(8, 8, 2, 8, '#f4ecd8'); p.r(4, 11, 10, 2, '#f4ecd8');
  p.r(7, 5, 2, 3, '#f4ecd8'); p.r(9, 5, 2, 3, '#f4ecd8'); p.r(8, 6, 2, 2, '#e0b04a');
  p.r(16, 5, 8, 11, '#2f9e8f'); p.r(19, 5, 2, 11, '#f0c04a'); p.r(16, 9, 8, 2, '#f0c04a');
  p.r(18, 3, 2, 2, '#f0c04a'); p.r(20, 3, 2, 2, '#f0c04a');
  p.r(26, 9, 5, 7, '#2f7fe0'); p.r(28, 9, 1, 7, '#f4ecd8'); p.r(27, 7, 3, 2, '#f4ecd8');
  p.r(0, 16, 34, 2, '#a8723f');
  // Middle: a phone on a stand, a coin stack and a card.
  p.r(5, 20, 10, 18, '#12222f');
  p.r(6, 21, 8, 15, '#14213d');
  p.e(6, 22, 8, 13, '#1f3a66');
  p.e(8, 24, 4, 1, '#f3ede2');
  p.e(9, 26, 3, 3, '#f0c04a'); p.e(8, 27, 5, 1, '#f0c04a'); p.e(10, 25, 1, 5, '#f0c04a');
  p.e(7, 31, 6, 2, '#f08a3c');
  p.r(8, 36, 4, 1, '#2d465d');
  p.r(6, 38, 8, 1, '#4d4d5a');
  for (let i = 0; i < 4; i++) { p.r(19, 35 - i * 2, 7, 2, '#f0c04a'); p.r(19, 36 - i * 2, 7, 1, '#c9981f'); }
  p.r(28, 31, 4, 7, '#d63a2f'); p.r(28, 33, 4, 1, '#f4ecd8');
  p.r(0, 38, 34, 2, '#a8723f');
  // Bottom: a bigger present and a bag.
  p.r(4, 41, 12, 5, '#d63a2f'); p.r(9, 41, 2, 5, '#f4ecd8');
  p.r(20, 41, 10, 5, '#3d5a96'); p.r(24, 41, 2, 5, '#f4ecd8');
  p.r(0, 46, 34, 4, '#6b4628');
  p.r(0, 0, 34, 1, '#a8723f');
  p.a(0, 50, 34, 2, '#000000', 0.2);
}

function plant(p: Pen): void {
  p.r(5, 22, 12, 10, '#c4552e');
  p.r(4, 21, 14, 3, '#d9693c');
  p.r(5, 31, 12, 1, '#8f3a1c');
  p.r(10, 12, 2, 10, '#3d7e4c');
  p.r(1, 6, 8, 6, '#4e9a5e'); p.r(2, 8, 6, 5, '#3d7e4c');
  p.r(13, 5, 8, 7, '#6cb77a'); p.r(14, 8, 6, 5, '#4e9a5e');
  p.r(7, 0, 8, 9, '#4e9a5e'); p.r(9, 1, 4, 5, '#6cb77a');
  p.r(5, 12, 4, 4, '#6cb77a'); p.r(13, 13, 4, 4, '#3d7e4c');
  p.a(2, 32, 18, 2, '#000000', 0.2);
}

function beanbag(p: Pen): void {
  const rows: [number, number][] = [[10, 14], [6, 22], [3, 28], [1, 32], [0, 34], [0, 34], [0, 34], [1, 32], [2, 30]];
  rows.forEach(([x, w], i) => p.r(x, i * 2 + 2, w, 2, i < 3 ? '#3fa89f' : '#2f8f8a'));
  p.r(8, 4, 10, 2, '#6ccdc3');
  p.r(6, 8, 6, 2, '#58bcb2');
  p.r(16, 2, 1, 16, '#24706c');
  p.r(2, 14, 30, 2, '#24706c');
  p.r(3, 18, 28, 1, '#1d5a56');
  p.a(1, 20, 32, 3, '#000000', 0.2);
}

function cat(p: Pen, f: number): void {
  p.r(1, 4 - f, 15, 7 + f, '#c4895a');
  p.r(3, 2 - f, 11, 3 + f, '#c4895a');
  p.r(3, 2 - f, 11, 1, '#d9a273');
  p.r(5, 2 - f, 1, 4, '#8f5a33'); p.r(8, 2 - f, 1, 4, '#8f5a33'); p.r(11, 3 - f, 1, 4, '#8f5a33');
  p.r(14, 4, 7, 7, '#c4895a');
  p.r(14, 1, 2, 4, '#c4895a'); p.r(19, 1, 2, 4, '#c4895a');
  p.r(15, 2, 1, 2, '#e8a0a0'); p.r(19, 2, 1, 2, '#e8a0a0');
  p.r(15, 7, 2, 1, '#1d2430'); p.r(18, 7, 2, 1, '#1d2430');
  p.r(17, 9, 1, 1, '#e8a0a0');
  p.r(0, 8, 3, 3, '#8f5a33');
  p.r(2, 10, 14, 1, '#8f5a33');
  p.r(16, 10, 5, 1, '#f4ecd8');
  p.a(0, 11, 22, 1, '#000000', 0.2);
}

function ball(p: Pen): void {
  p.r(1, 0, 5, 7, '#f08a3c');
  p.r(0, 1, 7, 5, '#f08a3c');
  p.r(3, 0, 1, 7, '#5f2e10');
  p.r(0, 3, 7, 1, '#5f2e10');
  p.r(1, 1, 1, 1, '#ffb877');
  p.a(0, 7, 7, 1, '#000000', 0.25);
}

export function buildScene(night: boolean): Scene {
  const [back, bc] = canvas(W, H);
  background(new Pen(bc, night));
  const s = (x: number, y: number, w: number, h: number, base: number, d: (p: Pen, f: number) => void, f = 1): Sprite => sprite(night, x, y, w, h, base, d, f);
  return {
    back,
    sprites: [
      s(8, 6, 42, 76, 80, bookshelf),
      s(54, 30, 80, 56, 84, desk),
      s(68, 76, 18, 24, 100, chair),
      s(12, 84, 24, 52, 130, cabinet),
      s(274, 102, 34, 52, 152, shelf),
      s(14, 170, 22, 34, 202, plant),
      s(248, 180, 34, 24, 202, beanbag),
      s(98, 148, 22, 12, 158, cat, 2),
      s(188, 112, 7, 8, 118, ball),
    ],
  };
}

// --- Character ---------------------------------------------------------------

export type Dir = 'down' | 'up' | 'left' | 'right';
export const CHAR_W = 14;
export const CHAR_H = 20;
const O = '#f08a3c';
const D = '#b95a1e';
const L = '#ffa35c';
const S = '#f0c09a';
const K = '#22303e';
const PANTS = '#5b6ea8';
const SHOE = '#f4ecd8';

function drawChar(c: Ctx, dir: 'down' | 'up' | 'left', f: number): void {
  const R = (x: number, y: number, w: number, h: number, col: string): void => { c.fillStyle = col; c.fillRect(x + 1, y, w, h); };
  // Hood: a big rounded head.
  R(3, 0, 6, 1, D); R(2, 1, 8, 1, D); R(1, 2, 10, 7, D);
  R(3, 1, 6, 1, O); R(2, 2, 8, 6, O);
  R(3, 1, 3, 1, L); R(2, 2, 1, 3, L);
  R(2, 8, 8, 1, D);
  if (dir === 'down') {
    R(3, 3, 6, 2, K); R(3, 5, 6, 3, S);
    R(4, 5, 1, 1, K); R(7, 5, 1, 1, K);
    R(5, 7, 2, 1, '#d99a78');
  } else if (dir === 'up') {
    R(5, 3, 2, 5, D);
  } else {
    R(2, 3, 4, 2, K); R(2, 5, 3, 3, S); R(2, 5, 1, 1, K); R(7, 3, 3, 5, O); R(8, 4, 2, 4, D);
  }
  // Body, narrower than the hood.
  R(2, 9, 8, 1, D);
  R(3, 10, 6, 6, O);
  R(3, 10, 1, 6, L);
  if (dir === 'down') {
    R(5, 10, 1, 3, SHOE); R(7, 10, 1, 3, SHOE);
    R(4, 13, 4, 2, D);
    R(2, 10, 1, 5, D); R(9, 10, 1, 5, D); R(2, 15, 1, 1, S); R(9, 15, 1, 1, S);
  } else if (dir === 'up') {
    R(2, 10, 1, 5, D); R(9, 10, 1, 5, D); R(2, 15, 1, 1, S); R(9, 15, 1, 1, S);
    R(3, 15, 6, 1, D);
  } else {
    const sw = f === 1 ? -1 : f === 2 ? 1 : 0;
    R(4 + sw, 10, 3, 5, D); R(4 + sw, 15, 3, 1, S);
  }
  // Legs and shoes.
  if (dir === 'left') {
    const a = f === 1 ? -1 : f === 2 ? 1 : 0;
    R(3 + a, 16, 3, 3, PANTS); R(6 - a, 16, 3, 3, PANTS);
    R(2 + a, 19, 4, 1, SHOE); R(6 - a, 19, 4, 1, SHOE);
  } else {
    const lift = (side: number): number => (f === side ? 1 : 0);
    R(3, 16, 3, 3 - lift(1), PANTS); R(6, 16, 3, 3 - lift(2), PANTS);
    R(3, 19 - lift(1), 3, 1, SHOE); R(6, 19 - lift(2), 3, 1, SHOE);
  }
}

/** frames[dir][0..2]: standing, step one, step two. */
export function buildCharacter(): Record<Dir, HTMLCanvasElement[]> {
  const out = {} as Record<Dir, HTMLCanvasElement[]>;
  for (const dir of ['down', 'up', 'left', 'right'] as const) {
    out[dir] = [0, 1, 2].map((f) => {
      const [cv, c] = canvas(CHAR_W, CHAR_H);
      if (dir === 'right') { c.translate(CHAR_W, 0); c.scale(-1, 1); }
      drawChar(c, dir === 'right' ? 'left' : dir, f);
      return cv;
    });
  }
  return out;
}

// --- Labels ------------------------------------------------------------------

export function textDots(c: Ctx, text: string, x: number, y: number, col: string): number {
  const t = pixelText(text);
  c.fillStyle = col;
  for (const [dx, dy] of t.dots) c.fillRect(x + dx, y + dy, 1, 1);
  return t.width;
}

/** A small name plate. `on` is the highlighted look, `done` adds a tick. */
export function buildPlate(text: string, night: boolean, on: boolean, done: boolean): HTMLCanvasElement {
  const tw = pixelText(text).width;
  const w = tw + 6 + (done ? 6 : 0);
  const [cv, c] = canvas(w, 9);
  const bg = on ? (night ? '#6cb0ff' : '#0a5cff') : night ? '#0a1622' : '#ffffff';
  const fg = on ? (night ? '#061b31' : '#ffffff') : night ? '#f2f7fc' : '#061b31';
  const edge = on ? '#061b31' : night ? '#8ba3ba' : '#061b31';
  c.fillStyle = edge; c.fillRect(0, 0, w, 9);
  c.fillStyle = bg; c.fillRect(1, 1, w - 2, 7);
  textDots(c, text, 3, 2, fg);
  if (done) {
    c.fillStyle = on ? fg : night ? '#74c69d' : '#1c6544';
    for (const [x, y] of [[0, 2], [1, 3], [2, 2], [3, 1], [4, 0]] as const) c.fillRect(tw + 5 + x, 3 + y, 1, 1);
  }
  return cv;
}

/** The "E" prompt shown above the character near a station. */
export function buildPrompt(): HTMLCanvasElement {
  const [cv, c] = canvas(11, 13);
  c.fillStyle = '#16141c'; c.fillRect(0, 0, 11, 10);
  c.fillStyle = '#f08a3c'; c.fillRect(1, 1, 9, 8);
  textDots(c, 'E', 3, 2, '#16141c');
  c.fillStyle = '#16141c'; c.fillRect(4, 10, 3, 1); c.fillRect(5, 11, 1, 1);
  c.fillStyle = '#f08a3c'; c.fillRect(4, 9, 3, 1); c.fillRect(5, 10, 1, 1);
  return cv;
}
