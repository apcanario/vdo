// What stands on the screen: the groove in motion. Jam: five lanes with the notes of the bar. Song: the parts by the sections. Harmony: the
// notes to slide on. The greys are those of the wrapper; the colour is here, one for each part. All sizes are px of the page.
import * as G from '#grv';
import type { Draw, Hand, Ink } from '../../contract.ts';
import { chooseSection, chordName, isLane, lane, MODES, NAME } from './controls.ts';
import { clock, groove } from './groove.ts';
import type { St } from './types.ts';

type Pen = CanvasRenderingContext2D; interface Box { x: number; y: number; w: number; h: number }
export const HUES: Record<G.Inst, string> = { drums: '#ff7a5c', bass: '#f2b134', synth: '#35b8a6', layer1: '#8b7cf6', layer2: '#4f9de8' };
const FACE = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif', TAU = Math.PI * 2, I = G.INSTRUMENTS, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), still = (s: St) => s.desk.still || (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
const rect = (g: Pen, b: Box, c: string) => { g.fillStyle = c; g.fillRect(b.x, b.y, b.w, b.h); };
function say(g: Pen, t: string, x: number, y: number, size: number, colour: string, o: { bold?: boolean; align?: CanvasTextAlign; room?: number } = {}) { g.font = `${o.bold ? 600 : 400} ${size}px ${FACE}`; const w = o.room ? g.measureText(t).width : 0; if (o.room && w > o.room) g.font = `${o.bold ? 600 : 400} ${Math.max(10, size * o.room / w)}px ${FACE}`; g.textAlign = o.align ?? 'left'; g.fillStyle = colour; g.fillText(t, x, y, o.room); }
/** Waiting for the next bar: a frame that breathes. */
const waiting = (g: Pen, b: Box, c: string, calm: boolean) => { g.save(); g.strokeStyle = c; g.lineWidth = 2; g.setLineDash([6, 5]); if (!calm) g.lineDashOffset = -performance.now() / 40; g.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2); g.restore(); };

// ---- where things are ----
/** Over an open panel on a phone there is little height: the foot goes, and what is left is for the notes. */
const low = (h: number) => h < 230, footOf = (h: number) => low(h) ? 0 : 38, gapOf = (h: number) => low(h) ? 3 : 6, headOf = (h: number) => low(h) ? 26 : 48;
export const lanesIn = (w: number, h: number): Box[] => { const G = gapOf(h), F = footOf(h), H = (h - F - G * (F ? 5 : 4)) / 5; return I.map((_, i) => ({ x: 0, y: i * (H + G), w, h: H })); };
const LABEL = (w: number) => clamp(w * .24, 78, 132);
export const gridIn = (w: number, h: number, n: number) => { const L = LABEL(w), HEAD = headOf(h), W = (w - L) / n, H = (h - footOf(h) - gapOf(h) - HEAD) / 5; return { L, heads: Array.from({ length: n }, (_, k): Box => ({ x: L + k * W + 3, y: 0, w: W - 6, h: HEAD - 6 })), cell: (i: number, k: number): Box => ({ x: L + k * W + 3, y: HEAD + i * H + 3, w: W - 6, h: H - 6 }) }; };
const padIn = (w: number, h: number): Box => ({ x: 0, y: headOf(h), w, h: h - headOf(h) - footOf(h) - gapOf(h) });

