import { onsets, type CellDef } from "../../music/data.ts";

/** F3 (spec 10.3). Drum and bass, Phrase: two bars of half-time long notes. */
export default {
  order: 20,
  name: "Tail",
  vibes: ["drumAndBass"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[0, 10, 1], [12, 2], [14, 2], [16, 14, 1]]),
} satisfies CellDef;
