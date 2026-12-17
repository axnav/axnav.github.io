// Pure timing for the connection demo. Times are simulated milliseconds.

export const IMPORT_BLOCKS = 8;
export const IMPORT_BLOCK_MS = 375;
export const CHAT_MS = 200;

export interface Span {
  start: number;
  end: number;
}

export interface Plan {
  imports: Span[];
  chat: Span;
  total: number;
}

export function plan(ownConnection: boolean): Plan {
  const imports: Span[] = [];
  for (let i = 0; i < IMPORT_BLOCKS; i++) {
    imports.push({ start: i * IMPORT_BLOCK_MS, end: (i + 1) * IMPORT_BLOCK_MS });
  }
  const importEnd = IMPORT_BLOCKS * IMPORT_BLOCK_MS;
  // On a shared connection the chat message waits until every import block is done.
  const chatStart = ownConnection ? 0 : importEnd;
  const chat = { start: chatStart, end: chatStart + CHAT_MS };
  return { imports, chat, total: Math.max(importEnd, chat.end) };
}

/** How full a block is at time t, from 0 to 1. */
export function progress(t: number, span: Span): number {
  const p = (t - span.start) / (span.end - span.start);
  return Math.min(1, Math.max(0, p));
}

export function seconds(ms: number): string {
  return (ms / 1000).toFixed(1);
}
