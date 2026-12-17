import { must, prefersReducedMotion, setText } from './dom';
import {
  AXIS_MAX,
  MIN_SAMPLE,
  SAMPLE_HOURS,
  SEGMENTS,
  formatHours,
  isCounted,
  layoutDots,
  sampleStats,
  totalHours,
  type Skips,
} from './cycle';

const COUNT_MS = 400;
const ANNOUNCE_MS = 400;
const DOT = 16;
const ROW = 18;
const LABEL_ZONE = 32;
const AXIS_ZONE = 32;

export function initCycle(root: HTMLElement): void {
  const ui = must<HTMLElement>(root, '.demo-ui');
  const hoursEl = must<HTMLElement>(root, '[data-role="hours"]');
  const status = must<HTMLElement>(root, '[data-role="status"]');
  const draftBox = must<HTMLInputElement>(root, '[data-role="skip-draft"]');
  const closedBox = must<HTMLInputElement>(root, '[data-role="skip-closed"]');
  const slider = must<HTMLInputElement>(root, '[data-role="count"]');
  const countOut = must<HTMLElement>(root, '[data-role="count-out"]');
  const plot = must<HTMLElement>(root, '[data-role="plot"]');
  const notEnough = must<HTMLElement>(root, '[data-role="not-enough"]');

  let shown = totalHours({ draft: false, closed: false });
  let raf = 0;
  let timer = 0;
  let pending = '';

  const skips = (): Skips => ({ draft: draftBox.checked, closed: closedBox.checked });

  /** Words for the live region, said once things settle, not on every tick. */
  function announce(text: string): void {
    pending = text;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => setText(status, pending), ANNOUNCE_MS);
  }

  function countTo(target: number): void {
    window.cancelAnimationFrame(raf);
    const from = shown;
    if (prefersReducedMotion() || from === target) {
      shown = target;
      setText(hoursEl, String(target));
      return;
    }
    const start = performance.now();
    const step = (now: number): void => {
      const p = Math.min(1, (now - start) / COUNT_MS);
      shown = Math.round(from + (target - from) * p);
      setText(hoursEl, String(shown));
      if (p < 1) raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
  }

  function renderSegments(): void {
    const s = skips();
    for (const seg of SEGMENTS) {
      const on = isCounted(seg, s);
      for (const el of root.querySelectorAll<HTMLElement>(`[data-seg="${seg.id}"]`)) {
        el.classList.toggle('is-off', !on);
      }
      const flag = root.querySelector<HTMLElement>(`[data-flag="${seg.id}"]`);
      if (flag) flag.hidden = on;
    }
  }

  function renderPlot(): void {
    const width = plot.clientWidth;
    if (width < 40) return;
    const n = Number(slider.value);
    const stats = sampleStats(n);
    const pad = DOT / 2;
    const x = (v: number): number => pad + (v / AXIS_MAX) * (width - DOT);
    const rowsAll = Math.max(...layoutDots(SAMPLE_HOURS.map(x), DOT + 2)) + 1;
    const dotsH = rowsAll * ROW;
    plot.style.blockSize = `${LABEL_ZONE + dotsH + LABEL_ZONE + AXIS_ZONE}px`;
    plot.replaceChildren();

    const values = SAMPLE_HOURS.slice(0, n);
    const rows = layoutDots(values.map(x), DOT + 2);
    values.forEach((v, i) => {
      const dot = document.createElement('span');
      dot.className = 'dot';
      dot.style.insetInlineStart = `${x(v) - pad}px`;
      dot.style.insetBlockStart = `${LABEL_ZONE + (rows[i] ?? 0) * ROW}px`;
      plot.append(dot);
    });

    for (const t of [0, 30, 60, 90, 120]) {
      const tick = document.createElement('span');
      tick.className = 'tick';
      tick.style.insetInlineStart = `${x(t)}px`;
      tick.style.insetBlockStart = `${LABEL_ZONE + dotsH + LABEL_ZONE}px`;
      tick.textContent = t === 120 ? '120 h' : String(t);
      if (t === 120) tick.classList.add('tick-end');
      if (t === 0) tick.classList.add('tick-start');
      plot.append(tick);
    }

    const line = (v: number, cls: string, text: string, top: boolean): void => {
      const px = x(v);
      const l = document.createElement('span');
      l.className = `mark ${cls}`;
      l.style.insetInlineStart = `${px}px`;
      const lab = document.createElement('span');
      lab.className = `mark-label ${top ? 'mark-top' : 'mark-bottom'}${px > width * 0.65 ? ' mark-flip' : ''}`;
      lab.textContent = text;
      l.append(lab);
      plot.append(l);
    };
    if (stats.enough && stats.median !== null && stats.mean !== null) {
      line(stats.median, 'mark-median', `Median ${formatHours(stats.median)} h`, true);
      line(stats.mean, 'mark-mean', `Average ${formatHours(Math.round(stats.mean * 10) / 10)} h`, false);
    }
  }

  function renderStats(announceIt: boolean): void {
    const n = Number(slider.value);
    const stats = sampleStats(n);
    setText(countOut, String(n));
    notEnough.hidden = stats.enough;
    setText(notEnough, `Not enough data: ${stats.count} of the ${MIN_SAMPLE} pull requests needed`);
    renderPlot();
    if (announceIt) {
      announce(
        stats.enough && stats.median !== null && stats.mean !== null
          ? `${n} pull requests. Median ${formatHours(stats.median)} hours. Average ${formatHours(Math.round(stats.mean * 10) / 10)} hours.`
          : `Not enough data: ${stats.count} of the ${MIN_SAMPLE} pull requests needed.`,
      );
    }
  }

  function onSwitch(): void {
    const total = totalHours(skips());
    renderSegments();
    countTo(total);
    announce(`Cycle time is ${total} hours.`);
  }

  draftBox.addEventListener('change', onSwitch);
  closedBox.addEventListener('change', onSwitch);
  slider.addEventListener('input', () => renderStats(true));
  new ResizeObserver(renderPlot).observe(plot);

  ui.hidden = false;
  renderSegments();
  setText(hoursEl, String(shown));
  renderStats(false);
}
