// The breath clock (SPEC §3). Pure: no audio, no DOM, no clock of its own. The caller gives the time.
// A pattern is a list of phases { kind: 'in' | 'hold' | 'out', sec, word }. One cycle = the sum of the phase lengths.
const P = (name, list, optional = false) => ({ name, optional, phases: list.map(([kind, sec, word]) => ({ kind, sec, word })) });
export const PATTERNS = {
  settle: P('Settle', [['in', 4, 'in'], ['out', 6, 'out']]),
  sigh:   P('Sigh', [['in', 2.5, 'in'], ['in', 1, 'a little more'], ['out', 6.5, 'long out']]),
  small:  P('Small', [['in', 3, 'small in'], ['out', 5, 'slow out']]),
  box:    P('Box', [['in', 4, 'in'], ['hold', 4, 'hold'], ['out', 4, 'out'], ['hold', 4, 'hold']], true),
  478:    P('4-7-8', [['in', 4, 'in'], ['hold', 7, 'hold'], ['out', 8, 'out']], true),
};
// The order of the SPEC table, for the chips ('478' is an integer-like key, so object order would put it first).
export const ORDER = ['settle', 'sigh', 'small', 'box', '478'];
export const DEFAULT = 'settle';
export const pattern = id => PATTERNS[id] ?? PATTERNS[DEFAULT];
export const cycle = id => pattern(id).phases.reduce((a, p) => a + p.sec, 0);

// Each phase with its start and its "size" at start and end. "size" rises from 0 to 1 over a run of `in` phases,
// stays in a hold, falls from 1 to 0 over a run of `out` phases, in proportion to time. Linear, so Settle gives
// the curve the melody had before this module (up 4 s, down 6 s).
const cache = new Map();
function plan(id) {
  const p = pattern(id); if (cache.has(p)) return cache.get(p);
  const ph = p.phases, out = []; let t = 0, s = 0;
  for (let i = 0; i < ph.length; i++) {
    const { kind, sec } = ph[i]; let from = s, to = s;
    if (kind !== 'hold') {
      let a = i, b = i; while (a > 0 && ph[a - 1].kind === kind) a--; while (b < ph.length - 1 && ph[b + 1].kind === kind) b++;
      let run = 0, before = 0; for (let k = a; k <= b; k++) { run += ph[k].sec; if (k < i) before += ph[k].sec; }
      const goal = kind === 'in' ? 1 : 0, start = kind === 'in' ? 0 : 1;
      from = start + (goal - start) * before / run; to = start + (goal - start) * (before + sec) / run;
    }
    out.push({ ...ph[i], start: t, from, to }); t += sec; s = to;
  }
  cache.set(p, out); return out;
}

// For a pattern and a time in seconds (any value; it wraps by the cycle): phase index, progress 0..1, kind, word, size 0..1,
// and count: the second of the phase the guide shows, 1, 2, 3 … up to the phase length rounded up (2.5 s counts 1, 2, 3).
export function at(id, time) {
  const c = cycle(id), t = ((time % c) + c) % c, ph = plan(id);
  let i = ph.length - 1; while (i > 0 && t < ph[i].start) i--;
  const p = ph[i], progress = Math.min(1, (t - p.start) / p.sec);
  return { index: i, progress, kind: p.kind, word: p.word, size: p.from + (p.to - p.from) * progress,
    count: Math.min(Math.ceil(p.sec), 1 + Math.floor(t - p.start)) };
}
export const size = (id, time) => at(id, time).size;

// The breakpoints of "size" over one cycle, [[seconds, size], ...] from 0 to the cycle length. Between two points
// "size" is a straight line, so audio code can follow it with linear ramps.
export const curve = id => [...plan(id).map(p => [p.start, p.from]), [cycle(id), plan(id).at(-1).to]];

// Melody steps in one cycle: the mood's steps × cycle ÷ 10, rounded to an even number. A mood that counts in groups gives
// its group (3, 4, 6 or 8): then the count is the nearest multiple of the group, at least two groups. A step is never
// shorter than MIN_STEP (16th notes at 120 beats a minute, SPEC §15): over that, the count drops to the multiple below.
export const MIN_STEP = 0.12;
export const steps = (moodSteps, id, group = 2) => { const g = [3, 4, 6, 8].includes(group) ? group : 2, c = cycle(id);
  const n = Math.max(g === 2 ? 0 : 2 * g, g * Math.round(moodSteps * c / (10 * g)));
  return Math.min(n, Math.max(g, g * Math.floor(c / (MIN_STEP * g) + 1e-9))); };

// What each step of a cycle may play: 'play' (anything), 'ding' (the first step of a hold: only a ding), 'rest' (silent, in a hold).
export function marks(id, n) {
  const c = cycle(id), out = []; let held = -1;
  for (let s = 0; s < n; s++) {
    const { kind, index } = at(id, s * c / n);
    if (kind !== 'hold') { out.push('play'); held = -1; } else { out.push(held === index ? 'rest' : 'ding'); held = index; }
  }
  return out;
}

// Breathe by need (SPEC §11.3): four cards, each a pattern and a fixed length in minutes. Box and 4-7-8 stay above,
// with their tests; no card reaches them. Lengths: Balban et al. 2023, Bentley et al. 2023; Sleep's 10 minutes is a
// design choice with no study behind it.
export const NEEDS = {
  panic: { name: 'Panic',     line: 'Small, slow breaths through the nose. No deep breath.', pattern: 'small',  min: 5 },
  calm:  { name: 'Calm down', line: 'Two breaths in, one long breath out.',                  pattern: 'sigh',   min: 5 },
  unwind:{ name: 'Unwind',    line: 'In for 4, out for 6. Slow and even.',                   pattern: 'settle', min: 5 },
  sleep: { name: 'Sleep',     line: 'Long, slow out. The sound fades.',                      pattern: 'settle', min: 10 },
};
export const NEED_ORDER = ['panic', 'calm', 'unwind', 'sleep'];
