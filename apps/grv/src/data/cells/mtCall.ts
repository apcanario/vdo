import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Melodic techno, Phrase: a call in bar 1, a held answer in bar 2. */
export default {
  order: 28,
  name: "Call",
  vibes: ["melodicTechno"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[0, 3, 1], [3, 1], [4, 4], [10, 2], [12, 4], [16, 2, 1], [20, 2], [22, 2], [24, 6]]),
} satisfies CellDef;
