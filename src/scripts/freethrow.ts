/** Free-throw mini-game. Mounts into host and returns a function that stops and removes it. */
import { pixelText } from '../lib/pixelfont';
import {
  CW, CHH, GROUND, BALL_R, RIM_Y, RIM_FRONT, RIM_BACK, BOARD_X, BOARD_W, BOARD_TOP, BOARD_BOTTOM, RELEASE, FILL_TIME, simulate, type Shot,
} from './studio/ftphysics';

const ROUND = 10;
const BEST_KEY = 'freethrow-best';
const STYLE_ID = 'freethrow-styles';
const CSS = `
.ft{display:grid;gap:.75rem;min-inline-size:0;max-inline-size:100%}
.ft canvas{display:block;inline-size:100%;block-size:auto;aspect-ratio:${CW}/${CHH};image-rendering:pixelated;border:1px solid var(--line,#2b4359);background:var(--inset,#0d1b29);touch-action:none;cursor:pointer;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.ft canvas:focus-visible{outline:2px solid var(--primary,#6cb0ff);outline-offset:2px}
.ft-bar{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem .75rem}
.ft-btn{font:inherit;font-size:.9375rem;font-weight:600;line-height:1.2;padding:.75rem 1.25rem;border:1px solid var(--edge,#d8d2c4);background:var(--surface,#1d3347);color:var(--ink,#f3ede2);box-shadow:2px 2px 0 var(--shadow,#04090f);cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.ft-btn:active{translate:2px 2px;box-shadow:none}
.ft-btn.ft-solid{background:var(--primary,#6cb0ff);color:var(--on-primary,#16141c)}
.ft-btn[disabled]{opacity:.5;cursor:default;box-shadow:none}
.ft-btn[hidden]{display:none}
.ft-score{margin:0;font-family:var(--mono,ui-monospace,monospace);font-size:.8125rem;color:var(--ink,#f3ede2);overflow-wrap:anywhere}
.ft-msg{margin:0;font-size:.9375rem;color:var(--muted,#a9bccf);min-block-size:2.9em}
`;

/** The ball, rim and player keep their own colour in both themes. */
const ORANGE = '#f08a3c';

interface Tokens { inset: string; surface: string; line: string; ink: string; muted: string; primary: string; onPrimary: string; accent: string; good: string; edge: string }

