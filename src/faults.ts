// Is a mirror whole? The unit test asks it for every one. A builder of a mirror runs `npm test` and reads what comes back.
import type { Control, Mirror } from './contract.ts';

export interface Row { today: string; simple: string; advanced: string; kind: string }
/** The rows of one app in docs/start/strip/SPEC.md, section 10. */
export function rowsOf(spec: string, app: string): Row[] {
  const part = spec.split(/^### /m).find(p => p.startsWith(`${app}\n`)); if (!part) return [];
  return part.split('\n').filter(l => l.startsWith('| ') && !l.startsWith('| Today')).map(l => { const [today, simple, advanced, kind] = l.split('|').slice(1, 5).map(c => c.trim()); return { today, simple, advanced, kind }; });
}
/** What the wrapper does itself for every app: no control of the mirror stands for it. */
const OWN: [RegExp, (m: Mirror) => boolean][] = [
  [/^Main act$/, m => !!(m.main || m.sound)], [/^Undo$/, m => m.undo], [/^Last act$/, m => !!m.keep], [/^Second act/, m => !!m.second], [/^Strip: Kept, once one is kept$/, m => !!m.keep], [/^View Kept$/, m => !!m.keep], [/^Menu of the app name: Kept/, m => !!m.keep],
  [/^Menu of the app name: Reset/, () => true], [/^Menu of the app name: Start again/, () => true], [/^Full, in the row of views$/, () => true], [/^The row of views$/, m => !!m.views], [/^Export$/, m => !!m.out],
];
/** `differ`: rows whose place in the suite is another one than in the table, each with its reason. */
export function faults(m: Mirror, rows: Row[], differ: Record<string, string> = {}): string[] {
  const bad: string[] = [], ids = new Map<string, Control>(), say = (t: string) => bad.push(`${m.id}: ${t}`);
  for (const c of m.controls) { if (ids.has(c.id)) say(`two controls with the id ${c.id}`); ids.set(c.id, c); }
  const s = m.start(), again = m.read(JSON.parse(JSON.stringify(s))); if (JSON.stringify(again) !== JSON.stringify(s)) say('read(what start() gave) is not the same state');
  for (const raw of [null, undefined, 7, 'x', [], {}, { work: 3, desk: 'q' }]) try { m.read(raw); } catch (e) { say(`read throws for ${JSON.stringify(raw)}: ${e}`); }
  // the strip can be another one in each view
  const v = m.controls.find(c => c.id === m.views), views = v?.kind === 'steps' ? v.steps(s, null).map((_, i) => v.set(s, i, null)) : [s];
  const strip = new Set(views.flatMap(q => [...m.strip(q, false), ...m.strip(q, true)])), panels = m.sections.flatMap(q => q.tabs.flatMap(t => t.controls)), out = m.out?.controls ?? [];
  for (const [where, l] of [['the strip', strip], ['a section', panels], ['the menu', m.menu], ['the export', out]] as const) for (const id of l) if (!ids.has(id)) say(`${where} names ${id}, and there is no such control`);
  for (const id of strip) if (['text', 'act', 'group', 'colour'].includes(ids.get(id)?.kind ?? '')) say(`${id} is ${ids.get(id)!.kind}: it cannot stand on the strip`);
  for (const id of m.out?.simple ?? []) if (!out.includes(id)) say(`Simple exports with ${id}, which is no control of the export`);
  if (!strip.has(m.first)) say(`${m.first} is the first, and it is not on the strip`);
  const twice = panels.filter((id, i) => panels.indexOf(id) !== i); if (twice.length) say(`in two places: ${twice.join(', ')}`);
  if (m.sections.length > 8) say(`${m.sections.length} sections: eight fit under a thumb`);
  for (const c of ids.values()) {
    if (!strip.has(c.id) && !panels.includes(c.id) && !m.menu.includes(c.id) && !out.includes(c.id) && c.id !== m.views) say(`no hand can reach ${c.id}`);
    if (c.lock && !m.locks?.some(l => l.id === c.lock)) say(`${c.id} has the lock ${c.lock}, which the app does not have`);
    if (c.kind === 'range' && c.min >= c.max) say(`${c.id}: from ${c.min} to ${c.max}`);
    if (c.kind === 'steps' && c.prepare && !m.jobs?.[c.prepare.job]) say(`${c.id} asks for the job ${c.prepare.job}, which is not there`);
    if (c.free && !c.held) say(`${c.id} can be set free, and does not say when it is held`);
    // what a hand can do before the first drawing gives a whole state
    if (c.there?.(s, null) ?? true) {
      if (c.kind === 'range') { const [a, b] = c.ends?.(s, null) ?? [c.min, c.max], v = c.get(s, null); if (!Number.isInteger(v) || v < a || v > b) say(`${c.id} stands at ${v}, not a whole number from ${a} to ${b}`); for (const q of [a, b, Math.round((a + b) / 2)]) { const t = c.set(s, q, null), g = c.get(t, null); if (g !== q) say(`${c.id} set to ${q} reads ${g}`); } }
      if (c.kind === 'steps') { const l = c.steps(s, null); l.forEach((q, i) => { if (q.off) return; const t = c.set(s, i, null), g = c.get(t, null), same = c.steps(t, null)[g]; if (g !== i && same?.id !== q.id) say(`${c.id} set to ${q.name} reads ${same?.name ?? g}`); }); }
      if (c.kind === 'switch') for (const q of [true, false]) if (c.get(c.set(s, q, null), null) !== q) say(`${c.id} does not switch to ${q}`);
      if (c.kind === 'mix') c.steps(s, null).forEach((_, i) => { const t = c.flip(s, i, null); if (c.on(c.flip(t, i, null), i, null) !== c.on(s, i, null)) say(`${c.id}: two taps on step ${i} are not none`); });
      if (c.kind === 'text') { const t = c.get(c.set(s, 'Rivers', null), null); if (!t.includes('Rivers')) say(`${c.id} does not keep the words`); }
    }
  }
  if (m.main?.job && !m.jobs?.[m.main.job]) say(`the main act is the job ${m.main.job}, which is not there`);
  if (!m.main === !m.sound) say('one of main and sound, not both and not none'); if (m.second === 'lock' && !(m.locks && m.locked && m.lock)) say('the lock needs locks, locked and lock');
  for (const [k, t] of Object.entries(m.takes ?? {})) if (!ids.has(t.go)) say(`it takes a ${k} and goes to ${t.go}, which is not there`);

  // ---- every row of the table has its place ----
  const named = (c: Control) => typeof c.name === 'string' ? c.name : c.name(s, null), by = (row: string) => [...ids.values()].filter(c => c.rows.includes(row));
  for (const c of ids.values()) for (const r of c.rows) if (rows.length && !rows.some(q => q.today === r)) say(`${c.id} stands for the row "${r}", which is not in SPEC.md`);
  const ownPlace = (p: string) => OWN.some(([re, has]) => re.test(p) && has(m));
  for (const r of rows) {
    const cs = by(r.today), why = differ[r.today];
    for (const p of [r.simple, r.advanced]) {
      if (p === '-' || p === 'Advanced only' || ownPlace(p) || (r.kind === 'act' && p.startsWith('Export') && m.out)) continue; if (!cs.length) { say(`lost: "${r.today}" (${p})`); break; } if (why) continue;
      const on = /^Strip: ([^,(]+)/.exec(p)?.[1].trim(), at = /^([^,:]+), ([^:]+): (.+)$/.exec(p);
      if (on) { if (!cs.some(c => strip.has(c.id) && named(c) === on)) say(`"${r.today}" is not on the strip as ${on}`); }
      else if (at) { const tab = m.sections.find(q => q.name === at[1])?.tabs.find(t => t.name === at[2]); if (!tab) say(`no tab "${at[1]}, ${at[2]}" for "${r.today}"`); else if (!cs.some(c => tab.controls.includes(c.id))) say(`"${r.today}" is not in ${at[1]}, ${at[2]}`); }
      else if (p.startsWith('Export')) { if (!cs.some(c => out.includes(c.id))) say(`"${r.today}" is not in the export`); }
      else if (p.startsWith('Menu of the app name')) { if (!cs.some(c => m.menu.includes(c.id))) say(`"${r.today}" is not in the menu`); }
      else if (/^(Tap|The act)/.test(p)) { if (!m.work.tap && !m.work.touch && !m.second) say(`"${r.today}": the picture does not answer a tap`); }
    }
  }
  for (const r of Object.keys(differ)) if (!rows.some(q => q.today === r)) say(`the reason for "${r}" has no row`);
  return bad;
}
