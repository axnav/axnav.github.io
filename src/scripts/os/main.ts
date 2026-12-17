import { mountTerminal, type OsData } from './terminal';

interface Win {
  app: string;
  title: string;
  el: HTMLElement;
  bar: HTMLElement;
  body: HTMLElement;
  task: HTMLButtonElement;
  minimised: boolean;
  opener: HTMLElement | null;
  cleanup: (() => void) | null;
  x: number;
  y: number;
  w: number;
  h: number;
  focusTarget: () => HTMLElement;
  showProject: ((slug: string | null) => void) | null;
}

const MIN_VISIBLE = 96;
const STEP = 16;

const CLOSE_SVG =
  '<svg viewBox="0 0 7 7" width="14" height="14" aria-hidden="true" shape-rendering="crispEdges" fill="currentColor"><path d="M0 0h2v1h1v1h1v-1h1v-1h2v2h-1v1h-1v1h1v1h1v2h-2v-1h-1v-1h-1v1h-1v1h-2v-2h1v-1h1v-1h-1v-1h-1z"/></svg>';
const MIN_SVG =
  '<svg viewBox="0 0 7 7" width="14" height="14" aria-hidden="true" shape-rendering="crispEdges" fill="currentColor"><path d="M0 5h7v2h-7z"/></svg>';

