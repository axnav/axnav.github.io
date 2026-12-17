// Pure geometry and capsule positions for the pipe diagram. No DOM here.
// Coordinates are (u, v): u runs along the flow (source to GitHub), v across it.
// A layout maps them to the screen: left to right on wide screens, top to bottom on phones.

import { CHAT_MS, IMPORT_BLOCKS, IMPORT_BLOCK_MS } from './syncModel';

export interface Pt {
  u: number;
  v: number;
}

export interface Layout {
  vertical: boolean;
  w: number;
  h: number;
  /** Pipe thickness. */
  thick: number;
  u0: number;
  u1: number;
  ua: number;
  ub: number;
  vc: number;
  vi: number;
  vg: number;
  /** Size of the GitHub block along the flow. */
  slab: number;
}

export interface Sizes {
  imp: number;
  gap: number;
  chat: number;
  impThick: number;
  chatThick: number;
}

export type Branch = 'chat' | 'import';

export interface Capsule {
  id: string;
  kind: 'import' | 'chat';
  branch: Branch;
  /** Distance from the capsule's nose to the GitHub end. Negative means it is going in. */
  d: number;
  len: number;
}

export const FLIGHT_MS = 600;
const POINTS = 56;

const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));

export function makeLayout(w: number, h: number): Layout {
  const vertical = w < 600;
  const thick = vertical ? 48 : w < 900 ? 36 : 44;
  const along = vertical ? h : w;
  const across = vertical ? w : h;
  const slab = vertical ? 44 : w < 900 ? 104 : 136;
  const u0 = vertical ? 40 : 0;
  const u1 = along - slab;
  const len = u1 - u0;
  return {
    vertical,
    w,
    h,
    thick,
    u0,
    u1,
    ua: u0 + len * (vertical ? 0.2 : 0.22),
    ub: u0 + len * (vertical ? 0.55 : 0.5),
    vc: across * (vertical ? 0.27 : 0.3),
    vi: across * (vertical ? 0.73 : 0.7),
    vg: across / 2,
    slab,
  };
}

export function sizesFor(l: Layout): Sizes {
  const imp = clamp((l.u1 - l.u0) / 15, 14, 40);
  return { imp, gap: imp * 0.45, chat: imp * 1.9, impThick: l.thick * 0.6, chatThick: l.thick * 0.82 };
}

/** Points along one branch. own is 0 for the shared shape and 1 for the separate straight pipe. */
export function branchPoints(l: Layout, which: Branch, own: number): Pt[] {
  const start = which === 'chat' ? l.vc : l.vi;
  const pts: Pt[] = [];
  for (let k = 0; k < POINTS; k++) {
    const u = l.u0 + ((l.u1 - l.u0) * k) / (POINTS - 1);
    const s = clamp((u - l.ua) / (l.ub - l.ua), 0, 1);
    const smooth = s * s * (3 - 2 * s);
    const shared = start + (l.vg - start) * smooth;
    pts.push({ u, v: shared + (start - shared) * own });
  }
  return pts;
}

export function cumulative(pts: Pt[]): number[] {
  const out = [0];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1] as Pt;
    const b = pts[i] as Pt;
    out.push((out[i - 1] ?? 0) + Math.hypot(b.u - a.u, b.v - a.v));
  }
  return out;
}

export interface Spot {
  u: number;
  v: number;
  du: number;
  dv: number;
}

/** The point d units back from the GitHub end of a branch. Beyond either end it carries straight on. */
export function pointFromEnd(pts: Pt[], cum: number[], d: number): Spot {
  const total = cum[cum.length - 1] ?? 0;
  const s = total - d;
  const last = pts[pts.length - 1] as Pt;
  const first = pts[0] as Pt;
  const prev = pts[pts.length - 2] as Pt;
  const second = pts[1] as Pt;
  const unit = (a: Pt, b: Pt): [number, number] => {
    const n = Math.hypot(b.u - a.u, b.v - a.v) || 1;
    return [(b.u - a.u) / n, (b.v - a.v) / n];
  };
  if (s >= total) {
    const [du, dv] = unit(prev, last);
    return { u: last.u + du * (s - total), v: last.v + dv * (s - total), du, dv };
  }
  if (s <= 0) {
    const [du, dv] = unit(first, second);
    return { u: first.u + du * s, v: first.v + dv * s, du, dv };
  }
  let i = 1;
  while (i < cum.length - 1 && (cum[i] ?? 0) < s) i++;
  const a = pts[i - 1] as Pt;
  const b = pts[i] as Pt;
  const c0 = cum[i - 1] ?? 0;
  const c1 = cum[i] ?? 0;
  const f = c1 > c0 ? (s - c0) / (c1 - c0) : 0;
  const [du, dv] = unit(a, b);
  return { u: a.u + (b.u - a.u) * f, v: a.v + (b.v - a.v) * f, du, dv };
}

