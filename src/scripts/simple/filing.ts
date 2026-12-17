import { must, setText } from './dom';
import {
  SAMPLE,
  countText,
  inr,
  parseRupees,
  validate,
  type FieldKey,
  type Issue,
  type SectionKey,
  type Values,
} from './filingRules';

const FIELDS: FieldKey[] = ['bankName', 'ifsc', 'bought', 'sold', 'interest'];
const SECTIONS: SectionKey[] = ['bank', 'gains', 'house'];
const NS = 'http://www.w3.org/2000/svg';

type Control = HTMLInputElement;

interface Seen {
  field: FieldKey;
  /** The last message shown for this field, kept so a fixed row can still say what it was. */
  message: string;
}

export function initFiling(root: HTMLElement): void {
  const ui = must<HTMLElement>(root, '.demo-ui');
  const shell = must<HTMLElement>(root, '[data-role="shell"]');
  const connector = must<SVGSVGElement>(root, '[data-role="connector"]');
  const list = must<HTMLElement>(root, '[data-role="issues"]');
  const counts = must<HTMLElement>(root, '[data-role="counts"]');
  const ready = must<HTMLElement>(root, '[data-role="ready"]');
  const readyNote = must<HTMLElement>(root, '[data-role="ready-note"]');
  const reset = must<HTMLButtonElement>(root, '[data-role="reset"]');

  const control = {} as Record<FieldKey, Control>;
  const message = {} as Record<FieldKey, HTMLElement>;
  for (const f of FIELDS) {
    control[f] = must<Control>(root, `[data-field="${f}"]`);
    message[f] = must<HTMLElement>(root, `[data-msg="${f}"]`);
  }
  const section = {} as Record<SectionKey, HTMLDetailsElement>;
  const badge = {} as Record<SectionKey, HTMLElement>;
  for (const s of SECTIONS) {
    section[s] = must<HTMLDetailsElement>(root, `[data-section="${s}"]`);
    badge[s] = must<HTMLElement>(root, `[data-badge="${s}"]`);
  }

  // Every field that has had an issue this session, in the order it first appeared.
  let seen: Seen[] = [];
  let listKey = '';
  let flashed: FieldKey | null = null;
  const rows = new Map<FieldKey, HTMLElement>();
  const wide = window.matchMedia('(min-width: 900px)');

  function read(): Values {
    return {
      bankName: control.bankName.value,
      ifsc: control.ifsc.value,
      bought: control.bought.value,
      sold: control.sold.value,
      interest: control.interest.value,
    };
  }

  function write(v: Values): void {
    for (const f of FIELDS) control[f].value = v[f];
  }

  function clearFlash(): void {
    if (flashed) control[flashed].classList.remove('is-target');
    flashed = null;
    drawConnector();
  }

  function drawConnector(): void {
    connector.replaceChildren();
    if (!flashed || !wide.matches) return;
    const row = rows.get(flashed);
    const field = control[flashed];
    if (!row || !row.isConnected || field.offsetParent === null || !row.classList.contains('issue')) return;
    const box = shell.getBoundingClientRect();
    const a = row.getBoundingClientRect();
    const b = field.getBoundingClientRect();
    const x1 = a.right - box.left;
    const y1 = a.top + a.height / 2 - box.top;
    const x2 = b.left - box.left - 2;
    const y2 = b.top + b.height / 2 - box.top;
    const mid = (x1 + x2) / 2;
    connector.setAttribute('width', String(box.width));
    connector.setAttribute('height', String(box.height));
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', `M${x1} ${y1} C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}`);
    path.setAttribute('class', 'connector-line');
    const dot = document.createElementNS(NS, 'circle');
    dot.setAttribute('cx', String(x2));
    dot.setAttribute('cy', String(y2));
    dot.setAttribute('r', '4');
    dot.setAttribute('class', 'connector-dot');
    connector.append(path, dot);
  }

  function goTo(issue: Issue): void {
    for (const s of SECTIONS) section[s].open = s === issue.section;
    const el = control[issue.field];
    if (flashed && flashed !== issue.field) control[flashed].classList.remove('is-target');
    el.classList.add('is-target');
    flashed = issue.field;
    el.focus();
    drawConnector();
  }

  function checkIcon(): SVGSVGElement {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 20 20');
    svg.setAttribute('width', '20');
    svg.setAttribute('height', '20');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'check');
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', 'M4 10.5l4 4 8-9');
    svg.append(p);
    return svg;
  }

  function renderList(issues: Issue[]): void {
    for (const issue of issues) {
      const entry = seen.find((s) => s.field === issue.field);
      if (entry) entry.message = issue.message;
      else seen.push({ field: issue.field, message: issue.message });
    }
    const key = seen
      .map((s) => {
        const live = issues.find((i) => i.field === s.field);
        return live ? `${s.field}|${live.severity}|${live.message}` : `${s.field}|fixed|${s.message}`;
      })
      .join('\n');
    if (key === listKey) return;
    listKey = key;
    list.replaceChildren();
    rows.clear();
    for (const s of seen) {
      const live = issues.find((i) => i.field === s.field);
      const li = document.createElement('li');
      if (live) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `issue issue-${live.severity}`;
        const tag = document.createElement('span');
        tag.className = 'tag';
        tag.textContent = live.severity === 'error' ? 'Error' : 'Warning';
        const text = document.createElement('span');
        text.textContent = live.message;
        btn.append(tag, text);
        btn.addEventListener('click', () => goTo(live));
        li.append(btn);
        rows.set(s.field, btn);
      } else {
        const done = document.createElement('div');
        done.className = 'fixed';
        const tag = document.createElement('span');
        tag.className = 'tag';
        tag.append(checkIcon(), document.createTextNode('Fixed'));
        const text = document.createElement('span');
        text.className = 'struck';
        text.textContent = s.message;
        done.append(tag, text);
        li.append(done);
        rows.set(s.field, done);
      }
      list.append(li);
    }
  }

  function update(): void {
    const values = read();
    const issues = validate(values);
    const errors = issues.filter((i) => i.severity === 'error').length;
    const warnings = issues.length - errors;

    for (const f of FIELDS) {
      const issue = issues.find((i) => i.field === f);
      const el = control[f];
      const msg = message[f];
      if (issue?.severity === 'error') el.setAttribute('aria-invalid', 'true');
      else el.removeAttribute('aria-invalid');
      msg.className = `msg${issue ? ` msg-${issue.severity}` : ''}`;
      if (issue) {
        setText(msg, `${issue.severity === 'error' ? 'Error' : 'Warning'}: ${issue.message}`);
      } else if (f === 'interest') {
        const n = parseRupees(values.interest);
        setText(msg, n === null ? '' : `Counts as ${inr(n)}.`);
      } else {
        setText(msg, '');
      }
    }

    for (const s of SECTIONS) {
      const own = issues.filter((i) => i.section === s);
      const e = own.filter((i) => i.severity === 'error').length;
      setText(badge[s], own.length > 0 ? countText(e, own.length - e) : '');
    }

    renderList(issues);
    setText(counts, countText(errors, warnings));
    ready.hidden = errors > 0;
    const warning = issues.find((i) => i.severity === 'warning');
    setText(readyNote, warning ? `The warning does not stop you. ${warning.message}` : 'Nothing is left to fix.');
    drawConnector();
  }

  for (const f of FIELDS) {
    control[f].addEventListener('input', update);
    control[f].addEventListener('blur', () => {
      if (flashed === f) clearFlash();
    });
  }

  for (const s of SECTIONS) section[s].addEventListener('toggle', drawConnector);
  new ResizeObserver(drawConnector).observe(shell);
  wide.addEventListener('change', drawConnector);

  reset.addEventListener('click', () => {
    clearFlash();
    write(SAMPLE);
    seen = [];
    listKey = '';
    for (const s of SECTIONS) section[s].open = s === 'bank';
    update();
  });

  write(SAMPLE);
  update();
  ui.hidden = false;
}