// ---- parts of a picture ----
export function plays(s: St, song: G.Song, i: G.Inst, k: number): string { const q = song.sections[k]; return i === 'drums' ? G.BEAT_NAMES[q.drums.preset].simple + (q.drums.grid ? ' +' : '') : i === 'bass' ? G.BASS_NAMES[q.bass.rhythm].simple : i === 'synth' ? G.SYNTH_NAMES[q.synth.rhythm].simple : MODES.find(m => m[0] === q[i].mode)![1]; }
/** The Drop as it is now: what is silent in the build, how far it is, and the drop itself. */
function dropping(s: St) {
  const d = groove.drop(), p = groove.pos, e = groove.live; if (!d || !e || !p.playing || d.phase === 'off') return null;
  const q = e.dropRecipe(), n = Math.max(1, d.length), last = d.phase === 'build' && d.barsLeft === 1, part = Math.max(0, groove.head(still(s))) / 16;
  return { phase: d.phase, far: d.phase === 'build' ? clamp((n - d.barsLeft + part) / n, 0, 1) : d.phase === 'wind' ? clamp((d.barsLeft - part) / n, 0, 1) : 1, hush: last && q.cliff === 'gap' ? q.cliffLength === 'beat' ? 12 : 8 : 16, out: (v?: G.Voice) => d.phase === 'build' && ((!!q.parts.hatsOut && (v === 'hat' || v === 'open')) || (!!q.parts.kickOut && last && v === 'kick')) };
}
/** Where Tone stood last, and when it was moved. */
let sweep = { v: 0, at: -1e9 };
const ROW: Record<G.Voice, number> = { open: 0, hat: 1, shaker: 2, perc: 3, clap: 4, kick: 5 };
/** The notes of a part in a box: a hit is a block that jumps, a note a bar that lights up while it sounds. */
function score(g: Pen, b: Box, notes: G.LaneNote[], hue: string, sounds: boolean, head: number, ink: Ink, d: ReturnType<typeof dropping> = null) {
  const u = b.w / 16, pitches = notes.flatMap(n => n.pitch ?? []), hi = Math.max(...pitches, 0), lo = Math.min(...pitches, 127), size = clamp(b.h / (hi - lo + 4), 3, 9);
  g.save(); g.beginPath(); g.rect(b.x, b.y, b.w, b.h); g.clip();
  for (const n of notes) {
    const on = sounds && !d?.out(n.voice) && n.step < (d?.hush ?? 16), at = n.step + n.shift, since = head < 0 ? 99 : head - at, len = n.voice ? 1 : n.len, now = on && since >= 0 && since < Math.max(1, len), hit = now ? Math.max(0, 1 - since / 1.6) : 0; g.fillStyle = on ? hue : ink.soft; g.globalAlpha = on ? now ? 1 : head < 0 ? .85 : .5 + .3 * n.vel : .3;
    if (n.voice) { const r = ROW[n.voice], H = b.h / 6, base = Math.min(u * .56, H * .84) * (n.voice === 'kick' ? 1.25 : 1) * (.6 + .4 * n.vel), z = base * (1 + .5 * hit), x = b.x + at * u + u * .42, y = b.y + (r + .5) * H; if (hit > .5) g.fillStyle = ink.mark; g.fillRect(x - z / 2, y - z / 2, z, z); }
    else { const y = b.y + (hi === lo ? b.h / 2 : size + (hi - n.pitch!) / (hi - lo) * (b.h - 2 * size)), W = Math.max(4, Math.min(16 - at, len) * u - 2), z = size * (1 + .5 * hit); if (hit > .6) g.fillStyle = ink.mark; g.fillRect(b.x + at * u + 1, y - z / 2, W, z); }
  }
  g.restore(); g.globalAlpha = 1;
}
/** The foot: the section and its chords, where the music is in them, and the Drop while one comes. */
function foot(g: Pen, w: number, h: number, s: St, ink: Ink) {
  const { song, section, step } = groove.chord(s), FOOT = 38, y = h - FOOT, k = groove.section(s), d = groove.drop(), rec = groove.recording(), p = groove.pos;
  const going = !!d && (d.phase !== 'off' || d.intent === 'on') && p.playing, next = groove.asked(s), tone = G.mixValue(song.mix!, 'sweep'), t0 = performance.now(); if (tone !== sweep.v) sweep = { v: tone, at: t0 };
  const waits = !p.playing ? '' : groove.loading(s) ? `${s.work.song.name}: next bar${d && d.phase !== 'off' ? ', and the drop ends' : ''}` : next !== k ? `${String.fromCharCode(65 + next)} ${song.sections[next].name}: ${going ? 'after the drop' : 'next bar'}` : t0 - sweep.at < 1600 ? tone === 0 ? 'Tone: open' : tone < 0 ? 'Tone: darker' : 'Tone: thinner, the low end goes' : '';
  const news = rec === 'armed' ? 'Recording starts with Play' : groove.fresh && groove.take && !p.playing ? `Take ${clock(groove.take.seconds)}: save it in Export` : ''; if (low(h) && !going && !groove.trouble && !news && !waits) return; rect(g, { x: 0, y, w, h: FOOT }, ink.plane); if (groove.trouble) { say(g, groove.trouble, w / 2, y + 24, 14, ink.ink, { align: 'center', room: w - 16 }); return; }
  if (waits) { say(g, waits, w / 2, y + 25, 15, ink.ink, { bold: true, align: 'center', room: w - 16 }); return; }
  if (going) { const n = Math.max(1, d.length), full = d.phase === 'on' ? 1 : d.phase === 'off' ? 0 : d.phase === 'wind' ? d.barsLeft / n : clamp((n - d.barsLeft + Math.max(0, groove.head(still(s))) / 16) / n, 0, 1); rect(g, { x: 0, y, w: w * full, h: FOOT }, '#f2b134'); const t = d.phase === 'off' ? 'Drop: from the next bar' : d.phase === 'build' ? d.intent === 'cancel' ? 'Drop: called off' : `Drop in ${d.barsLeft}` : d.phase === 'on' ? d.intent === 'off' ? 'Drop ends' : 'Drop' : `Down in ${d.barsLeft}`; for (const [x, z, c] of [[0, w * full, '#161618'], [w * full, w, ink.ink]] as const) { g.save(); g.beginPath(); g.rect(x, y, z, FOOT); g.clip(); say(g, t, w / 2, y + 25, 17, c, { bold: true, align: 'center' }); g.restore(); } return; }
  if (news) { say(g, news, w / 2, y + 25, 15, ink.ink, { bold: true, align: 'center', room: w - 16 }); return; }
  const name = `${String.fromCharCode(65 + k)}`, L = 40, R = 58; say(g, name, 14, y + 26, 20, ink.ink, { bold: true }); const total = section.chords.reduce((a, c) => a + c.bars, 0), W = w - L - R, names = G.degreeChords(song.key, song.mood); let x = L; const now = p.playing ? step % (total * 16) / 16 + (groove.head(still(s)) % 1) / 16 : -1; let from = 0;
  for (const c of section.chords) { const z = c.bars / total * W, on = now >= from && now < from + c.bars, t = names[c.degree]; rect(g, { x: x + 1, y: y + 7, w: z - 2, h: FOOT - 14 }, ink.shut); if (on) { g.globalAlpha = .3; rect(g, { x: x + 1, y: y + 7, w: (z - 2) * (now - from) / c.bars, h: FOOT - 14 }, ink.mark); g.globalAlpha = 1; } if (z > 24) { say(g, chordName(t.bass, t.label), x + 7, y + 24, 14, ink.ink, { room: z - 12 }); } x += z; from += c.bars; }
  if (rec !== 'off') { g.fillStyle = '#ff5a4d'; g.beginPath(); g.arc(w - 48, y + 19, 5, 0, TAU); g.fill(); say(g, clock(groove.seconds()), w - 8, y + 24, 14, ink.ink, { align: 'right' }); } else say(g, p.playing ? `${p.bar + 1}.${Math.floor(p.step / 4) + 1}` : `${song.bpm}`, w - 10, y + 25, 16, p.playing ? ink.ink : ink.soft, { align: 'right' });
}
const levels: Partial<Record<G.Inst, number>> = {};
function jam(g: Pen, w: number, h: number, s: St, ink: Ink, quiet: boolean) {
  const song = groove.song(s), k = groove.section(s), bar = groove.lanes(s), wait = groove.pending(s), L = LABEL(w), calm = still(s), head = quiet ? -1 : groove.head(calm), boxes = lanesIn(w, h), e = groove.live, d = quiet ? null : dropping(s), beat = calm ? .5 : 1 - (Math.max(0, head) % 4) / 4, floor = boxes[4].y + boxes[4].h;
  I.forEach((i, r) => {
    const b = boxes[r], on = bar.section === k ? bar.on[i] : song.sections[k].on[i], coming = wait.toggles.some(t => t.section === k && t.instrument === i), roll: Box = { x: b.x + L, y: b.y, w: b.w - L, h: b.h };
    rect(g, b, ink.shut); rect(g, { ...b, w: L }, on ? ink.plane : ink.shut);
    // while the drop is on, every lane that plays is lit, on the beat
    if (d?.phase === 'on' && on) { g.globalAlpha = .12 + .3 * beat; rect(g, b, HUES[i]); g.globalAlpha = 1; }
    // the strip of colour at the edge is as high as the part is loud
    if (on) { rect(g, { x: 0, y: b.y, w: 5, h: b.h }, ink.shut); const db = !quiet && head >= 0 && e?.ready && !calm ? e.instrumentLevel(i) : NaN, v = Number.isFinite(db) ? clamp((db + 48) / 40, 0, 1) : head >= 0 ? 1 : .35, was = levels[i] ?? v, z = levels[i] = v > was ? v : was + (v - was) * .18; rect(g, { x: 0, y: b.y + b.h * (1 - z), w: 5, h: b.h * z }, HUES[i]); }
    const mid = b.y + b.h / 2, tall = b.h >= 40; say(g, NAME[i], 14, tall ? mid - 1 : mid + 5, tall ? 15 : 13, on ? ink.ink : ink.soft, { bold: on, room: L - 18 }); if (tall) say(g, coming ? on ? 'off next bar' : 'on next bar' : on ? plays(s, song, i, k) : 'off', 14, mid + 16, 12.5, coming ? ink.ink : ink.soft, { room: L - 18 });
    for (let q = 1; q < 4; q++) rect(g, { x: roll.x + q * roll.w / 4, y: b.y, w: 1, h: b.h }, ink.plane); score(g, { x: roll.x + 4, y: b.y + (tall ? 5 : 2), w: roll.w - 8, h: b.h - (tall ? 10 : 4) }, bar.notes[i], HUES[i], on, head, ink, d); if (coming) waiting(g, b, HUES[i], calm);
  });
  // the build fills the picture from below, the way down empties it
  if (d && d.phase !== 'on') { g.globalAlpha = .18; rect(g, { x: 0, y: floor * (1 - d.far), w, h: floor * d.far }, '#f2b134'); g.globalAlpha = 1; }
  if (head >= 0) rect(g, { x: L + 4 + (w - L - 8) * head / 16, y: 0, w: 1.5, h: boxes[4].y + boxes[4].h }, ink.mark);
  if (s.desk.apart && groove.edits(s) !== k) { const t = `Changes go to ${String.fromCharCode(65 + groove.edits(s))}`; g.font = `600 13px ${FACE}`; const z = g.measureText(t).width + 16; rect(g, { x: w - z, y: 0, w: z, h: 24 }, ink.mark); say(g, t, w - 8, 17, 13, ink.shut, { bold: true, align: 'right' }); }
}
function grid(g: Pen, w: number, h: number, s: St, ink: Ink) {
  const song = groove.song(s), now = groove.section(s), next = groove.asked(s), bar = groove.lanes(s), wait = groove.pending(s), calm = still(s), head = groove.head(calm), at = gridIn(w, h, song.sections.length), heard = groove.live && !groove.loading(s) ? groove.live.getSong() : song;
  song.sections.forEach((q, k) => { const b = at.heads[k], on = k === now; rect(g, b, on ? ink.mark : ink.plane); say(g, String.fromCharCode(65 + k), b.x + b.w / 2, b.y + (low(h) ? 16 : 20), low(h) ? 14 : 17, on ? ink.shut : ink.ink, { bold: true, align: 'center' }); if (!low(h)) say(g, k === next && k !== now ? 'next bar' : q.name, b.x + b.w / 2, b.y + 35, 12, on ? ink.shut : ink.soft, { align: 'center', room: b.w - 6 }); if (k === next && k !== now) waiting(g, b, ink.mark, calm); });
  I.forEach((i, r) => { const a = at.cell(r, 0); say(g, NAME[i], 4, a.y + a.h / 2 + 5, 15, ink.ink, { room: at.L - 10 });
    song.sections.forEach((_, k) => { const b = at.cell(r, k), on = heard.sections[k]?.on[i], live = k === now; rect(g, b, on ? HUES[i] : ink.shut); g.globalAlpha = on ? live ? .78 : .42 : 0; rect(g, b, ink.shut); g.globalAlpha = 1; if (live) score(g, { x: b.x + 3, y: b.y + 4, w: b.w - 6, h: b.h - 8 }, bar.notes[i], HUES[i], !!on, head, ink); if (live && head >= 0 && on) rect(g, { x: b.x + 3 + (b.w - 6) * head / 16, y: b.y, w: 1.5, h: b.h }, ink.mark); if (wait.toggles.some(t => t.section === k && t.instrument === i)) waiting(g, b, HUES[i], calm); }); });
}
const tracks: { height: number; expression: number; t: number }[] = [];
function harmony(g: Pen, w: number, h: number, s: St, ink: Ink) {
  const { song, chord, remaining, section, step } = groove.chord(s), b = padIn(w, h), l = G.harmonyLanes(chord, G.scalePitchClasses(song.key, song.mood)), bands = G.laneBands(l), calm = still(s), f = groove.finger, p = f ?? groove.live?.harmonyState().pos ?? null, hit = p ? G.laneIndexAt(l, p.height) : -1, after = G.chordAt(song, section, step + remaining).chord, more = section.chords.length > 1;
  const little = low(h); say(g, chordName(chord.notes[0], chord.label), 4, little ? 18 : 33, little ? 17 : 30, ink.ink, { bold: true }); if (more) say(g, `${chordName(after.notes[0], after.label)} in ${Math.ceil(remaining / 4)}`, w - 4, little ? 17 : 31, little ? 14 : 17, ink.soft, { align: 'right' });
  const beat = groove.pos.playing && !calm ? 1 - (groove.head(false) % 4) / 4 : 0;
  l.forEach((n, i) => { const y = b.y + (1 - bands[i].hi) * b.h, z = (bands[i].hi - bands[i].lo) * b.h - 3, on = i === hit; rect(g, { x: 0, y, w, h: z }, on ? '#35b8a6' : n.wide ? ink.plane : ink.shut); if (!on && n.wide && beat) { g.globalAlpha = .1 * beat; rect(g, { x: 0, y, w, h: z }, '#35b8a6'); g.globalAlpha = 1; } if (n.wide) { say(g, G.NOTE_NAMES[n.midi % 12], 14, y + z / 2 + (little ? 5 : 8), little ? 14 : 22, on ? '#161618' : ink.ink, { bold: true }); if (!little) say(g, n.role ?? '', 54, y + z / 2 + 7, 13, on ? '#161618' : ink.soft); } });
  const t = performance.now(); if (f && !calm) tracks.push({ ...f, t }); while (tracks.length && t - tracks[0].t > 420) tracks.shift(); if (calm) tracks.length = 0; const X = (q: { expression: number }) => q.expression * w, Y = (q: { height: number }) => b.y + (1 - q.height) * b.h;
  for (const q of tracks) { g.globalAlpha = .35 * (1 - (t - q.t) / 420); g.fillStyle = ink.mark; g.beginPath(); g.arc(X(q), Y(q), 12, 0, TAU); g.fill(); } g.globalAlpha = 1;
  // who follows the finger, or why nothing is heard
  const on = section.on, F = s.desk.follow, by = { generative: 'lead', arp: 'arp', pad: 'pad', drone: 'pad' } as const, who = I.filter(i => i === 'synth' ? on.synth && F.synth : (i === 'layer1' || i === 'layer2') && on[i] && F[by[section[i].mode]]).map(i => NAME[i]);
  const hint = !groove.playing() ? 'Press Play to hear it' : !who.length ? 'No part that follows is on' : `${who.join(', ')} ${who.length > 1 ? 'follow' : 'follows'}`; if (!little || !groove.playing()) say(g, hint, w / 2, little ? 17 : 31, 13, ink.soft, { align: 'center', room: w * .4 });
  if (p) { g.fillStyle = ink.mark; g.beginPath(); g.arc(X(p), Y(p), f ? 17 : 11, 0, TAU); g.fill(); }
}

