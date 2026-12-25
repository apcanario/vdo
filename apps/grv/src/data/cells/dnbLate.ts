import { onsets, type CellDef } from "../../music/data.ts";

/** F3 (spec 10.3). Drum and bass, Phrase: two bars of half-time long notes. */
export default {
  order: 18,
  name: "Late",
  vibes: ["drumAndBass"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[4, 8, 1], [12, 4], [16, 4], [20, 10, 1]]),
} satisfies CellDef;
