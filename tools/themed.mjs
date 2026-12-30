// The app with another theme, from any folder (src/look.ts, docs/themes.md). The words are those of esc:
//   node tools/themed.mjs --theme <folder> --out <folder> [--name <the name on the page>]
// The folder has tokens.css, style.css and front/theme.js; front/parts.css, for the sheet of the parts, is optional. What these load comes with them.
// tokens.css takes the place of src/tokens.css, and style.css that of src/app.css and src/play/play.css. The strip and the named places keep their own sheets under it.
import { existsSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = resolve(fileURLToPath(new URL('..', import.meta.url))), said = name => { const at = process.argv.indexOf(`--${name}`); return at < 0 ? '' : process.argv[at + 1] ?? ''; };
if (!said('theme') || !said('out')) throw new Error('node tools/themed.mjs --theme <folder> --out <folder> [--name <name>]');
const theme = resolve(said('theme')), out = resolve(said('out')), name = said('name'), gone = ['tokens.css', 'style.css', 'front/theme.js'].filter(f => !existsSync(join(theme, f)));
if (gone.length) throw new Error(`the theme has no ${gone.join(', ')}`);
// the folder is emptied first, so it never holds the app or the theme, and never lies in them
const holds = (a, b) => (b + sep).startsWith(a + sep); for (const [a, b] of [[out, root], [out, theme], [out, process.cwd()], [root, out], [theme, out]]) if (holds(a, b)) throw new Error(`${a} holds ${b}: choose another folder for --out`);
const LOOK = '\0look', PARTS = join(theme, 'front/parts.css'), at = f => join(root, f).replaceAll('\\', '/'), sheets = { [at('src/tokens.css')]: 'tokens.css', [at('src/app.css')]: 'style.css' };
const lay = {
  name: 'theme', enforce: 'pre',
  resolveId(id, from) {
    if (id === './front/theme.ts' && from?.split('?')[0].replaceAll('\\', '/') === at('src/look.ts')) return LOOK;
    const own = sheets[id.startsWith('/src/') ? at(id.slice(1)) : id.replaceAll('\\', '/')]; return own ? join(theme, own) : null;
  },
  // another home of the app does its own work for a start with no network: the theme can say otherwise
  load(id) { if (id === LOOK) return `import own from ${JSON.stringify(join(theme, 'front/theme.js'))};\nconst home = ${JSON.stringify({ offline: false, ...(name ? { name } : {}) })};\nexport default typeof own === 'function' ? () => ({ ...home, ...own() }) : { ...home, ...own };`; },
  transformIndexHtml: { order: 'pre', handler: html => {
    const swap = (text, a, b) => { if (text.split(a).length !== 2) throw new Error(`index.html: ${a} is not there one time`); return text.replace(a, () => b); };
    let t = swap(html, '<link rel="stylesheet" href="/src/play/play.css">', ''); t = swap(t, '</head>', (existsSync(PARTS) ? `  <link rel="stylesheet" href="/@fs/${PARTS.replaceAll('\\', '/').replace(/^\//, '')}">\n` : '') + '</head>'); t = swap(t, '<link rel="stylesheet" href="/src/app.css">', '<link rel="stylesheet" href="/src/shell/rows.css">\n  <link rel="stylesheet" href="/src/play/rows.css">\n  <link rel="stylesheet" href="/src/app.css">');
    // the name of the installed app is only that of vdo
    if (name) { t = t.replace(/<title>.*?<\/title>/, () => `<title>${name.replace(/[&<]/g, c => c === '&' ? '&amp;' : '&lt;')}</title>`).replace(/\s*<link rel="manifest"[^>]*>/, ''); } return t;
  } },
};
// the words of vite.config.ts, which asks for the test runner: another repo may not have it
await build({ root, configFile: false, base: './', logLevel: 'warn', plugins: [lay], build: { outDir: out, emptyOutDir: true, modulePreload: { polyfill: false } } });
console.log(`${out}: the app with the theme of ${theme}`);