export function toScreen(l: Layout, u: number, v: number): { x: number; y: number } {
  return l.vertical ? { x: v, y: u } : { x: u, y: v };
}

/** Screen angle in degrees for a direction given in (u, v). */
export function screenAngle(l: Layout, du: number, dv: number): number {
  const rad = l.vertical ? Math.atan2(du, dv) : Math.atan2(dv, du);
  return (rad * 180) / Math.PI;
}

export interface CapsuleInput {
  own: boolean;
  /** Simulated milliseconds since the last restart. */
  tau: number;
  chatSent: boolean;
  lenChat: number;
  lenImp: number;
  sz: Sizes;
}

/**
 * Where every capsule is at time tau.
 * Import requests are served one after another, one slot each (syncModel timings).
 * On a shared connection a chat message joins the back of the queue behind 8 imports.
 * With its own connection it goes straight through in CHAT_MS.
 */
export function capsulesAt(inp: CapsuleInput): Capsule[] {
  const { own, tau, sz } = inp;
  const out: Capsule[] = [];
  const Q = IMPORT_BLOCKS;
  const inQueue = inp.chatSent && !own;
  const isChat = (n: number): boolean => inQueue && n === Q;
  const startOf = (n: number): number =>
    !inQueue || n <= Q ? n * IMPORT_BLOCK_MS : Q * IMPORT_BLOCK_MS + CHAT_MS + (n - Q - 1) * IMPORT_BLOCK_MS;
  const durOf = (n: number): number => (isChat(n) ? CHAT_MS : IMPORT_BLOCK_MS);
  const lenOf = (n: number): number => (isChat(n) ? sz.chat : sz.imp);
  // How far an item travels while it is being served: the room left by the one ahead.
  const stepOf = (n: number): number => (n === 0 ? sz.imp : lenOf(n - 1)) + sz.gap;

  const first = Math.max(0, Math.floor(tau / IMPORT_BLOCK_MS) - 4);
  let head = first;
  while (startOf(head) + durOf(head) <= tau) head++;

  // Items already served keep moving into GitHub until they are out of sight.
  for (let n = first; n < head; n++) {
    const end = startOf(n) + durOf(n);
    const d = -(tau - end) * (stepOf(n) / durOf(n));
    if (d + lenOf(n) > 0) {
      out.push({ id: isChat(n) ? 'chat' : `i${n}`, kind: isChat(n) ? 'chat' : 'import', branch: isChat(n) ? 'chat' : 'import', d, len: lenOf(n) });
    }
  }

  let prevD = 0;
  let prevLen = 0;
  for (let n = head, count = 0; count < 40; n++, count++) {
    // Items past the first 8 are released into the pipe as the queue shortens.
    const release = n < Q ? null : isChat(n) ? 0 : startOf(n - Q);
    if (release !== null && tau < release) break;
    let d: number;
    if (n === head) {
      const prog = clamp((tau - startOf(n)) / durOf(n), 0, 1);
      d = stepOf(n) * (1 - prog);
    } else {
      d = prevD + prevLen + sz.gap;
    }
    const branch: Branch = isChat(n) ? 'chat' : 'import';
    if (release !== null) {
      const lb = branch === 'chat' ? inp.lenChat : inp.lenImp;
      d = Math.max(d, lb - (lb / FLIGHT_MS) * (tau - release));
    }
    out.push({ id: isChat(n) ? 'chat' : `i${n}`, kind: isChat(n) ? 'chat' : 'import', branch, d, len: lenOf(n) });
    prevD = d;
    prevLen = lenOf(n);
  }

  if (inp.chatSent && own) {
    const d = inp.lenChat * (1 - tau / CHAT_MS);
    if (d + sz.chat > 0) out.push({ id: 'chat', kind: 'chat', branch: 'chat', d, len: sz.chat });
  }
  return out;
}

/** Time rounded down to one of a few steps, for people who prefer reduced motion. */
export function steppedTau(tau: number, total: number, steps = 6): number {
  const step = total / steps;
  return Math.min(total, Math.floor(tau / step) * step);
}
