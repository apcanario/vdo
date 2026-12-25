// Writes dist/vdo.html: the built page as one file that asks no host for anything. The bundle and the styles stand in it.
// Run it after `node tools/build.mjs`; `npm run build` does both. Red when the file is larger than 8 MB or names something outside itself.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = join(fileURLToPath(new URL('..', import.meta.url)), 'dist'), read = f => readFileSync(join(DIST, f)), assets = readdirSync(join(DIST, 'assets'));
const js = assets.filter(f => f.endsWith('.js')), css = assets.filter(f => f.endsWith('.css')), MAX = 8 * 1024 * 1024;
if (js.length !== 1) throw new Error(`one bundle, not ${js.length}: the worker runs the same file`);
const safe = t => t.replaceAll('</script', '<\\/script').replaceAll('<!--', '<\\!--');
const html = read('index.html').toString()
  .replace(/\s*<link rel="(?:manifest|icon|apple-touch-icon|modulepreload|stylesheet)"[^>]*>/g, '').replace(/\s*<script type="module"[^>]*><\/script>/, '')
  .replace('</head>', () => `<style>${css.map(f => read(`assets/${f}`)).join('\n')}</style>\n</head>`)
  .replace('</body>', () => `<script type="module" id="vdo-code">${safe(read(`assets/${js[0]}`).toString())}</script>\n</body>`);
const out = html.match(/<(?:script|link|img)[^>]+(?:src|href)="(?!data:)[^"]*"/g);
if (out) throw new Error(`it asks for ${out.join(', ')}`);
if (Buffer.byteLength(html) > MAX) throw new Error(`${(Buffer.byteLength(html) / 1048576).toFixed(2)} MB: more than 8`);
writeFileSync(join(DIST, 'vdo.html'), html);
console.log(`dist/vdo.html: ${(Buffer.byteLength(html) / 1048576).toFixed(2)} MB, one file`);
