import { runnerImport } from 'vite';
const load = async f => (await runnerImport(f, { logLevel: 'error' })).module;
const [{ THEMES }, { tint }, { unlike }] = await Promise.all(['./src/themes/index.ts','./src/engine/tint.ts','./src/engine/paint.ts'].map(load));
for (const dt of [.5, .1, .03]) { let m = 0, w = ''; for (const t of THEMES) t.palettes.forEach((p, i) => { for (const k of [0, 1, 2]) for (let s = 0; s < 350; s += dt) { const d = unlike(tint(t, i, k, s, 1), tint(t, i, k, s + dt, 1)); if (d > m) { m = d; w = `${t.id} ${p.id} ${k} ${s.toFixed(2)} ` + [s, s+dt].map(q => tint(t, i, k, q, 1).map(v => v.toFixed(3))).join(' -> '); } } }); console.log(dt, m.toFixed(4), w); }
process.exit();
