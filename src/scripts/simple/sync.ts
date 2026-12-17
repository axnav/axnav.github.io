import { must, prefersReducedMotion, setText } from './dom';
import {
  branchPoints,
  capsulesAt,
  cumulative,
  makeLayout,
  pointFromEnd,
  screenAngle,
  sizesFor,
  steppedTau,
  toScreen,
  type Layout,
  type Pt,
  type Sizes,
} from './pipes';
import { IMPORT_BLOCKS, IMPORT_BLOCK_MS, plan, seconds } from './syncModel';

const NS = 'http://www.w3.org/2000/svg';
const MORPH_MS = 400;
const HOP_MS = 300;

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, cls = ''): SVGElementTagNameMap[K] {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  if (cls) el.setAttribute('class', cls);
  return el;
}

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

export function initSync(root: HTMLElement): void {
  const ui = must<HTMLElement>(root, '.demo-ui');
  const stage = must<HTMLElement>(root, '[data-role="stage"]');
  const ownBox = must<HTMLInputElement>(root, '[data-role="own"]');
  const send = must<HTMLButtonElement>(root, '[data-role="send"]');
  const pauseBtn = must<HTMLButtonElement>(root, '[data-role="pause"]');
  const status = must<HTMLElement>(root, '[data-role="status"]');
  const outShared = must<HTMLElement>(root, '[data-role="result-shared"]');
  const outOwn = must<HTMLElement>(root, '[data-role="result-own"]');

  let reduced = prefersReducedMotion();
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => {
    reduced = e.matches;
    dirty = true;
  });

  let layout: Layout | null = null;
  let sz: Sizes | null = null;
  let svg: SVGSVGElement | null = null;
  let capLayer: SVGGElement | null = null;
  let pipeChat: SVGPathElement | null = null;
  let pipeImp: SVGPathElement | null = null;
  let replyEl: SVGTextElement | null = null;
  const pool = new Map<string, SVGGElement>();

  let ownTarget = false;
  let m = 0;
  let mFrom = 0;
  let mStart = 0;
  let lastM = -1;
  let tau = 0;
  let chatSent = false;
  let chatDone = false;
  let replyMs: number | null = null;
  let paused = false;
  let visible = false;
  let dirty = true;
  let hop0 = 0;
  let hopStart = 0;
  let raf = 0;
  let last = 0;
  let ptsC: Pt[] = [];
  let ptsI: Pt[] = [];
  let cumC: number[] = [];
  let cumI: number[] = [];

  const results: { shared: number | null; own: number | null } = { shared: null, own: null };

  function showResults(): void {
    setText(outShared, results.shared === null ? '–' : `${seconds(results.shared)} s`);
    setText(outOwn, results.own === null ? '–' : `${seconds(results.own)} s`);
  }

  function pathOf(l: Layout, pts: Pt[]): string {
    return pts
      .map((p, i) => {
        const s = toScreen(l, p.u, p.v);
        return `${i === 0 ? 'M' : 'L'}${s.x.toFixed(1)} ${s.y.toFixed(1)}`;
      })
      .join(' ');
  }

  function build(w: number, h: number): void {
    layout = makeLayout(w, h);
    sz = sizesFor(layout);
    const l = layout;
    stage.replaceChildren();
    pool.clear();
    svg = svgEl('svg', { width: w, height: h, viewBox: `0 0 ${w} ${h}`, 'aria-hidden': 'true', focusable: 'false' }, 'pipes');
    pipeChat = svgEl('path', { 'stroke-width': l.thick }, 'pipe');
    pipeImp = svgEl('path', { 'stroke-width': l.thick }, 'pipe');
    capLayer = svgEl('g');

    const slabTop = Math.min(l.vc, l.vi) - l.thick / 2 - 12;
    const slabBottom = Math.max(l.vc, l.vi) + l.thick / 2 + 12;
    const slab = l.vertical
      ? svgEl('rect', { x: 0, y: l.u1, width: w, height: l.slab }, 'slab')
      : svgEl('rect', { x: l.u1, y: slabTop, width: l.slab, height: slabBottom - slabTop }, 'slab');
    const gh = l.vertical
      ? svgEl('text', { x: 16, y: l.u1 + l.slab / 2 + 6 }, 'slab-text')
      : svgEl('text', { x: l.u1 + 16, y: l.vg + 6 }, 'slab-text');
    gh.textContent = 'GitHub';

    // Line the labels up with the page content below the picture.
    const gutter = (): number => {
      const controls = root.querySelector<HTMLElement>('.picture-controls');
      if (!controls) return 16;
      const inset = controls.getBoundingClientRect().left - stage.getBoundingClientRect().left;
      return inset + parseFloat(getComputedStyle(controls).paddingInlineStart);
    };
    const label = (text: string, v: number): SVGTextElement => {
      const t = l.vertical
        ? svgEl('text', { x: v, y: l.u0 - 12, 'text-anchor': 'middle' }, 'source-text')
        : svgEl('text', { x: gutter(), y: v - l.thick / 2 - 12 }, 'source-text');
      t.textContent = text;
      return t;
    };
    replyEl = svgEl('text', {}, 'reply-text');
    svg.append(pipeImp, pipeChat, capLayer, slab, gh, label('Chat', l.vc), label('Import', l.vi), replyEl);
    stage.append(svg);
    lastM = -1;
    dirty = true;
  }

  function capsuleEl(kind: 'import' | 'chat'): SVGGElement {
    const g = svgEl('g');
    g.append(svgEl('rect', {}, kind === 'chat' ? 'cap cap-chat' : 'cap cap-import'));
    if (kind === 'chat') {
      const t = svgEl('text', { 'text-anchor': 'middle' }, 'cap-text');
      t.textContent = 'Chat';
      g.append(t);
    }
    return g;
  }

  function effectiveTau(): number {
    if (!reduced) return tau;
    return chatSent ? steppedTau(tau, plan(ownTarget).chat.end) : 0;
  }

  function draw(now: number): void {
    if (!layout || !sz || !capLayer || !pipeChat || !pipeImp || !replyEl) return;
    const l = layout;

    if (m !== lastM) {
      ptsC = branchPoints(l, 'chat', m);
      ptsI = branchPoints(l, 'import', m);
      cumC = cumulative(ptsC);
      cumI = cumulative(ptsI);
      pipeChat.setAttribute('d', pathOf(l, ptsC));
      pipeImp.setAttribute('d', pathOf(l, ptsI));
      lastM = m;
    }

    const lenC = cumC[cumC.length - 1] ?? 0;
    const lenI = cumI[cumI.length - 1] ?? 0;
    const caps = capsulesAt({ own: ownTarget, tau: effectiveTau(), chatSent, lenChat: lenC, lenImp: lenI, sz });
    const hop = reduced ? 0 : hop0 * clamp01(1 - (now - hopStart) / HOP_MS);

    const used = new Set<string>();
    for (const c of caps) {
      const d = c.kind === 'import' ? c.d - hop : c.d;
      const pts = c.branch === 'chat' ? ptsC : ptsI;
      const cum = c.branch === 'chat' ? cumC : cumI;
      const total = c.branch === 'chat' ? lenC : lenI;
      if (d + c.len / 2 > total) continue; // not in the pipe yet
      const spot = pointFromEnd(pts, cum, d + c.len / 2);
      const p = toScreen(l, spot.u, spot.v);
      const thick = c.kind === 'chat' ? sz.chatThick : sz.impThick;
      used.add(c.id);
      let g = pool.get(c.id);
      if (!g) {
        g = capsuleEl(c.kind);
        pool.set(c.id, g);
        capLayer.append(g);
      }
      g.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
      const rect = g.firstElementChild as SVGRectElement;
      rect.setAttribute('x', String(-c.len / 2));
      rect.setAttribute('y', String(-thick / 2));
      rect.setAttribute('width', String(c.len));
      rect.setAttribute('height', String(thick));
      rect.setAttribute('rx', String(thick / 2));
      rect.setAttribute('transform', `rotate(${screenAngle(l, spot.du, spot.dv).toFixed(1)})`);
      const text = g.querySelector('text');
      if (text) {
        text.setAttribute('y', String(sz.chatThick * 0.17));
      }
    }
    for (const [id, g] of pool) {
      if (!used.has(id)) {
        g.remove();
        pool.delete(id);
      }
    }

    if (replyMs !== null) {
      replyEl.textContent = `Reply after ${seconds(replyMs)} s`;
      if (l.vertical) {
        replyEl.setAttribute('x', String(l.w - 16));
        replyEl.setAttribute('y', String(l.u1 + l.slab / 2 + 5));
        replyEl.setAttribute('class', 'reply-text reply-slab');
      } else {
        const endV = ptsC[ptsC.length - 1]?.v ?? l.vc;
        replyEl.setAttribute('x', String(l.u1 - 12));
        replyEl.setAttribute('y', String(endV - l.thick / 2 - 12));
        replyEl.setAttribute('class', 'reply-text');
      }
    } else {
      replyEl.textContent = '';
    }
  }

  function rebase(now: number, withChat: boolean): void {
    if (!reduced && sz) {
      const phase = (tau % IMPORT_BLOCK_MS) / IMPORT_BLOCK_MS;
      hop0 = (sz.imp + sz.gap) * phase;
      hopStart = now;
    } else {
      hop0 = 0;
    }
    tau = 0;
    chatSent = withChat;
    chatDone = false;
    replyMs = null;
    dirty = true;
  }

  function checkChat(): void {
    if (!chatSent || chatDone) return;
    const end = plan(ownTarget).chat.end;
    if (tau < end) return;
    chatDone = true;
    replyMs = end;
    if (reduced) tau = end;
    if (ownTarget) results.own = end;
    else results.shared = end;
    showResults();
    setText(
      status,
      ownTarget
        ? `Reply after ${seconds(end)} s. Chat went straight through. The import is still running.`
        : `Reply after ${seconds(end)} s. Chat waited behind ${IMPORT_BLOCKS} import requests. Switch on the separate connection and send again.`,
    );
  }

  function frame(now: number): void {
    raf = 0;
    const dt = Math.min(now - last, 80);
    last = now;
    const active = chatSent && !chatDone;
    const target = ownTarget ? 1 : 0;
    const morphing = m !== target;
    if (morphing) {
      m = reduced ? target : mFrom + (target - mFrom) * smooth(clamp01((now - mStart) / MORPH_MS));
    }
    const advancing = !paused && (!reduced || active);
    if (advancing) {
      tau += dt;
      checkChat();
    }
    if (advancing || morphing || dirty || now - hopStart < HOP_MS) {
      draw(now);
      dirty = false;
    }
    schedule();
  }

  const smooth = (x: number): number => x * x * (3 - 2 * x);

  function schedule(): void {
    if (raf || !visible || document.hidden || !layout) return;
    if (last === 0) last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function wake(): void {
    last = performance.now();
    schedule();
  }

  function sendChat(): void {
    const now = performance.now();
    if (paused) setPaused(false);
    rebase(now, true);
    setText(
      status,
      ownTarget
        ? 'Chat message sent on its own connection.'
        : `Chat message sent. It is queued behind ${IMPORT_BLOCKS} import requests.`,
    );
    wake();
  }

  function setPaused(value: boolean): void {
    paused = value;
    pauseBtn.textContent = paused ? 'Play' : 'Pause';
    dirty = true;
    wake();
  }

  ownBox.addEventListener('change', () => {
    const now = performance.now();
    ownTarget = ownBox.checked;
    mFrom = m;
    mStart = now;
    rebase(now, false);
    setText(
      status,
      ownTarget ? 'The import now has its own connection. Send a chat message.' : 'The import is back on the shared connection. Send a chat message.',
    );
    wake();
  });
  send.addEventListener('click', sendChat);
  pauseBtn.addEventListener('click', () => setPaused(!paused));

  new ResizeObserver((entries) => {
    const r = entries[0]?.contentRect;
    if (!r || r.width < 1 || r.height < 1) return;
    if (layout && Math.round(r.width) === layout.w && Math.round(r.height) === layout.h) return;
    build(Math.round(r.width), Math.round(r.height));
    wake();
  }).observe(stage);

  new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    if (visible) wake();
  }).observe(stage);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) wake();
  });

  showResults();
  ui.hidden = false;
  if (!reduced) {
    chatSent = true;
    setText(status, `A chat message is crossing a busy connection. It is queued behind ${IMPORT_BLOCKS} import requests.`);
  } else {
    setText(status, 'Send a chat message to see how long it waits.');
  }
}
