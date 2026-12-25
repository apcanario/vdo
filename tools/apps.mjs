// The engines of the real apps, as they are, in apps/<name>/, each pinned to one commit in apps/lock.json.
//   node tools/apps.mjs check                 each file is the one of the lock; no file is missing, none is new
//   node tools/apps.mjs take rstr             the newest commit of main
//   node tools/apps.mjs take rstr <commit>    that commit
// `take` makes a plain clone in a temporary folder, reads it, and removes it. It never writes to the repo of the app.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), APPS = join(ROOT, 'apps'), LOCK = join(APPS, 'lock.json');
const sum = f => createHash('sha256').update(readFileSync(f)).digest('hex');
const walk = (d, at = '') => existsSync(d) ? readdirSync(d).sort().flatMap(f => statSync(join(d, f)).isDirectory() ? walk(join(d, f), `${at}${f}/`) : [`${at}${f}`]) : [];
const [what, app, ref = 'main'] = process.argv.slice(2), lock = JSON.parse(readFileSync(LOCK, 'utf8'));

if (what === 'take') {
  const one = lock.apps[app];
  if (!one) throw new Error(`apps/lock.json has no ${app}`);
  const tmp = mkdtempSync(join(tmpdir(), 'suite-')), git = (...a) => execFileSync('git', ['-C', tmp, ...a], { encoding: 'utf8' }).trim();
  try {
    git('init', '-q'); git('remote', 'add', 'origin', `https://github.com/${one.repo}.git`); git('fetch', '-q', '--depth', '1', 'origin', ref); git('checkout', '-q', 'FETCH_HEAD');
    const commit = git('rev-parse', 'HEAD'), skip = new RegExp(one.leave ?? '^$'), to = join(APPS, app);
    const files = git('ls-files', '--', ...one.take).split('\n').filter(f => f && !skip.test(f));
    rmSync(to, { recursive: true, force: true });
    for (const f of files) { mkdirSync(dirname(join(to, f)), { recursive: true }); cpSync(join(tmp, f), join(to, f)); }
    lock.apps[app] = { ...one, commit, files: files.sort().map(f => `${sum(join(to, f))} ${f}`) };
    writeFileSync(LOCK, JSON.stringify(lock, null, 1) + '\n');
    console.log(`${app}: ${files.length} files of ${one.repo} at ${commit}`);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
} else {
  const bad = [];
  for (const [name, { commit, files: sums }] of Object.entries(lock.apps)) {
    const files = Object.fromEntries((sums ?? []).map(l => [l.slice(65), l.slice(0, 64)]));
    if (!/^[0-9a-f]{40}$/.test(commit ?? '')) { bad.push(`${name}: the lock names no whole commit`); continue; }
    const there = walk(join(APPS, name));
    for (const f of Object.keys(files)) if (!there.includes(f)) bad.push(`apps/${name}/${f}: missing`); else if (sum(join(APPS, name, f)) !== files[f]) bad.push(`apps/${name}/${f}: edited by hand. Change it in the repo of ${name}, then: node tools/apps.mjs take ${name}`);
    for (const f of there) if (!(f in files)) bad.push(`apps/${name}/${f}: not in the lock`);
  }
  for (const d of readdirSync(APPS)) if (d !== 'lock.json' && d !== 'README.md' && !lock.apps[d]) bad.push(`apps/${d}: not in the lock`);
  console.log(bad.join('\n') || `apps: ${Object.entries(lock.apps).map(([n, a]) => `${n} ${a.commit.slice(0, 7)}, ${a.files.length} files`).join('; ')}: as they came`);
  process.exitCode = bad.length ? 1 : 0;
}
