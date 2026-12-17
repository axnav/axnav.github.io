// Builds the site, serves dist on a free localhost port, prints /resume/ to PDF with
// headless Chrome, and writes public/Arnav-Kumar-Resume.pdf. Node built-ins only.
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, copyFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const out = join(root, 'public', 'Arnav-Kumar-Resume.pdf');
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

if (!existsSync(chrome)) {
  console.error(`Chrome not found at ${chrome}`);
  process.exit(1);
}

const build = spawnSync('npm', ['run', 'build'], { cwd: root, stdio: 'inherit', env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' } });
if (build.status !== 0) process.exit(build.status ?? 1);

const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.xml': 'application/xml',
};

const server = createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
  let file = normalize(join(dist, pathname));
  if (!file.startsWith(dist)) { res.writeHead(403).end(); return; }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) { res.writeHead(404).end('not found'); return; }
  res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
  res.end(readFileSync(file));
});

const profile = mkdtempSync(join(tmpdir(), 'resume-pdf-'));
const tmpPdf = join(profile, 'resume.pdf');
let child;
let code = 0;
try {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const args = [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    `--user-data-dir=${profile}`, `--print-to-pdf=${tmpPdf}`, '--no-pdf-header-footer',
    '--virtual-time-budget=10000', `http://127.0.0.1:${port}/resume/`,
  ];
  child = spawn(chrome, args, { stdio: 'ignore' });
  const exit = new Promise((r) => child.on('exit', r));
  const timer = setTimeout(() => child.kill('SIGKILL'), 90000);
  await exit;
  clearTimeout(timer);
  if (!existsSync(tmpPdf) || statSync(tmpPdf).size === 0) throw new Error('Chrome did not write a PDF');
  mkdirSync(dirname(out), { recursive: true });
  copyFileSync(tmpPdf, out);
  console.log(`Wrote ${out}`);
} catch (err) {
  console.error(err);
  code = 1;
} finally {
  if (child && child.exitCode === null) child.kill('SIGKILL');
  server.close();
  rmSync(profile, { recursive: true, force: true });
}
process.exit(code);
