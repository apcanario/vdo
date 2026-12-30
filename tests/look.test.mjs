// One app with more than one theme (src/look.ts). The theme of vdo is empty, so the page is as before (tools/screens.mjs holds that); another folder gives another look.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import own from '../src/front/theme.ts';
import { LOOK } from '../src/look.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), read = f => readFileSync(join(ROOT, f), 'utf8');

test('the theme of vdo is empty: its frame, its words and the place of what people saved', () => {
  expect(own).toEqual({}); expect([LOOK.layout, LOOK.key, LOOK.from, LOOK.name, LOOK.mode, LOOK.still, LOOK.offline, LOOK.groups]).toEqual(['strip', 'vdo.v1', null, null, 'own', false, true, null]); expect(LOOK.face('main', 'Play', false)).toBe(null);
});
test('each word that a theme can say is in the table of docs/themes.md', () => { const text = read('docs/themes.md'); for (const k of Object.keys(LOOK)) expect(text, k).toMatch(new RegExp(`^\\| \`${k}\``, 'm')); });
test('the sheet of the named places is not on the page of vdo', () => { expect(read('index.html')).not.toMatch(/rows\.css/); });
test('the build lays a theme over the app from any folder, and dist/ is not touched', () => {
  const dir = mkdtempSync(join(tmpdir(), 'vdo-look-')), theme = join(dir, 'theme'), out = join(dir, 'out'), dist = join(ROOT, 'dist'), of = () => existsSync(dist) ? readdirSync(dist).join() : '', was = of();
  const go = (...more) => spawnSync(process.execPath, [join(ROOT, 'tools/themed.mjs'), '--theme', theme, ...more], { cwd: tmpdir(), encoding: 'utf8' });
  try {
    cpSync(join(ROOT, 'tests/look'), theme, { recursive: true }); writeFileSync(join(theme, 'front/parts.css'), '.of-the-parts{color:red}');
    const got = go('--out', out, '--name', 'A & b'); expect(got.status, got.stderr).toBe(0);
    const page = readFileSync(join(out, 'index.html'), 'utf8'), files = readdirSync(join(out, 'assets')), one = end => { const l = files.filter(f => f.endsWith(end)); expect(l, 'the worker runs the same file').toHaveLength(1); return readFileSync(join(out, 'assets', l[0]), 'utf8'); };
    expect(page).toContain('<title>A &amp; b</title>'); expect(page).not.toMatch(/rel="manifest"/); expect(page).toMatch(/tdm-reservation/);
    const css = one('.css'), js = one('.js'); expect(css).toContain('of-the-parts'); expect(css).toContain('--strong'); expect(css, 'the sheet of the places').toContain('data-slot'); expect(css, 'the sheet of the wrapper of vdo').not.toContain('.sf-out'); expect(js).toContain('look.v1'); expect(of()).toBe(was);
    // what would empty the folder of the app or of the theme is refused, and so is a folder that is no theme
    for (const bad of [ROOT, dir, theme, join(ROOT, 'docs/none'), join(theme, 'made')]) { const no = go('--out', bad); expect(no.status, bad).not.toBe(0); expect(no.stderr).toMatch(/choose another folder/); } expect(existsSync(join(theme, 'style.css'))).toBe(true);
    // the same from the folder of the app itself
    const here = spawnSync(process.execPath, ['tools/themed.mjs', '--theme', 'tests/look', '--out', 'docs/none'], { cwd: ROOT, encoding: 'utf8' }); expect(existsSync(join(ROOT, 'docs/none'))).toBe(false); expect(here.status).not.toBe(0); expect(here.stderr).toMatch(/choose another folder/);
    rmSync(join(theme, 'style.css')); const no = go('--out', out); expect(no.status).not.toBe(0); expect(no.stderr).toMatch(/the theme has no style\.css/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}, 60000);
