import { onsets, type CellDef } from "../../music/data.ts";

/** F3 (spec 10.3). Drum and bass, Phrase: two bars of half-time long notes. */
export default {
  order: 16,
  name: "Three long",
  vibes: ["drumAndBass"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[0, 6, 1], [6, 4], [12, 4], [16, 8, 1], [26, 4]]),
} satisfies CellDef;
