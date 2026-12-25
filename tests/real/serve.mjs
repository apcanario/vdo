// The real app beside the suite: apps/<app>/ is what its repo has at the commit of the lock, so its own page can be built from it and asked
// the same question. No network, and nothing is written into apps/.
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';

const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
/** Files of a folder on an address of its own. `more`: files that come from elsewhere, by path. */
export async function serve(dir, more = {}, headers = {}) {
  const s = createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = join(dir, p), b = more[p.slice(1)] ?? (existsSync(f) && statSync(f).isFile() ? readFileSync(f) : null); r.writeHead(b ? 200 : 404, { 'content-type': TYPE[extname(p)] ?? 'application/octet-stream', ...headers }); r.end(b ?? ''); }).listen(0);
  await new Promise(ok => s.once('listening', ok)); return { origin: `http://localhost:${s.address().port}`, close: () => { s.close(); s.closeAllConnections(); } };
}
/** A pack of public/packs/ as { path: bytes }. */
export function unpack(file) { const b = readFileSync(file), n = b.readUInt32LE(0), out = {}; let at = 4 + n; for (const [p, size] of JSON.parse(b.subarray(4, at).toString())) { out[p] = b.subarray(at, at + size); at += size; } return out; }
/** The page of the real rstr, with the fonts that the suite has. */
export function realRstr(name = 'rstr') {
  const out = join(process.cwd(), '.real', name);
  execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', 'apps/rstr', '--outDir', out, '--emptyOutDir', '--logLevel', 'error'], { stdio: ['ignore', 'ignore', 'inherit'] });
  return serve(out, unpack('public/packs/rstr.bin'));
}
/** The page of the real fnt. Its two fonts of the page itself are packages that the suite does not have: others stand in. They touch no letter that fnt makes. */
export async function realFnt() {
  const { build } = await import('vite'), root = join(process.cwd(), 'apps/fnt'), outDir = join(process.cwd(), '.real', 'fnt'), other = join(process.cwd(), 'apps/rstr/public/fonts/dm-sans-latin-400-normal.woff2');
  await build({ configFile: false, root, base: './', logLevel: 'error', build: { outDir, emptyOutDir: true }, resolve: { alias: [{ find: /^@fontsource.*\.woff2$/, replacement: other }] } });
  return serve(outDir);
}
