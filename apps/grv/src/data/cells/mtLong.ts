import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Melodic techno, Phrase: long notes joined by short ones. */
export default {
  order: 31,
  name: "Long",
  vibes: ["melodicTechno"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[0, 6, 1], [6, 2], [8, 6], [16, 4, 1], [20, 2], [22, 2], [24, 6]]),
} satisfies CellDef;
