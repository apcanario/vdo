// The letters that the tests find wrong beyond the old limits of the sliders, at settings from fixed seeds, and what they find there.
// The tests are red when any other letter is wrong, when one of these is wrong in another way, and when one is right again: then take it
// out of the list. No setting of the list lies inside the old limits (old-range.ts); there the tests have bounds of their own.
// Not each letter of the list looks wrong: at the square stops, full Corners take the curves of serifs, and that is a lot of a hairline letter.
import type { Setting } from './types.ts';
import LIST from './known.json' with { type: 'json' };

export interface Known { at: number; wrong: { c: string; why: string }[]; setting: Setting } // at: the number of the setting in its test, from 0
export const KNOWN: Record<string, Known[]> = LIST;

/** What a test found at one setting: the letters that it looked at, and what is wrong with some of them. */
export interface Found { s: Setting; asked: string[]; bad: { c: string; why: string }[] }

/** What is not as the list says, one line for each. Nothing: the test is green. */
export function against(list: Known[], found: Found[]): string[] {
  return found.flatMap(({ s, asked, bad }, at) => {
    const k = list.find(k => k.at === at), wrong = k?.wrong ?? [];
    if (k && Object.entries(k.setting).some(([key, v]) => s[key as keyof Setting] !== v)) return [`Setting ${at} is another one than in known.json: the seeds or the sliders changed, so the list must be made again.`];
    return [
      ...bad.flatMap(({ c, why }) => { const w = wrong.find(w => w.c === c); return !w ? [`NEW, setting ${at}: ${c}: ${why} at ${JSON.stringify(s)}`] : w.why !== why ? [`ANOTHER FAULT, setting ${at}: ${c}: ${why}, and the list says: ${w.why}`] : []; }),
      ...wrong.filter(({ c }) => asked.includes(c) && !bad.some(b => b.c === c)).map(({ c }) => `REPAIRED, setting ${at}: ${c}. Take it out of known.json.`),
    ];
  });
}
/** The list that would make a test green, to compare or to take over. */
export const listOf = (found: Found[]): Known[] => found.flatMap(({ s, bad }, at) => bad.length ? [{ at, wrong: bad, setting: s }] : []);
