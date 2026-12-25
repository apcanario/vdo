/**
 * Colour (F5, spec 10.4): a five-stop strip that moves the song's mood from darker to brighter around the vibe's own
 * mood, the root unchanged. Pure: no audio dependency.
 *
 * The moods are ranked by their scale's brightness (Phrygian, then natural minor, Dorian, major: each a raised degree
 * brighter than the one before). Stop 0 is the home mood (the vibe's own, or the song's when it has no colour yet);
 * stop -1 and -2 are one and two ranks darker, +1 and +2 brighter. A stop past the darkest or brightest rank, or outside
 * the style's `colour` clamp, has no mood: it is shown and cannot be chosen. Between moods of one rank (minor and
 * House) the one with the home mood's voicing is taken.
 */
import { MOODS, MOOD_TABLE, type Mood, type ScaleName } from "./scales.ts";

/** The stops, darkest first. */
export const COLOUR_STOPS = [-2, -1, 0, 1, 2] as const;
export type ColourStop = (typeof COLOUR_STOPS)[number];

/** A style's clamp: the darkest and brightest stop it allows, lowest first, 0 between them. */
export type ColourClamp = [number, number];

/** Brightness rank of each scale. */
export const SCALE_BRIGHTNESS: Record<ScaleName, number> = { phrygian: 0, minor: 1, dorian: 2, major: 3 };

export function isColourStop(n: unknown): n is ColourStop {
  return typeof n === "number" && (COLOUR_STOPS as readonly number[]).includes(n);
}

/** A clamp as a style file may write it: two whole stops in -2..2, low first, 0 between them. */
export function validClamp(c: unknown): c is ColourClamp {
  return Array.isArray(c) && c.length === 2 && c.every((s) => isColourStop(s)) && c[0] <= 0 && 0 <= c[1];
}

/** The mood of each stop (darkest first) around `home`, or null where the stop has none. */
export function colourMoods(home: Mood, clamp?: ColourClamp): (Mood | null)[] {
  const own = MOOD_TABLE[home];
  const rank = SCALE_BRIGHTNESS[own.scale];
  return COLOUR_STOPS.map((stop) => {
    if (stop === 0) return home;
    if (clamp && (stop < clamp[0] || stop > clamp[1])) return null;
    const at = MOODS.filter((m) => SCALE_BRIGHTNESS[MOOD_TABLE[m].scale] === rank + stop);
    if (!at.length) return null;
    return at.find((m) => MOOD_TABLE[m].voicing === own.voicing) ?? at[0];
  });
}

/** The mood a stop gives around `home`, or null. */
export function colourMood(home: Mood, stop: number, clamp?: ColourClamp): Mood | null {
  return isColourStop(stop) ? colourMoods(home, clamp)[stop + 2] : null;
}

/** A song's colour: the home mood and the stop it plays. Old songs (no colour) are at stop 0 of their own mood. */
export function songColour(song: { mood: Mood; colour?: { home: Mood; stop: number } }): { home: Mood; stop: number } {
  return song.colour ? { home: song.colour.home, stop: song.colour.stop } : { home: song.mood, stop: 0 };
}
