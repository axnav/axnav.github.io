/** The ArnavOS terminal. All text it prints comes from the data block rendered by os.astro. */
export interface OsData {
  name: string;
  title: string;
  location: string;
  summary: string;
  email: string;
  linkedin: string;
  github: string;
  pdf: string;
  skills: { group: string; items: string[] }[];
  projects: { slug: string; name: string; kind: string }[];
  apps: { id: string; title: string; aliases: string[] }[];
  experience: { role: string; company: string; period: string }[];
  education: { school: string; degree: string; period: string };
}

export interface TermContext {
  data: OsData;
  openApp(id: string, opts?: { project?: string }): void;
  closeSelf(): void;
}

const COMMANDS = ['help', 'about', 'projects', 'open', 'skills', 'resume', 'contact', 'theme', 'whoami', 'clear', 'exit'];
const HELP: [string, string][] = [
  ['help', 'list the commands'],
  ['about', 'who I am'],
  ['projects', 'list my projects'],
  ['open <name>', 'open an app or a project'],
  ['skills', 'list skills by group'],
  ['resume', 'a short summary of the resume'],
  ['contact', 'ways to get in touch'],
  ['theme', 'switch between night and day'],
  ['whoami', 'who you are here'],
  ['clear', 'clear the screen'],
  ['exit', 'close the terminal'],
];

const norm = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]/g, '');

function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]!;
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j]!;
      row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return row[b.length]!;
}

function closest(word: string): string | null {
  let best: string | null = null;
  let bestScore = Infinity;
  for (const c of COMMANDS) {
    let score = distance(word, c);
    if (c.startsWith(word) || word.startsWith(c)) score = Math.min(score, 1);
    if (score < bestScore) { best = c; bestScore = score; }
  }
  return bestScore <= Math.max(2, Math.floor(word.length / 2)) ? best : null;
}

export function mountTerminal(root: HTMLElement, ctx: TermContext): void {
  const out = root.querySelector<HTMLElement>('.os-term-out')!;
  const form = root.querySelector<HTMLFormElement>('.os-term-form')!;
  const input = root.querySelector<HTMLInputElement>('.os-term-input')!;
  const { data } = ctx;
  const history: string[] = [];
  let cursor = 0;
  let draft = '';

  const print = (text: string, cls?: string): void => {
    const line = document.createElement('div');
    line.className = 'os-term-line' + (cls ? ` ${cls}` : '');
    line.textContent = text;
    out.append(line);
    out.scrollTop = out.scrollHeight;
  };
  const printAll = (lines: string[]): void => lines.forEach((l) => print(l));

  const targets = (): { label: string; keys: string[]; run: () => void; name: string }[] => [
    ...data.apps.map((a) => ({
      label: a.id,
      name: a.title,
      keys: [a.id, a.title, ...a.aliases].map(norm),
      run: () => ctx.openApp(a.id),
    })),
    ...data.projects.map((p) => ({
      label: p.slug,
      name: p.name,
      keys: [p.slug, p.name].map(norm),
      run: () => ctx.openApp('projects', { project: p.slug }),
    })),
  ];

  function findTarget(query: string) {
    const q = norm(query);
    if (!q) return null;
    const all = targets();
    return all.find((t) => t.keys.includes(q)) ?? all.find((t) => t.keys.some((k) => k.startsWith(q))) ?? null;
  }

  function run(raw: string): void {
    const [cmdRaw = '', ...rest] = raw.trim().split(/\s+/);
    const cmd = cmdRaw.toLowerCase();
    const arg = rest.join(' ');
    switch (cmd) {
      case 'help':
        HELP.forEach(([c, d]) => print(`${c.padEnd(14)}${d}`));
        break;
      case 'about':
        printAll([`${data.name}, ${data.title}`, data.location, '', data.summary]);
        break;
      case 'projects':
        data.projects.forEach((p) => print(`${p.slug.padEnd(30)}${p.name}: ${p.kind}`));
        print('Type "open <project>" to read one.', 'os-muted');
        break;
      case 'open': {
        if (!arg) {
          print('Open what? Try "open resume" or "open hoopsim". Type "projects" to see project names.');
          break;
        }
        const t = findTarget(arg);
        if (!t) {
          print(`I can't find "${arg}". Apps: ${data.apps.map((a) => a.id).join(', ')}. Type "projects" for project names.`);
          break;
        }
        print(`Opening ${t.name}.`);
        t.run();
        break;
      }
      case 'skills':
        data.skills.forEach((s) => print(`${s.group}: ${s.items.join(', ')}`));
        break;
      case 'resume':
        data.experience.forEach((e) => print(`${e.period}  ${e.role}, ${e.company}`));
        print(`${data.education.period}  ${data.education.degree}, ${data.education.school}`);
        print(`Type "open resume" for the full window. PDF: ${data.pdf}`, 'os-muted');
        break;
      case 'contact':
        printAll([`Email:    ${data.email}`, `LinkedIn: ${data.linkedin}`, `GitHub:   ${data.github}`]);
        break;
      case 'theme': {
        document.getElementById('theme-toggle')?.click();
        const day = document.documentElement.dataset.theme === 'light';
        print(`Switched to the ${day ? 'day' : 'night'} theme.`);
        break;
      }
      case 'whoami':
        print(`You are a visitor on ArnavOS, a small desktop for browsing the portfolio of ${data.name}.`);
        break;
      case 'clear':
        out.textContent = '';
        break;
      case 'exit':
        ctx.closeSelf();
        break;
      default: {
        const guess = closest(cmd);
        print(
          guess
            ? `Unknown command "${cmdRaw}". Did you mean "${guess}"? Type "help" to see every command.`
            : `Unknown command "${cmdRaw}". Type "help" to see every command.`,
        );
      }
    }
  }

  function complete(): void {
    const value = input.value;
    const m = /^(\S*)(\s+(.*))?$/.exec(value.trimStart());
    if (!m) return;
    let options: string[];
    let prefix: string;
    let head = '';
    if (m[2] === undefined) {
      prefix = m[1]!.toLowerCase();
      options = COMMANDS.filter((c) => c.startsWith(prefix));
    } else {
      if (m[1]!.toLowerCase() !== 'open') return;
      head = 'open ';
      prefix = (m[3] ?? '').toLowerCase();
      options = [...new Set(targets().map((t) => t.label))].filter((l) => l.startsWith(prefix));
    }
    if (options.length === 0) return;
    let common = options[0]!;
    for (const o of options) while (!o.startsWith(common)) common = common.slice(0, -1);
    if (options.length === 1) common += ' ';
    input.value = head + common;
    if (options.length > 1 && common.length === prefix.length) print(options.join('   '), 'os-muted');
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = input.value;
    input.value = '';
    if (!raw.trim()) return;
    print(`arnav@os:~$ ${raw}`, 'os-term-echo');
    if (history[history.length - 1] !== raw) history.push(raw);
    cursor = history.length;
    draft = '';
    run(raw);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (cursor === history.length) draft = input.value;
      if (cursor > 0) cursor--;
      input.value = history[cursor] ?? '';
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (cursor < history.length) cursor++;
      input.value = cursor === history.length ? draft : (history[cursor] ?? '');
    } else if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      complete();
    }
  });

  root.addEventListener('click', () => {
    if (!getSelection()?.toString()) input.focus();
  });

  print('ArnavOS terminal. Type "help" to see the commands.', 'os-muted');
}
