import { onsets, type CellDef } from "../../music/data.ts";

/** F3 (spec 10.3). Drum and bass, Phrase: two bars of half-time long notes. */
export default {
  order: 19,
  name: "Step down",
  vibes: ["drumAndBass"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[0, 4, 1], [6, 8], [16, 6, 1], [22, 2], [24, 6]]),
} satisfies CellDef;
