import { onsets, type CellDef } from "../../music/data.ts";

/** F3 (spec 10.3). Drum and bass, Phrase: two bars of half-time long notes. */
export default {
  order: 15,
  name: "Hold",
  vibes: ["drumAndBass"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[0, 8, 1], [10, 6], [16, 12, 1]]),
} satisfies CellDef;
