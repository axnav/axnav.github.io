import { must, setText } from './dom';

const DEFAULT = 'Choose an underlined skill to see the projects.';

/** Each button carries its projects as "slug|Name" pairs separated by commas. */
export function initSkills(root: HTMLElement): void {
  const readout = must<HTMLElement>(root, '[data-role="readout"]');
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('button[data-projects]'));
  let active: HTMLButtonElement | null = null;

  function show(btn: HTMLButtonElement | null): void {
    for (const b of buttons) b.setAttribute('aria-pressed', String(b === btn));
    active = btn;
    if (!btn) {
      readout.replaceChildren(document.createTextNode(DEFAULT));
      return;
    }
    const pairs = (btn.dataset.projects ?? '').split(',').filter(Boolean);
    readout.replaceChildren(document.createTextNode(`${btn.textContent ?? ''}: `));
    pairs.forEach((pair, i) => {
      const [slug, name] = pair.split('|');
      const a = document.createElement('a');
      a.href = `/projects/${slug}/`;
      a.textContent = name ?? '';
      readout.append(a);
      if (i < pairs.length - 1) readout.append(document.createTextNode(', '));
    });
  }

  for (const b of buttons) {
    b.addEventListener('click', () => show(active === b ? null : b));
  }
  setText(readout, DEFAULT);
  readout.hidden = false;
  root.dataset.ready = 'true';
}