function init(desk: HTMLElement): void {
  const layer = desk.querySelector<HTMLElement>('#os-layer')!;
  const taskList = desk.querySelector<HTMLElement>('#os-tasks')!;
  const clock = desk.querySelector<HTMLTimeElement>('#os-clock')!;
  const appsBtn = desk.querySelector<HTMLButtonElement>('#os-apps-btn')!;
  const menu = desk.querySelector<HTMLElement>('#os-menu')!;
  const data = JSON.parse(document.getElementById('os-data')!.textContent!) as OsData;
  const mobile = matchMedia('(max-width: 46rem)');
  const wins: Win[] = [];
  let cascade = 0;

  const iconFor = (app: string): HTMLElement | null => desk.querySelector<HTMLElement>(`.os-icon[data-app="${app}"]`);
  const activeWin = (): Win | undefined => [...wins].reverse().find((w) => !w.minimised);

  function place(w: Win): void {
    const lw = layer.clientWidth;
    const lh = layer.clientHeight;
    if (!lw || !lh) return;
    w.el.style.inlineSize = `${Math.min(w.w, lw)}px`;
    w.el.style.blockSize = `${Math.min(w.h, lh)}px`;
    if (mobile.matches) return;
    const bw = w.el.offsetWidth;
    const grab = Math.min(MIN_VISIBLE, bw);
    const barH = w.bar.offsetHeight || 36;
    w.x = Math.round(Math.min(Math.max(w.x, grab - bw), lw - grab));
    w.y = Math.round(Math.min(Math.max(w.y, 0), lh - barH));
    w.el.style.insetInlineStart = `${w.x}px`;
    w.el.style.insetBlockStart = `${w.y}px`;
  }

  function refresh(): void {
    const top = activeWin();
    wins.forEach((w, i) => {
      w.el.style.zIndex = String(i + 1);
      w.el.classList.toggle('is-active', w === top);
      w.task.setAttribute('aria-pressed', String(w === top));
    });
  }

  function focusWin(w: Win, focus = true): void {
    if (w.minimised) {
      w.minimised = false;
      w.el.hidden = false;
      place(w);
    }
    wins.splice(wins.indexOf(w), 1);
    wins.push(w);
    refresh();
    if (focus) w.focusTarget().focus({ preventScroll: true });
  }

  function minimise(w: Win): void {
    w.minimised = true;
    w.el.hidden = true;
    refresh();
    w.task.focus();
  }

  function close(w: Win, returnFocus = true): void {
    w.cleanup?.();
    w.cleanup = null;
    wins.splice(wins.indexOf(w), 1);
    w.el.remove();
    w.task.parentElement?.remove();
    refresh();
    if (!returnFocus) return;
    const next = activeWin();
    const candidates = [w.opener, iconFor(w.app)];
    const target = candidates.find((c) => c && c.isConnected && !c.closest('[hidden]'));
    if (target) target.focus();
    else if (next) next.focusTarget().focus({ preventScroll: true });
    else appsBtn.focus();
  }

  function create(app: string, opener: HTMLElement | null): Win | null {
    const icon = iconFor(app);
    const tpl = document.getElementById(`tpl-${app}`) as HTMLTemplateElement | null;
    const titleTpl = document.getElementById(`ttl-${app}`) as HTMLTemplateElement | null;
    if (!icon || !tpl) return null;
    const title = icon.dataset.title ?? app;

    const el = document.createElement('section');
    el.className = 'os-window';
    el.tabIndex = -1;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-labelledby', `os-t-${app}`);

    const bar = document.createElement('div');
    bar.className = 'os-bar';
    bar.tabIndex = 0;
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', `${title} title bar. Use the arrow keys to move the window.`);
    const titleEl = document.createElement('span');
    titleEl.className = 'os-title';
    titleEl.id = `os-t-${app}`;
    if (titleTpl) titleEl.append(titleTpl.content.cloneNode(true));
    else titleEl.textContent = title;
    const btns = document.createElement('span');
    btns.className = 'os-bar-btns';
    const minBtn = document.createElement('button');
    minBtn.type = 'button';
    minBtn.className = 'os-bar-btn';
    minBtn.setAttribute('aria-label', `Minimise ${title}`);
    minBtn.innerHTML = MIN_SVG;
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'os-bar-btn';
    closeBtn.setAttribute('aria-label', `Close ${title}`);
    closeBtn.innerHTML = CLOSE_SVG;
    btns.append(minBtn, closeBtn);
    bar.append(titleEl, btns);

    const body = document.createElement('div');
    body.className = 'os-body';
    body.append(tpl.content.cloneNode(true));
    el.append(bar, body);

    const task = document.createElement('button');
    task.type = 'button';
    task.className = 'os-task';
    task.textContent = title;
    task.setAttribute('aria-pressed', 'false');
    const li = document.createElement('li');
    li.append(task);
    taskList.append(li);

    const off = (cascade++ % 7) * 28;
    const w: Win = {
      app, title, el, bar, body, task, minimised: false, opener, cleanup: null,
      x: 224 + off, y: 16 + off,
      w: Number(icon.dataset.w) || 520, h: Number(icon.dataset.h) || 380,
      focusTarget: () => el, showProject: null,
    };

    layer.append(el);
    wins.push(w);
    place(w);

    minBtn.addEventListener('click', () => minimise(w));
    closeBtn.addEventListener('click', () => close(w));
    task.addEventListener('click', () => {
      if (w === activeWin()) minimise(w);
      else focusWin(w);
    });

    el.addEventListener('pointerdown', (e) => {
      if (w !== activeWin()) focusWin(w, false);
      const t = e.target as Element;
      if (!t.closest('input,button,a,select,textarea,[tabindex]')) el.focus({ preventScroll: true });
    });

    bar.addEventListener('pointerdown', (e) => {
      if (mobile.matches || e.button !== 0 || (e.target as Element).closest('button')) return;
      const dx = e.clientX - w.x;
      const dy = e.clientY - w.y;
      bar.setPointerCapture(e.pointerId);
      const move = (ev: PointerEvent): void => {
        w.x = ev.clientX - dx;
        w.y = ev.clientY - dy;
        place(w);
      };
      const up = (): void => {
        bar.removeEventListener('pointermove', move);
        bar.removeEventListener('pointerup', up);
        bar.removeEventListener('pointercancel', up);
      };
      bar.addEventListener('pointermove', move);
      bar.addEventListener('pointerup', up);
      bar.addEventListener('pointercancel', up);
    });

    bar.addEventListener('keydown', (e) => {
      if (e.target !== bar || mobile.matches) return;
      const s = e.shiftKey ? STEP * 3 : STEP;
      const d: Record<string, [number, number]> = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] };
      const m = d[e.key];
      if (!m) return;
      e.preventDefault();
      w.x += m[0];
      w.y += m[1];
      place(w);
    });

    setup(w);
    return w;
  }

  function setup(w: Win): void {
    if (w.app === 'projects') {
      const list = w.body.querySelector<HTMLElement>('.os-plist-wrap')!;
      const details = [...w.body.querySelectorAll<HTMLElement>('.os-pdetail')];
      w.showProject = (slug) => {
        list.hidden = slug !== null;
        details.forEach((d) => { d.hidden = d.dataset.slug !== slug; });
        if (slug === null) return;
        w.body.scrollTop = 0;
        w.body.querySelector<HTMLElement>(`.os-pdetail[data-slug="${slug}"] h2`)?.focus();
      };
      w.body.addEventListener('click', (e) => {
        const t = e.target as Element;
        const item = t.closest<HTMLElement>('[data-project]');
        if (item) w.showProject!(item.dataset.project!);
        else if (t.closest('.os-back')) {
          const slug = details.find((d) => !d.hidden)?.dataset.slug;
          w.showProject!(null);
          w.body.scrollTop = 0;
          w.body.querySelector<HTMLElement>(`[data-project="${slug}"]`)?.focus();
        }
      });
    } else if (w.app === 'terminal') {
      w.body.classList.add('os-body-flush');
      const input = w.body.querySelector<HTMLInputElement>('.os-term-input')!;
      w.focusTarget = () => input;
      mountTerminal(w.body, { data, openApp: (id, o) => openApp(id, o, input), closeSelf: () => close(w) });
    } else if (w.app === 'freethrow') {
      w.body.classList.add('os-body-flush');
      const host = document.createElement('div');
      host.className = 'os-game';
      w.body.append(host);
      let stop: (() => void) | null = null;
      let closed = false;
      w.cleanup = () => { closed = true; stop?.(); };
      import('../freethrow').then((m) => { if (!closed) stop = m.mountFreeThrow(host); });
    }
  }

  function openApp(app: string, opts: { project?: string } = {}, opener?: HTMLElement | null, focus = true): void {
    let w = wins.find((x) => x.app === app);
    if (!w) {
      const o = opener ?? (document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : iconFor(app));
      const made = create(app, o);
      if (!made) return;
      w = made;
    }
    if (opts.project && w.showProject) w.showProject(opts.project);
    focusWin(w, focus);
  }

  // Icons
  desk.querySelectorAll<HTMLElement>('.os-icon').forEach((icon) => {
    icon.addEventListener('click', () => openApp(icon.dataset.app!, {}, icon));
  });

  // Apps menu
  const items = [...menu.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')];
  const menuOpen = (): boolean => !menu.hidden;
  function openMenu(index = 0): void {
    menu.hidden = false;
    appsBtn.setAttribute('aria-expanded', 'true');
    items[index]?.focus();
  }
  function closeMenu(returnFocus: boolean): void {
    menu.hidden = true;
    appsBtn.setAttribute('aria-expanded', 'false');
    if (returnFocus) appsBtn.focus();
  }
  appsBtn.addEventListener('click', () => (menuOpen() ? closeMenu(false) : openMenu()));
  appsBtn.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      openMenu(e.key === 'ArrowUp' ? items.length - 1 : 0);
    } else if (e.key === 'Escape' && menuOpen()) {
      e.stopPropagation();
      closeMenu(true);
    }
  });
  menu.addEventListener('keydown', (e) => {
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'ArrowDown') items[(i + 1) % items.length]!.focus();
    else if (e.key === 'ArrowUp') items[(i - 1 + items.length) % items.length]!.focus();
    else if (e.key === 'Home') items[0]!.focus();
    else if (e.key === 'End') items[items.length - 1]!.focus();
    else if (e.key === 'Escape') { e.stopPropagation(); closeMenu(true); return; }
    else if (e.key === 'Tab') { closeMenu(false); return; }
    else return;
    e.preventDefault();
  });
  items.forEach((it) => it.addEventListener('click', () => {
    closeMenu(false);
    openApp(it.dataset.app!, {}, appsBtn);
  }));
  document.addEventListener('pointerdown', (e) => {
    if (menuOpen() && !(e.target as Element).closest('#os-menu, #os-apps-btn')) closeMenu(false);
  });

  // Escape closes the active window
  desk.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    const w = activeWin();
    if (w && w.el.contains(document.activeElement)) close(w);
  });

  // Keep windows reachable when the desktop changes size
  const reclamp = (): void => wins.forEach((w) => place(w));
  new ResizeObserver(reclamp).observe(layer);
  mobile.addEventListener('change', reclamp);

  // Clock
  function tick(): void {
    const now = new Date();
    clock.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    clock.dateTime = now.toISOString();
  }
  tick();
  setInterval(tick, 15000);

  openApp('about', {}, iconFor('about'), false);
}

const desk = document.getElementById('os-desk');
if (desk) init(desk);
