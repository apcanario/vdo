import { onsets, type CellDef } from "../../music/data.ts";

/** F3 (spec 10.3). Drum and bass, Phrase: two bars of half-time long notes. */
export default {
  order: 17,
  name: "Swell",
  vibes: ["drumAndBass"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[0, 12, 1], [14, 2], [16, 6, 1], [24, 6]]),
} satisfies CellDef;
