import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Melodic techno, Phrase: the line starts on the off-eighth and pushes into each bar. */
export default {
  order: 32,
  name: "Push",
  vibes: ["melodicTechno"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[2, 2, 1], [4, 2], [6, 4], [12, 2], [14, 2], [18, 2, 1], [20, 4], [26, 4]]),
} satisfies CellDef;
