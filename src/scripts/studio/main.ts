// The studio: a walkable room. Runs when the page has #studio-canvas.
import { W, H, STATIONS, blocked, stationAt, nearest, BOUNDS, type Station } from './world';
import { buildScene, buildCharacter, buildPlate, buildPrompt, CHAR_W, CHAR_H, type Dir, type Scene } from './art';
import { findPath } from './path';
import { mountFreeThrow } from '../freethrow';

const STEP = 1 / 60;
const SPEED = 54;
const KEYS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
  a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1], A: [-1, 0], D: [1, 0], W: [0, -1], S: [0, 1],
};
const STORE = 'studio-visited';

function mountStudio(): void {
  const cv = document.getElementById('studio-canvas') as HTMLCanvasElement | null;
  const dlg = document.getElementById('studio-dialog') as HTMLDialogElement | null;
  if (!cv || !dlg) return;
  const stage: HTMLCanvasElement = cv;
  const ctx = cv.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const live = document.getElementById('studio-live')!;
  const countEl = document.getElementById('studio-count')!;
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const buttons = new Map<string, HTMLButtonElement>();
  document.querySelectorAll<HTMLButtonElement>('.station-btn').forEach((b) => buttons.set(b.dataset.station!, b));

  // --- Visits ---
  const visited = new Set<string>();
  try {
    const raw = JSON.parse(sessionStorage.getItem(STORE) ?? '[]') as unknown;
    if (Array.isArray(raw)) for (const id of raw) if (STATIONS.some((s) => s.id === id)) visited.add(String(id));
  } catch { /* storage unavailable */ }
  function showVisits(): void {
    for (const [id, b] of buttons) b.querySelector<HTMLElement>('.station-done')!.hidden = !visited.has(id);
    countEl.textContent = `${visited.size} of ${STATIONS.length} found`;
  }
  function say(text: string): void {
    live.textContent = '';
    window.setTimeout(() => { live.textContent = text; }, 30);
  }

  // --- Art ---
  let night = root.dataset.theme !== 'light';
  let scene: Scene = buildScene(night);
  const chars = buildCharacter();
  const prompt = buildPrompt();
  const plates = new Map<string, HTMLCanvasElement>();
  const plate = (s: Station, on: boolean): HTMLCanvasElement => {
    const k = `${s.id}|${night}|${on}|${visited.has(s.id)}`;
    let p = plates.get(k);
    if (!p) { p = buildPlate(s.label, night, on, visited.has(s.id)); plates.set(k, p); }
    return p;
  };
  const themeWatch = new MutationObserver(() => {
    const n = root.dataset.theme !== 'light';
    if (n === night) return;
    night = n;
    scene = buildScene(night);
    plates.clear();
    dirty = true;
  });
  themeWatch.observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  // --- State ---
  let px = 150;
  let py = 130;
  let dir: Dir = 'down';
  let walkT = 0;
  let moving = false;
  let idleT = 0;
  let path: [number, number][] = [];
  let pending: Station | null = null;
  let stuck = 0;
  let dirty = true;
  const held = new Set<string>();
  let openedFrom: HTMLElement | null = null;
  let stopGame: (() => void) | null = null;

  function tryMove(dx: number, dy: number): boolean {
    let m = false;
    if (dx && !blocked(px + dx, py)) { px += dx; m = true; }
    if (dy && !blocked(px, py + dy)) { py += dy; m = true; }
    return m;
  }
  function face(dx: number, dy: number): void {
    if (Math.abs(dx) > Math.abs(dy)) dir = dx < 0 ? 'left' : 'right';
    else if (dy) dir = dy < 0 ? 'up' : 'down';
  }

  function update(dt: number): void {
    if (!reduced.matches) idleT += dt;
    let vx = 0;
    let vy = 0;
    for (const k of held) { const v = KEYS[k]; if (v) { vx += v[0]; vy += v[1]; } }
    let moved = false;
    if (vx || vy) {
      path = [];
      pending = null;
      const len = Math.hypot(vx, vy);
      vx /= len; vy /= len;
      face(vx, vy);
      moved = tryMove(vx * SPEED * dt, vy * SPEED * dt);
    } else if (path.length) {
      const [tx, ty] = path[0]!;
      const dx = tx - px;
      const dy = ty - py;
      const d = Math.hypot(dx, dy);
      const step = SPEED * dt;
      face(dx, dy);
      if (d <= step) {
        px = tx; py = ty; path.shift(); moved = true; stuck = 0;
        if (!path.length && pending) { const s = pending; pending = null; open(s.id, stage); }
      } else {
        moved = tryMove((dx / d) * step, (dy / d) * step);
        stuck = moved ? 0 : stuck + dt;
        if (stuck > 0.4) { path = []; pending = null; stuck = 0; }
      }
    }
    if (moved) walkT += dt;
    if (moved !== moving || moved) dirty = true;
    moving = moved;
    if (!moved) walkT = 0;
  }

  // --- Drawing ---
  const near = (): Station | undefined => nearest(px, py);
  function render(): void {
    ctx.drawImage(scene.back, 0, 0);
    const bob = reduced.matches ? 0 : Math.round(Math.sin(idleT * 2) * 0.5 + 0.5);
    const catFrame = reduced.matches ? 0 : Math.floor(idleT / 1.2) % 2;
    type Item = { base: number; draw: () => void };
    const items: Item[] = scene.sprites.map((s) => ({
      base: s.base,
      draw: () => ctx.drawImage(s.frames[s.frames.length > 1 ? catFrame : 0]!, s.x, s.y),
    }));
    const fx = Math.round(px);
    const fy = Math.round(py);
    items.push({
      base: py,
      draw: () => {
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(fx - 5, fy - 1, 10, 3);
        ctx.fillRect(fx - 4, fy - 2, 8, 1);
        const frame = moving ? [0, 1, 0, 2][Math.floor(walkT / 0.13) % 4]! : 0;
        ctx.drawImage(chars[dir][frame]!, fx - CHAR_W / 2, fy - CHAR_H - (moving ? 0 : bob));
      },
    });
    items.sort((a, b) => a.base - b.base);
    for (const it of items) it.draw();

    const n = near();
    for (const s of STATIONS) {
      const pl = plate(s, s === n);
      ctx.drawImage(pl, Math.max(8, Math.min(W - 8 - pl.width, Math.round(s.plate[0] - pl.width / 2))), s.plate[1]);
    }
    if (n) {
      const [fx0, fy0, fw, fh] = n.frame;
      ctx.fillStyle = '#f08a3c';
      for (const [cx, cy, sx, sy] of [[fx0, fy0, 1, 1], [fx0 + fw, fy0, -1, 1], [fx0, fy0 + fh, 1, -1], [fx0 + fw, fy0 + fh, -1, -1]] as const) {
        ctx.fillRect(sx > 0 ? cx : cx - 4, sy > 0 ? cy : cy - 1, 4, 1);
        ctx.fillRect(sx > 0 ? cx : cx - 1, sy > 0 ? cy : cy - 4, 1, 4);
      }
      ctx.drawImage(prompt, fx - 5, fy - CHAR_H - 14 + (reduced.matches ? 0 : bob));
    }
    dirty = false;
  }

  // --- Loop ---
  let raf = 0;
  let running = false;
  let acc = 0;
  let last = 0;
  let onScreen = true;
  const frame = (ts: number): void => {
    raf = 0;
    if (!running) return;
    acc += Math.min(0.1, (ts - last) / 1000);
    last = ts;
    while (acc >= STEP) { update(STEP); acc -= STEP; }
    if (dirty || !reduced.matches) render();
    raf = requestAnimationFrame(frame);
  };
  function sync(): void {
    const want = !document.hidden && onScreen && !dlg!.open;
    if (want && !running) { running = true; last = performance.now(); acc = 0; dirty = true; raf = requestAnimationFrame(frame); }
    else if (!want && running) { running = false; cancelAnimationFrame(raf); raf = 0; }
  }
  const io = new IntersectionObserver((es) => { onScreen = es.some((e) => e.isIntersecting); sync(); });
  io.observe(cv);
  document.addEventListener('visibilitychange', () => { if (document.hidden) held.clear(); sync(); });
  reduced.addEventListener('change', () => { dirty = true; });

  // --- Input ---
  cv.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key in KEYS) {
      e.preventDefault();
      held.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      return;
    }
    if (e.key === 'e' || e.key === 'E' || e.key === 'Enter') {
      e.preventDefault();
      if (e.repeat) return;
      const n = near();
      if (n) open(n.id, stage);
      else say('Nothing to open here. Walk up to an object with a label, or use the list of stations.');
    }
  });
  cv.addEventListener('keyup', (e) => { held.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key); });
  cv.addEventListener('blur', () => held.clear());

  function toRoom(e: MouseEvent): [number, number] {
    const r = cv!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
  }
  cv.addEventListener('click', (e) => {
    if (dlg!.open) return;
    const [x, y] = toRoom(e);
    const s = stationAt(x, y);
    held.clear();
    if (s) {
      if (nearest(px, py) === s) { open(s.id, stage); return; }
      const p = findPath([px, py], s.spot);
      if (p.length) { path = p; pending = s; } else open(s.id, stage);
    } else {
      pending = null;
      path = findPath([px, py], [Math.min(BOUNDS.maxX, Math.max(BOUNDS.minX, x)), Math.min(BOUNDS.maxY, Math.max(BOUNDS.minY, y))]);
    }
    dirty = true;
  });
  cv.addEventListener('pointermove', (e) => {
    const [x, y] = toRoom(e);
    cv.style.cursor = stationAt(x, y) ? 'pointer' : 'default';
  });

  // --- Dialog ---
  const sections = Array.from(dlg.querySelectorAll<HTMLElement>('[data-station]'));
  function open(id: string, from: HTMLElement): void {
    const sec = sections.find((s) => s.dataset.station === id);
    if (!sec || dlg!.open) return;
    held.clear(); path = []; pending = null;
    openedFrom = from;
    for (const s of sections) s.hidden = s !== sec;
    const title = sec.querySelector('h2')!;
    dlg!.setAttribute('aria-labelledby', title.id);
    const first = !visited.has(id);
    visited.add(id);
    try { sessionStorage.setItem(STORE, JSON.stringify([...visited])); } catch { /* ignore */ }
    showVisits();
    plates.clear();
    const host = sec.querySelector<HTMLElement>('[data-freethrow]');
    if (host) stopGame = mountFreeThrow(host);
    dlg!.showModal();
    sync();
    const name = title.textContent ?? id;
    say(first ? `Opened ${name}. Found ${visited.size} of ${STATIONS.length}.` : `Opened ${name}.`);
  }
  dlg.addEventListener('close', () => {
    stopGame?.(); stopGame = null;
    for (const s of sections) { const h = s.querySelector<HTMLElement>('[data-freethrow]'); if (h) h.textContent = ''; }
    const back = openedFrom && document.contains(openedFrom) ? openedFrom : stage;
    openedFrom = null;
    back.focus();
    dirty = true;
    sync();
  });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.querySelectorAll<HTMLElement>('[data-close]').forEach((b) => b.addEventListener('click', () => dlg.close()));

  for (const [id, b] of buttons) b.addEventListener('click', () => open(id, b));

  showVisits();
  render(); // so the room is never blank, even if the browser has paused animation
  sync();
}

mountStudio();
