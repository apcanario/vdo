import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Progressive, Phrase: the line enters off the beat and settles on long notes. */
export default {
  order: 49,
  name: "Late",
  vibes: ["progressive"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[2, 4, 1], [8, 4], [14, 2], [16, 6, 1], [24, 6]]),
} satisfies CellDef;
