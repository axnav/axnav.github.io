import { must, prefersReducedMotion, setText } from './dom';
import { AWAY, HOME, MAX_SEED, STEPS_PER_PERIOD, leadSeries, parseSeed, periodLabel, playGame, sameGame, scoreLine, type Game } from './game';

const NS = 'http://www.w3.org/2000/svg';
const MAX_HISTORY = 5;

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, cls = ''): SVGElementTagNameMap[K] {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  if (cls) el.setAttribute('class', cls);
  return el;
}

export function initSeed(root: HTMLElement): void {
  const ui = must<HTMLElement>(root, '.demo-ui');
  const form = must<HTMLFormElement>(root, 'form');
  const input = must<HTMLInputElement>(root, '[data-role="seed"]');
  const error = must<HTMLElement>(root, '[data-role="error"]');
  const newSeed = must<HTMLButtonElement>(root, '[data-role="new"]');
  const replay = must<HTMLButtonElement>(root, '[data-role="replay"]');
  const status = must<HTMLElement>(root, '[data-role="status"]');
  const table = must<HTMLTableElement>(root, 'table');
  const historyBox = must<HTMLElement>(root, '[data-role="history"]');
  const chart = must<HTMLElement>(root, '[data-role="chart"]');
  const scoreHome = must<HTMLElement>(root, '[data-role="score-home"]');
  const scoreAway = must<HTMLElement>(root, '[data-role="score-away"]');
  const teamHome = must<HTMLElement>(root, '[data-role="team-home"]');
  const teamAway = must<HTMLElement>(root, '[data-role="team-away"]');

  // Most recent first, one entry per seed.
  const played: Game[] = [];
  // The last game stored for each seed, compared with the new one when it is played again.
  const lastBySeed = new Map<number, Game>();
  let current: Game | null = null;
  let earlier: Game | null = null;
  let animateNext = false;

  function cell(tag: 'th' | 'td', text: string, scope?: string): HTMLTableCellElement {
    const c = document.createElement(tag);
    c.textContent = text;
    if (scope) c.scope = scope;
    return c;
  }

  function renderBoard(g: Game): void {
    setText(scoreHome, String(g.homeTotal));
    setText(scoreAway, String(g.awayTotal));
    teamHome.classList.toggle('is-loser', g.homeTotal < g.awayTotal);
    teamAway.classList.toggle('is-loser', g.awayTotal < g.homeTotal);
  }

  function renderTable(g: Game): void {
    table.replaceChildren();
    const caption = document.createElement('caption');
    caption.textContent = `Box score, seed ${g.seed}`;
    const head = document.createElement('thead');
    const hr = document.createElement('tr');
    hr.append(cell('th', 'Team', 'col'));
    g.home.forEach((_, i) => hr.append(cell('th', periodLabel(i), 'col')));
    hr.append(cell('th', 'Total', 'col'));
    head.append(hr);
    const body = document.createElement('tbody');
    for (const [name, periods, total] of [
      [HOME, g.home, g.homeTotal],
      [AWAY, g.away, g.awayTotal],
    ] as const) {
      const tr = document.createElement('tr');
      tr.append(cell('th', name, 'row'));
      periods.forEach((p) => tr.append(cell('td', String(p))));
      tr.append(cell('td', String(total)));
      body.append(tr);
    }
    table.append(caption, head, body);
  }

  function renderHistory(): void {
    historyBox.replaceChildren();
    const ul = document.createElement('ul');
    ul.className = 'history-list';
    for (const g of played) {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = `${g.seed}: ${g.homeTotal} to ${g.awayTotal}`;
      b.setAttribute('aria-label', `Replay seed ${g.seed}. ${scoreLine(g)}`);
      b.addEventListener('click', () => play(g.seed));
      li.append(b);
      ul.append(li);
    }
    historyBox.append(ul);
  }

  function linePath(g: Game, x0: number, x1: number, yz: number, scale: number): string {
    const lead = leadSeries(g);
    const n = lead.length - 1;
    let d = `M${x0} ${yz}`;
    for (let k = 1; k <= n; k++) {
      const x = x0 + ((x1 - x0) * k) / n;
      d += ` H${x.toFixed(1)} V${(yz - (lead[k] ?? 0) * scale).toFixed(1)}`;
    }
    return d;
  }

  function drawChart(): void {
    if (!current) return;
    const w = Math.round(chart.clientWidth);
    if (w < 40) return;
    const g = current;
    const compact = w < 600;
    const h = compact ? 200 : 240;
    const gutter = compact ? 96 : 120;
    const x0 = gutter;
    const x1 = w - 8;
    const yz = h / 2;
    const lead = leadSeries(g);
    const reach = Math.max(10, ...lead.map((v) => Math.abs(v)), ...(earlier ? leadSeries(earlier).map((v) => Math.abs(v)) : [0]));
    const scale = (h / 2 - 34) / reach;
    const periods = g.home.length;
    const n = periods * STEPS_PER_PERIOD;

    const svg = svgEl('svg', { width: w, height: h, viewBox: `0 0 ${w} ${h}`, role: 'img' }, 'lead-chart');
    const maxHome = Math.max(...lead);
    const maxAway = -Math.min(...lead);
    svg.setAttribute(
      'aria-label',
      `Lead through the game, seed ${g.seed}. ${HOME} led by up to ${Math.max(0, maxHome)}, ${AWAY} by up to ${Math.max(0, maxAway)}. Final: ${scoreLine(g)}.`,
    );

    for (let p = 0; p < periods; p++) {
      const xa = x0 + ((x1 - x0) * p * STEPS_PER_PERIOD) / n;
      const xb = x0 + ((x1 - x0) * (p + 1) * STEPS_PER_PERIOD) / n;
      if (p > 0) svg.append(svgEl('line', { x1: xa, x2: xa, y1: 28, y2: h - 26 }, 'gridline'));
      const t = svgEl('text', { x: (xa + xb) / 2, y: h - 6, 'text-anchor': 'middle' }, 'axis-text');
      t.textContent = periodLabel(p);
      svg.append(t);
    }
    svg.append(svgEl('line', { x1: x0, x2: x1, y1: yz, y2: yz }, 'zero'));

    const label = (lines: string[], y: number): SVGTextElement => {
      const t = svgEl('text', { x: 0, y }, 'axis-text axis-strong');
      lines.forEach((line, i) => {
        const s = svgEl('tspan', { x: 16, dy: i === 0 ? 0 : 18 });
        s.textContent = line;
        t.append(s);
      });
      return t;
    };
    svg.append(label([HOME, 'ahead'], 38), label([AWAY, 'ahead'], h - 60));
    const zero = svgEl('text', { x: gutter - 10, y: yz + 5, 'text-anchor': 'end' }, 'axis-text');
    zero.textContent = 'Level';
    svg.append(zero);

    if (earlier) {
      svg.append(svgEl('path', { d: linePath(earlier, x0, x1, yz, scale), fill: 'none' }, 'line-earlier'));
    }
    const line = svgEl('path', { d: linePath(g, x0, x1, yz, scale), fill: 'none', pathLength: 1 }, 'line-now');
    const animate = animateNext && !prefersReducedMotion();
    if (animate) line.style.strokeDashoffset = '1';
    svg.append(line);
    chart.replaceChildren(svg);
    if (animate) {
      void line.getBoundingClientRect();
      requestAnimationFrame(() => {
        line.classList.add('is-drawing');
        line.style.strokeDashoffset = '0';
      });
    }
    animateNext = false;
  }

  function play(seed: number, quiet = false): void {
    const game = playGame(seed);
    const before = lastBySeed.get(seed) ?? null;
    const same = before ? sameGame(before, game) : false;
    lastBySeed.set(seed, game);
    earlier = before;
    current = game;
    const at = played.findIndex((g) => g.seed === seed);
    if (at >= 0) played.splice(at, 1);
    played.unshift(game);
    if (played.length > MAX_HISTORY) played.length = MAX_HISTORY;
    input.value = String(seed);
    replay.textContent = `Replay seed ${seed}`;
    setError('');
    renderBoard(game);
    renderTable(game);
    renderHistory();
    animateNext = true;
    drawChart();
    const ot = game.home.length > 4 ? ' It went to overtime.' : '';
    const again = before ? (same ? ' Same seed, same game.' : ' This time the game was different.') : '';
    // Clear first so an identical message is announced again.
    status.textContent = '';
    if (quiet) return;
    window.setTimeout(() => setText(status, `Played seed ${seed}. ${scoreLine(game)}.${ot}${again}`), 30);
  }

  function setError(message: string): void {
    setText(error, message);
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const seed = parseSeed(input.value);
    if (seed === null) {
      const message = `Seed must be a whole number from 0 to ${MAX_SEED}.`;
      setError(message);
      status.textContent = '';
      window.setTimeout(() => setText(status, message), 30);
      return;
    }
    play(seed);
  });

  newSeed.addEventListener('click', () => {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    play((buf[0] ?? 0) % (MAX_SEED + 1));
  });

  replay.addEventListener('click', () => {
    if (current) play(current.seed);
  });

  new ResizeObserver(() => drawChart()).observe(chart);

  ui.hidden = false;
  play(12, true);
}
