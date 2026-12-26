// The words, all drafts, in one list.
//   node tools/words.mjs          writes docs/words.md from src/words.ts and the mirrors
//   node tools/words.mjs check    red when docs/words.md is old, or when the name stands in another way somewhere
//   node tools/words.mjs name     writes the names of src/words.ts into index.html (NAME) and the manifest (INSTALLED)
import { readFileSync, writeFileSync } from 'node:fs';
import { runnerImport } from 'vite';

// the same start each time, so the list is the same
let seed = 1; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const load = async f => (await runnerImport(f, { logLevel: 'error' })).module;
const [{ W, NAME, INSTALLED }, { MIRRORS, DOORS }, { P }] = await Promise.all([load('./src/words.ts'), load('./src/mirrors/index.ts'), load('./src/play/words.ts')]), what = process.argv[2], spec = readFileSync('docs/start/strip/SPEC.md', 'utf8').toLowerCase();
const known = t => spec.includes(t.toLowerCase()) ? 'yes' : '', row = (t, where) => `| ${t.replaceAll('|', '/')} | ${where} | ${known(t)} |`;
const out = ['<!-- Made by `node tools/words.mjs`. Do not edit: change src/words.ts or the mirror, and run it again. -->', '# The words', '', `Each word here is a draft. None is approved. The name "${NAME}" is a working name: it stands in \`src/words.ts\`. Under the icon the app is "${INSTALLED}".`, '"In SPEC.md" says that the word stands in the specification of the strip; the others are new.', '', '## The wrapper', '', '| Word | Key | In SPEC.md |', '|---|---|---|', ...Object.entries(W).map(([k, v]) => row(typeof v === 'function' ? v('…', '…') : v, k))];
for (const m of MIRRORS) {
  // what is another one at each start is no word of the app
  const s = m.start(), other = m.start(), get = (f, ...a) => { try { return typeof f === 'function' ? f(...a) : f; } catch { return ''; } }, l = [row(m.does, 'what it does'), row(m.work.name, 'the work'), ...(m.main ? [row(m.main.name, 'main act')] : []), ...(m.second && m.second !== 'lock' ? [row(m.second.name, 'second act')] : []), ...(m.locks ?? []).map(q => row(q.name, 'lock')), ...m.sections.flatMap(q => [row(q.name, 'section'), ...q.tabs.map(t => row(t.name, `tab of ${q.name}`))])];
  for (const c of m.controls) { l.push(row(get(c.name, s, null), c.id)); const list = s => c.kind === 'steps' || c.kind === 'mix' ? get(() => c.steps(s, null).map(q => q.name)) : c.kind === 'act' ? get(() => c.acts(s, null).map(q => q.name.replace(/[0-9A-F]{4}-[0-9A-F]{4}/, '…'))) : [], steps = JSON.stringify(list(s)) === JSON.stringify(list(other)) ? list(s) : []; if (steps?.length) l.push(row(steps.join(', '), `${c.id}: steps`)); const why = get(c.why, s, null); if (why) l.push(row(why, `${c.id}: when it is not there`)); const hint = get(c.hint, s, null); if (hint) l.push(row(hint, `${c.id}: line under it`)); }
  out.push('', `## ${m.name}`, '', '| Word | Where | In SPEC.md |', '|---|---|---|', ...new Set(l));
}
out.push('', '## Play', '', '| Word | Key | In SPEC.md |', '|---|---|---|', ...Object.entries(P).map(([k, v]) => row(typeof v === 'function' ? v('…') : v, k)));
out.push('', '## Doors to apps that come later', '', '| Word | Where | In SPEC.md |', '|---|---|---|', ...DOORS.flatMap(d => [row(d.does, d.id), row(d.later, d.id)]), '');
const FILES = [['index.html', t => t.replace(/<title>[^<]*<\/title>/, `<title>${NAME}</title>`)], ['public/manifest.webmanifest', t => JSON.stringify({ ...JSON.parse(t), name: INSTALLED, short_name: INSTALLED, theme_color: '#161618', background_color: '#161618' }, null, 2) + '\n']];
if (what === 'name') for (const [f, make] of FILES) writeFileSync(f, make(readFileSync(f, 'utf8')));
else if (what === 'check') { const bad = [...(readFileSync('docs/words.md', 'utf8') === out.join('\n') ? [] : ['docs/words.md is old: node tools/words.mjs']), ...FILES.filter(([f, make]) => make(readFileSync(f, 'utf8')) !== readFileSync(f, 'utf8')).map(([f]) => `${f} has another name: node tools/words.mjs name`)]; console.log(bad.join('\n') || 'words: the list is the one of now'); process.exitCode = bad.length ? 1 : 0; }
else { writeFileSync('docs/words.md', out.join('\n')); console.log(`docs/words.md: ${out.length} lines`); }