/** The size that a finger is measured against, px of the page. */
let size: [number, number] = [360, 420];
export function draw(d: Draw<St>): null {
  const g = d.g as Pen, kept = d.for === 'kept', k = kept ? d.w / 330 : d.t === 0 ? 1 : Math.min(3, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1), w = d.w / k, h = d.h / k; g.save(); g.scale(k, k); g.textBaseline = 'alphabetic'; if (!kept && d.t) size = [w, h];
  if (kept) jam(g, w, h, d.s, d.ink, true); else if (d.s.desk.view === 'song') grid(g, w, h, d.s, d.ink); else if (d.s.desk.view === 'harmony') harmony(g, w, h, d.s, d.ink); else jam(g, w, h, d.s, d.ink, false);
  if (!kept) foot(g, w, h, d.s, d.ink); g.restore(); return null;
}

// ---- a finger ----
const inside = (b: Box, x: number, y: number) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h, OPENS: Record<G.Inst, string> = { drums: 'drums-beat', bass: 'bass-rhythm', synth: 'synth-rhythm', layer1: 'layer1-mode', layer2: 'layer2-mode' };
type H = Hand<St, null>; interface Finger { x: number; y: number; far: boolean; pad: boolean; tap: ((h: H) => void) | null; clock: number }
const down = new Map<number, Finger>();
/** What a tap at a place does, and what a hold opens. */
export function under(s: St, x: number, y: number, w: number, h: number): { tap: (hand: H) => void; hold?: string } | null {
  if (s.desk.view === 'jam') { const r = lanesIn(w, h).findIndex(b => inside({ ...b, h: b.h + gapOf(h) }, x, y)); return r < 0 ? null : { tap: q => q.put(z => { const k = groove.section(z); return lane(z, I[r], !isLane(z, I[r], k), k); }), hold: OPENS[I[r]] }; }
  if (s.desk.view === 'song') { const n = s.work.song.sections.length, at = gridIn(w, h, n), k = Math.floor((x - at.L) / ((w - at.L) / n)); if (y < headOf(h)) return k >= 0 && k < n ? { tap: q => q.put(z => chooseSection(z, k)), hold: 'section-do' } : null; const r = I.findIndex((_, i) => { const b = at.cell(i, 0); return y >= b.y - 3 && y < b.y + b.h + 3; }); if (r < 0) return null; return k < 0 ? { tap: q => q.go(OPENS[I[r]]) } : { tap: q => q.put(z => lane(z, I[r], !isLane(z, I[r], k), k)), hold: OPENS[I[r]] }; }
  return null;
}
const place = (x: number, y: number) => { const b = padIn(...size); return { height: clamp(1 - (y - b.y) / b.h, 0, 1), expression: clamp(x / b.w, 0, 1) }; };
export const touch = {
  on: () => true,
  down(id: number, u: number, c: number, hand: H) {
    const x = u * size[0], y = c * size[1], f: Finger = { x, y, far: false, pad: false, tap: null, clock: 0 }; down.set(id, f);
    if (hand.s.desk.view === 'harmony') { if (y >= headOf(size[1]) - 8 && ![...down.values()].some(q => q.pad)) { f.pad = true; groove.press(place(x, y)); hand.draw(); } return; }
    const q = under(hand.s, x, y, ...size); if (!q) return; f.tap = q.tap; if (q.hold) f.clock = window.setTimeout(() => { f.tap = null; hand.go(q.hold!); }, 480);
  },
  move(id: number, u: number, c: number, hand: H) { const f = down.get(id); if (!f) return; const x = u * size[0], y = c * size[1]; if (f.pad) { groove.press(place(x, y)); if (!groove.playing()) hand.draw(); return; } if (!f.far && Math.hypot(x - f.x, y - f.y) > 14) { f.far = true; f.tap = null; clearTimeout(f.clock); } },
  up(id: number, hand: H) { const f = down.get(id); if (!f) return; down.delete(id); clearTimeout(f.clock); if (f.pad) { groove.lift(hand); hand.draw(); } else f.tap?.(hand); },
};
