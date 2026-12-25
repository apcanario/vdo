// Writes dist/suite.html: the built page as one file that asks no host for anything. The bundle, the styles and the first font pack stand in it.
// Run it after `node tools/build.mjs`; `npm run build` does both. Red when the file is larger than 8 MB or names something outside itself.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = join(fileURLToPath(new URL('..', import.meta.url)), 'dist'), read = f => readFileSync(join(DIST, f)), assets = readdirSync(join(DIST, 'assets'));
// mp3.worker: the engine of grv names it, and src/mirrors/grv/take.ts stands in its place, so nothing ever loads it
const js = assets.filter(f => f.endsWith('.js') && !f.startsWith('mp3.worker')), css = assets.filter(f => f.endsWith('.css')), MAX = 8 * 1024 * 1024;
if (js.length !== 1) throw new Error(`one bundle, not ${js.length}: the worker runs the same file`);
/** The packs of an app that go in: public/packs/<app>.bin. A second one, <app>-more.bin, stays out. */
const packs = readdirSync(join(DIST, 'packs')).filter(f => f.endsWith('.bin') && !f.endsWith('-more.bin'));
const safe = t => t.replaceAll('</script', '<\\/script').replaceAll('<!--', '<\\!--');
/** The licences of the fonts: the words that each one has of its own, and the text of the licence once. */
const text = read('licences/rstr-fonts.txt').toString(), holders = [...new Set(text.match(/^Copyright.*$/gm))], ofl = text.slice(text.indexOf('SIL OPEN FONT LICENSE Version 1.1')).split(/\n={10,}/)[0].split('\n---\n')[0].slice(0, 5000);
/** The libraries under the sound of grv. */
const sound = read('licences/grv-sound.txt').toString();
const html = read('index.html').toString()
  .replace(/\s*<link rel="(?:manifest|icon|apple-touch-icon|modulepreload|stylesheet)"[^>]*>/g, '').replace(/\s*<script type="module"[^>]*><\/script>/, '')
  .replace('</title>', '</title>\n  <meta name="claude:search" content="A creative app in one page, for a phone or a tablet. A person swipes one huge strip under the thumb and a poster changes with it: mood, colour, layout, type, energy. Shuffle makes a new one, Advanced opens every setting. Dark grey, or light.">')
  .replace('</head>', () => `<style>${css.map(f => read(`assets/${f}`)).join('\n')}</style>\n</head>`)
  .replace('</body>', () => `${packs.map(f => `<script type="text/plain" data-app="${f.slice(0, -4)}" data-pack="packs/${f}">${read(`packs/${f}`).toString('base64')}</script>`).join('\n')}\n<script type="text/plain" id="licences">Fonts under the SIL Open Font License 1.1 or the licence that each one names.\n${safe(holders.join('\n'))}\n\n${safe(ofl)}\n\n${safe(read('licences/paper.txt').toString())}\n\n${safe(sound)}</script>\n<script type="module" id="suite-code">${safe(read(`assets/${js[0]}`).toString())}</script>\n</body>`);
const out = html.match(/<(?:script|link|img)[^>]+(?:src|href)="(?!data:)[^"]*"/g);
if (out) throw new Error(`it asks for ${out.join(', ')}`);
if (Buffer.byteLength(html) > MAX) throw new Error(`${(Buffer.byteLength(html) / 1048576).toFixed(2)} MB: more than 8`);
writeFileSync(join(DIST, 'suite.html'), html);
console.log(`dist/suite.html: ${(Buffer.byteLength(html) / 1048576).toFixed(2)} MB, one file`);
