// Pure logic for the cycle time demo. No DOM here. All numbers are made up.

export type SegmentId = 'draft' | 'waiting' | 'closed' | 'review';

export interface Segment {
  id: SegmentId;
  name: string;
  /** A short extra line shown under the name. */
  note?: string;
  hours: number;
  /** Which switch can leave this segment out. */
  skipBy?: 'draft' | 'closed';
  tier: 'top' | 'bottom';
}

export const SEGMENTS: Segment[] = [
  { id: 'draft', name: 'Draft', hours: 20, skipBy: 'draft', tier: 'top' },
  { id: 'waiting', name: 'Waiting for review', hours: 8, tier: 'bottom' },
  { id: 'closed', name: 'Closed', note: 'before being reopened', hours: 14, skipBy: 'closed', tier: 'top' },
  { id: 'review', name: 'Review and fixes', hours: 30, tier: 'bottom' },
];

export interface Skips {
  draft: boolean;
  closed: boolean;
}

export function isCounted(seg: Segment, skips: Skips): boolean {
  return !(seg.skipBy && skips[seg.skipBy]);
}

export function totalHours(skips: Skips): number {
  return SEGMENTS.reduce((sum, s) => sum + (isCounted(s, skips) ? s.hours : 0), 0);
}

export interface Placed {
  id: SegmentId;
  /** Where the segment starts and how wide it is, as a percent of the whole timeline. */
  startPct: number;
  widthPct: number;
  /** How wide its label may be: up to the next label on the same tier. */
  labelPct: number;
}

/** True to scale: the widths never change, whatever is counted. */
export function layoutSegments(): Placed[] {
  const all = SEGMENTS.reduce((sum, s) => sum + s.hours, 0);
  let at = 0;
  const placed = SEGMENTS.map((s) => {
    const p = { id: s.id, startPct: (at / all) * 100, widthPct: (s.hours / all) * 100, labelPct: 0 };
    at += s.hours;
    return p;
  });
  return placed.map((p) => {
    const tier = SEGMENTS.find((s) => s.id === p.id)?.tier;
    const next = placed.find((q) => q.startPct > p.startPct && SEGMENTS.find((s) => s.id === q.id)?.tier === tier);
    return { ...p, labelPct: (next ? next.startPct : 100) - p.startPct };
  });
}

/** Twenty made-up pull request cycle times in hours. One is a slow outlier. */
export const SAMPLE_HOURS: number[] = [28, 14, 40, 22, 9, 36, 18, 112, 30, 25, 12, 47, 20, 33, 16, 8, 42, 26, 19, 38];
export const AXIS_MAX = 120;
export const MIN_SAMPLE = 5;

export function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? (s[mid] ?? 0) : ((s[mid - 1] ?? 0) + (s[mid] ?? 0)) / 2;
}

export function mean(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

export interface SampleStats {
  count: number;
  enough: boolean;
  median: number | null;
  mean: number | null;
}

/** The first n values of the sample. With too few, no numbers at all. */
export function sampleStats(n: number): SampleStats {
  const xs = SAMPLE_HOURS.slice(0, n);
  const enough = xs.length >= MIN_SAMPLE;
  return { count: xs.length, enough, median: enough ? median(xs) : null, mean: enough ? mean(xs) : null };
}

export function formatHours(h: number): string {
  return Number.isInteger(h) ? String(h) : h.toFixed(1);
}

/** Put each dot in the lowest row where it does not touch an earlier dot. xs are pixel positions. */
export function layoutDots(xs: number[], size: number): number[] {
  const rows: number[][] = [];
  return xs.map((x) => {
    let r = 0;
    for (;;) {
      const row = rows[r] ?? (rows[r] = []);
      if (row.every((o) => Math.abs(o - x) >= size)) {
        row.push(x);
        return r;
      }
      r++;
    }
  });
}
