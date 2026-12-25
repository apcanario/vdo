import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Melodic techno, Phrase: quarters and eighths, the second bar ending long. */
export default {
  order: 30,
  name: "Step",
  vibes: ["melodicTechno"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[0, 4, 1], [4, 2], [6, 2], [8, 4], [14, 2], [16, 2, 1], [18, 2], [20, 2], [22, 2], [24, 6]]),
} satisfies CellDef;