export function mountFreeThrow(host: HTMLElement): () => void {
  if (!document.getElementById(STYLE_ID)) {
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = CSS;
    document.head.appendChild(st);
  }
  host.textContent = '';
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const wrap = document.createElement('div');
  wrap.className = 'ft';
  const cv = document.createElement('canvas');
  cv.width = CW;
  cv.height = CHH;
  cv.tabIndex = 0;
  cv.setAttribute('role', 'application');
  cv.setAttribute('aria-label', 'Free-throw court. Hold Space or Enter to fill the power meter, release to shoot. The Shoot button does the same.');
  const bar = document.createElement('div');
  bar.className = 'ft-bar';
  const shootBtn = document.createElement('button');
  shootBtn.type = 'button';
  shootBtn.className = 'ft-btn ft-solid';
  shootBtn.textContent = 'Shoot';
  const againBtn = document.createElement('button');
  againBtn.type = 'button';
  againBtn.className = 'ft-btn ft-solid';
  againBtn.textContent = 'Play again';
  againBtn.hidden = true;
  const scoreEl = document.createElement('p');
  scoreEl.className = 'ft-score';
  const msg = document.createElement('p');
  msg.className = 'ft-msg';
  msg.setAttribute('aria-live', 'polite');
  bar.append(shootBtn, againBtn, scoreEl);
  wrap.append(cv, bar, msg);
  host.appendChild(wrap);
  const ctx = cv.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Theme colours come from the page's CSS tokens.
  let tk: Tokens;
  function readTokens(): void {
    const cs = getComputedStyle(wrap);
    const v = (n: string, d: string): string => cs.getPropertyValue(n).trim() || d;
    tk = {
      inset: v('--inset', '#0d1b29'), surface: v('--surface', '#1d3347'), line: v('--line', '#2b4359'), ink: v('--ink', '#f3ede2'),
      muted: v('--muted', '#a9bccf'), primary: v('--primary', '#6cb0ff'), onPrimary: v('--on-primary', '#16141c'),
      accent: v('--accent', '#7cc7e8'), good: v('--good', '#74c69d'), edge: v('--edge', '#d8d2c4'),
    };
  }
  readTokens();
  const themeWatch = new MutationObserver(() => { readTokens(); draw(); });
  themeWatch.observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  // --- State ---
  type Phase = 'idle' | 'charge' | 'fly' | 'rest' | 'over';
  let phase: Phase = 'idle';
  let shots = 0;
  let made = 0;
  let streak = 0;
  let bestStreak = 0;
  let results: boolean[] = [];
  let power = 0;
  let chargeStart = 0;
  let lastPower: number | null = null;
  let shot: Shot | null = null;
  let flyT = 0;
  let restT = 0;
  let netT = 0;
  let best = 0;
  try { best = Number(localStorage.getItem(BEST_KEY)) || 0; } catch { /* storage unavailable */ }
  let raf = 0;
  let last = 0;
  let owner: string | null = null; // which input started the charge
  let clickMode = false;
  let alive = true;

  function say(t: string): void { msg.textContent = t; }
  function showScore(): void {
    scoreEl.textContent = `Made ${made} | Shots ${shots} of ${ROUND} | Best streak ${bestStreak}${best ? ` | Best round ${best}` : ''}`;
  }

  // --- Drawing ---
  const rect = (x: number, y: number, w: number, h: number, c: string): void => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  function disc(cx: number, cy: number, r: number, c: string): void {
    ctx.fillStyle = c;
    const x = Math.round(cx);
    const y = Math.round(cy);
    for (let dy = -Math.floor(r); dy <= Math.floor(r); dy++) {
      const w = Math.floor(Math.sqrt(r * r - dy * dy + 0.25));
      ctx.fillRect(x - w, y + dy, 2 * w + 1, 1);
    }
  }
  function line(x0: number, y0: number, x1: number, y1: number, c: string, t = 2): void {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0)));
    ctx.fillStyle = c;
    for (let i = 0; i <= n; i++) ctx.fillRect(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), t, t);
  }
  function text(t: string, x: number, y: number, c: string): number {
    const p = pixelText(t);
    ctx.fillStyle = c;
    for (const [dx, dy] of p.dots) ctx.fillRect(x + dx, y + dy, 1, 1);
    return p.width;
  }
  function seam(cx: number, cy: number): void {
    rect(cx - 1, cy - 4, 1, 9, tk.onPrimary);
    rect(cx - 4, cy, 9, 1, tk.onPrimary);
  }

  function ballPos(): [number, number] {
    if (phase === 'fly' && shot) {
      const i = Math.min(shot.path.length - 1, Math.floor(flyT * 120));
      return shot.path[i]!;
    }
    if (phase === 'rest' && shot) return shot.path[shot.path.length - 1]!;
    return hand();
  }
  /** Where the hands are: low when idle, rising as the meter fills, and held there during the flight. */
  function hand(): [number, number] {
    const p = phase === 'charge' ? power : phase === 'fly' || phase === 'rest' ? lastPower ?? 0 : 0;
    return [RELEASE[0] - 6 + p * 6, RELEASE[1] + 14 - p * 14];
  }

  function draw(): void {
    rect(0, 0, CW, CHH, tk.inset);
    // Floor.
    rect(0, GROUND, CW, CHH - GROUND, tk.surface);
    rect(0, GROUND, CW, 1, tk.line);
    rect(30, GROUND + 3, 28, 2, tk.muted); // the spot to shoot from
    // Support pole and backboard.
    rect(CW - 8, BOARD_BOTTOM, 4, GROUND - BOARD_BOTTOM, tk.line);
    rect(BOARD_X + BOARD_W, 52, CW - 8 - BOARD_X - BOARD_W, 3, tk.line);
    rect(BOARD_X, BOARD_TOP, BOARD_W, BOARD_BOTTOM - BOARD_TOP, tk.edge);
    rect(BOARD_X + BOARD_W, BOARD_TOP, 4, BOARD_BOTTOM - BOARD_TOP, tk.surface);
    rect(BOARD_X + BOARD_W, BOARD_TOP, 4, 1, tk.edge);
    rect(BOARD_X + BOARD_W, BOARD_BOTTOM - 1, 4, 1, tk.edge);
    rect(BOARD_X - 1, RIM_Y - 14, 1, 14, ORANGE);
    // Rim and net.
    const sway = netT > 0 && !reduced.matches ? Math.round(Math.sin(netT * 30) * 1.5) : 0;
    for (let i = 0; i < 9; i++) {
      const l = RIM_FRONT + 2 + Math.floor(i / 2) + (i > 2 ? sway : 0);
      const r = RIM_BACK - 2 - Math.floor(i / 2) + (i > 2 ? sway : 0);
      for (let x = l + (i % 2); x <= r; x += 2) rect(x, RIM_Y + 2 + i, 1, 1, tk.muted);
    }
    rect(RIM_FRONT - 1, RIM_Y - 1, RIM_BACK - RIM_FRONT + 3, 3, ORANGE);
    // Player: a figure in an orange hoodie.
    const [bx, by] = ballPos();
    const sx = 47;
    const sy = 93;
    const [hx, hy] = hand();
    const lean = Math.round((1 - (hy - RELEASE[1]) / 14) * 2);
    rect(40, GROUND - 14, 4, 14, '#23405a');
    rect(46, GROUND - 14, 4, 14, '#23405a');
    rect(39, GROUND - 2, 6, 2, '#f4ecd8');
    rect(45, GROUND - 2, 7, 2, '#f4ecd8');
    rect(38 + lean, 90, 14, 16, ORANGE);
    rect(38 + lean, 90, 2, 16, '#b95a1e');
    rect(41 + lean, 100, 8, 4, '#b95a1e');
    rect(39 + lean, 76, 12, 14, ORANGE);
    rect(39 + lean, 76, 12, 2, '#ffa35c');
    rect(44 + lean, 80, 7, 8, '#22303e');
    rect(46 + lean, 82, 5, 6, '#f0c09a');
    rect(48 + lean, 83, 1, 1, '#22303e');
    line(sx + lean, sy, hx - 1, hy + 1, '#b95a1e', 3);
    line(sx + lean, sy - 1, hx - 1, hy, ORANGE, 2);
    // Ball.
    disc(bx, by, BALL_R, ORANGE);
    seam(Math.round(bx), Math.round(by));
    // Shot tracker.
    for (let i = 0; i < ROUND; i++) {
      const done = i < results.length;
      rect(6 + i * 9, 6, 7, 7, done ? (results[i] ? tk.good : tk.muted) : tk.line);
      if (!done) rect(7 + i * 9, 7, 5, 5, tk.inset);
      else if (!results[i]) rect(8 + i * 9, 8, 3, 3, tk.inset);
    }
    // Power meter.
    text('POWER', 6, 127, tk.muted);
    const mx = 40;
    const mw = CW - mx - 8;
    rect(mx, 124, mw, 11, tk.edge);
    rect(mx + 1, 125, mw - 2, 9, tk.inset);
    const fill = phase === 'charge' ? power : 0;
    rect(mx + 1, 125, Math.round((mw - 2) * fill), 9, tk.primary);
    for (let i = 1; i < 10; i++) rect(mx + Math.round((mw * i) / 10), 131, 1, 3, tk.line);
    if (lastPower !== null) {
      const tx = mx + 1 + Math.round((mw - 2) * lastPower);
      rect(tx, 121, 1, 3, tk.accent);
      rect(tx - 1, 120, 3, 1, tk.accent);
    }
    if (phase === 'over') {
      rect(52, 40, 136, 38, tk.edge);
      rect(53, 41, 134, 36, tk.surface);
      const w = pixelText('ROUND OVER').width;
      text('ROUND OVER', Math.round((CW - w) / 2), 50, tk.primary);
      const t = `${made} OF ${ROUND}`;
      text(t, Math.round((CW - pixelText(t).width) / 2), 62, tk.ink);
    }
  }

  // --- Game flow ---
  function startCharge(who: string): void {
    if (phase !== 'idle') return;
    phase = 'charge';
    owner = who;
    power = 0;
    chargeStart = performance.now();
    say('Meter filling. Release to shoot.');
    loop();
  }
  function release(who: string): void {
    if (phase !== 'charge' || owner !== who) return;
    owner = null;
    clickMode = false;
    if (power < 0.05) { phase = 'idle'; say('Hold a little longer to fill the meter, then release.'); draw(); return; }
    lastPower = power;
    shot = simulate(power);
    flyT = 0;
    phase = 'fly';
    say('');
    loop();
  }
  function cancelCharge(): void {
    if (phase === 'charge') { phase = 'idle'; owner = null; clickMode = false; say('Shot cancelled.'); draw(); }
  }
  function land(): void {
    const s = shot!;
    shots++;
    results.push(s.made);
    if (s.made) { made++; streak++; bestStreak = Math.max(bestStreak, streak); netT = 0.5; } else streak = 0;
    const so = `${made} of ${shots} made, streak ${streak}.`;
    if (s.made) say(`Made it. ${so}`);
    else say(`Missed, ${s.verdict === 'short' ? 'a little short' : s.verdict === 'long' ? 'a little long' : 'it rimmed out'}. ${so} The blue mark shows where you let go.`);
    showScore();
    if (shots >= ROUND) {
      phase = 'over';
      if (made > best) { best = made; try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* ignore */ } }
      showScore();
      say(`Round over. ${made} of ${ROUND} made, best streak ${bestStreak}.${made === best && made > 0 ? ' That is your best round.' : ` Your best round is ${best}.`}`);
      againBtn.hidden = false;
      shootBtn.disabled = true;
      if (host.contains(document.activeElement)) againBtn.focus();
    } else {
      phase = 'rest';
      restT = reduced.matches ? 0.3 : 0.6;
    }
    draw();
  }
  function reset(): void {
    shots = 0; made = 0; streak = 0; bestStreak = 0; results = []; lastPower = null; shot = null; phase = 'idle';
    againBtn.hidden = true;
    shootBtn.disabled = false;
    say('New round. Ten shots. Hold, then release.');
    showScore();
    draw();
    if (document.activeElement === againBtn || !host.contains(document.activeElement)) shootBtn.focus({ preventScroll: true });
  }

  function loop(): void {
    if (raf || !alive) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }
  function tick(now: number): void {
    raf = 0;
    if (!alive) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (netT > 0) netT = Math.max(0, netT - dt);
    if (phase === 'charge') {
      power = Math.min(1, (now - chargeStart) / 1000 / FILL_TIME);
    } else if (phase === 'fly' && shot) {
      flyT += dt * (reduced.matches ? 4 : 1.4);
      if (flyT * 120 >= shot.path.length - 1) { flyT = (shot.path.length - 1) / 120; land(); }
    } else if (phase === 'rest') {
      restT -= dt;
      if (restT <= 0) { phase = 'idle'; shot = null; }
    }
    draw();
    if (phase === 'charge' || phase === 'fly' || phase === 'rest' || netT > 0) raf = requestAnimationFrame(tick);
  }

  // --- Input ---
  const prevent = (e: Event): void => e.preventDefault();
  let pointerId: number | null = null;
  function pdown(e: PointerEvent, who: string, el: HTMLElement): void {
    if (e.button !== 0 || pointerId !== null) return;
    if (phase === 'charge' && clickMode) return;
    if (phase !== 'idle') return;
    pointerId = e.pointerId;
    try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    startCharge(who);
  }
  function pup(e: PointerEvent, who: string): void {
    if (e.pointerId !== pointerId) return;
    pointerId = null;
    release(who);
  }
  cv.addEventListener('pointerdown', (e) => { pdown(e, 'pointer', cv); cv.focus({ preventScroll: true }); });
  cv.addEventListener('pointerup', (e) => pup(e, 'pointer'));
  cv.addEventListener('pointercancel', (e) => pup(e, 'pointer'));
  shootBtn.addEventListener('pointerdown', (e) => pdown(e, 'pointer', shootBtn));
  shootBtn.addEventListener('pointerup', (e) => pup(e, 'pointer'));
  shootBtn.addEventListener('pointercancel', (e) => pup(e, 'pointer'));
  cv.addEventListener('contextmenu', prevent);
  shootBtn.addEventListener('contextmenu', prevent);

  const isAct = (e: KeyboardEvent): boolean => e.key === ' ' || e.key === 'Enter' || e.key === 'Spacebar';
  const keys = (el: HTMLElement): void => {
    el.addEventListener('keydown', (ev) => {
      const e = ev as KeyboardEvent;
      if (!isAct(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      if (!e.repeat) startCharge('key');
    });
    el.addEventListener('keyup', (ev) => {
      const e = ev as KeyboardEvent;
      if (!isAct(e)) return;
      e.preventDefault();
      release('key');
    });
    el.addEventListener('blur', () => { if (owner === 'key') cancelCharge(); });
  };
  keys(cv);
  keys(shootBtn);
  // A plain click (assistive technology, no press and hold): first click fills the meter, the next one shoots.
  shootBtn.addEventListener('click', (e) => {
    if (e.detail !== 0 || shootBtn.disabled) return;
    if (phase === 'idle') { clickMode = true; startCharge('click'); say('Meter filling. Activate Shoot again to release.'); }
    else if (phase === 'charge' && clickMode) release('click');
  });
  againBtn.addEventListener('click', reset);

  const onVis = (): void => { if (document.hidden) cancelCharge(); };
  document.addEventListener('visibilitychange', onVis);

  showScore();
  say(`Ten shots. Press and hold to fill the meter, release to shoot. ${best ? `Your best round is ${best}.` : ''}`);
  draw();

  return () => {
    alive = false;
    cancelAnimationFrame(raf);
    themeWatch.disconnect();
    document.removeEventListener('visibilitychange', onVis);
    wrap.remove();
    host.textContent = '';
  };
}
