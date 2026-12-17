// Pure game logic for the seed demo: the same seed always gives the same game.

export const HOME = 'Harbor City';
export const AWAY = 'Northside';
export const MAX_SEED = 999999;

/** A small seeded random number generator (mulberry32). Returns numbers from 0 up to 1. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Game {
  seed: number;
  home: number[];
  away: number[];
  homeTotal: number;
  awayTotal: number;
  /** Points scored in each twelfth of every period, so the score can be followed through the game. */
  homeSteps: number[];
  awaySteps: number[];
}

export const STEPS_PER_PERIOD = 12;

/** Spread a period's points over 12 chunks. The chunks always add up to the total. */
function splitPoints(total: number, rand: () => number): number[] {
  const chunks = new Array<number>(STEPS_PER_PERIOD).fill(0);
  for (let k = 0; k < total; k++) {
    const i = Math.floor(rand() * STEPS_PER_PERIOD);
    chunks[i] = (chunks[i] ?? 0) + 1;
  }
  return chunks;
}

function sum(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0);
}

export function playGame(seed: number): Game {
  const rand = mulberry32(seed);
  const between = (lo: number, hi: number): number => lo + Math.floor(rand() * (hi - lo + 1));
  const home: number[] = [];
  const away: number[] = [];
  for (let q = 0; q < 4; q++) {
    home.push(between(18, 34));
    away.push(between(18, 34));
  }
  // Overtime periods are shorter. A tie goes to another one.
  while (sum(home) === sum(away)) {
    home.push(between(6, 14));
    away.push(between(6, 14));
  }
  // The play-by-play draws after every period total, so the totals do not change.
  const homeSteps = home.flatMap((p) => splitPoints(p, rand));
  const awaySteps = away.flatMap((p) => splitPoints(p, rand));
  return { seed, home, away, homeTotal: sum(home), awayTotal: sum(away), homeSteps, awaySteps };
}

/** The lead (Harbor City minus Northside) after each step, starting at 0. */
export function leadSeries(g: Game): number[] {
  const out = [0];
  let lead = 0;
  g.homeSteps.forEach((h, i) => {
    lead += h - (g.awaySteps[i] ?? 0);
    out.push(lead);
  });
  return out;
}

export function sameGame(a: Game, b: Game): boolean {
  return a.home.join(',') === b.home.join(',') && a.away.join(',') === b.away.join(',');
}

export function periodLabel(i: number): string {
  return i < 4 ? `Q${i + 1}` : i === 4 ? 'OT' : `OT${i - 3}`;
}

/** A whole number from 0 to MAX_SEED, or null. */
export function parseSeed(text: string): number | null {
  const t = text.trim();
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  return n <= MAX_SEED ? n : null;
}

export function scoreLine(g: Game): string {
  return `${HOME} ${g.homeTotal}, ${AWAY} ${g.awayTotal}`;
}
