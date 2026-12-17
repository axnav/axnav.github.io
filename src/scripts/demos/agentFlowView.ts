import { must, prefersReducedMotion, setText } from './dom';
import { BEATS, BEAT_MS } from './agentFlow';

export function initFlow(root: HTMLElement): void {
  const ui = must<HTMLElement>(root, '.demo-ui');
  const ask = must<HTMLButtonElement>(root, '[data-role="ask"]');
  const status = must<HTMLElement>(root, '[data-role="status"]');
  const boxes = Array.from(root.querySelectorAll<HTMLElement>('[data-box]'));

  let at = -1;
  let timer = 0;
  let stepMode = prefersReducedMotion();

  function show(i: number): void {
    at = i;
    const beat = BEATS[i];
    for (const b of boxes) {
      const on = beat !== undefined && b.dataset.box === beat.step;
      if (on) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    }
    setText(status, beat ? beat.text : '');
  }

  function label(): void {
    ask.textContent = stepMode ? 'Next step' : 'Ask a question';
  }

  function runTimed(i: number): void {
    show(i);
    if (i < BEATS.length - 1) timer = window.setTimeout(() => runTimed(i + 1), BEAT_MS);
  }

  ask.addEventListener('click', () => {
    window.clearTimeout(timer);
    stepMode = prefersReducedMotion();
    if (stepMode) {
      show(at < 0 || at >= BEATS.length - 1 ? 0 : at + 1);
    } else {
      runTimed(0);
    }
    label();
  });

  label();
  ui.hidden = false;
}
