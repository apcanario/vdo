import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Melodic techno, Phrase: two bars of eighths and quarters that keep moving, for an 8-bar line climbing to one peak. */
export default {
  order: 27,
  name: "Climb",
  vibes: ["melodicTechno"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[0, 2, 1], [2, 2], [4, 2], [6, 2], [8, 4], [16, 2, 1], [18, 2], [20, 4], [26, 4]]),
} satisfies CellDef;
