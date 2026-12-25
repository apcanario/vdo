import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Melodic techno, Phrase: a run of eighths up to a long note, then a shorter reply. */
export default {
  order: 29,
  name: "Arc",
  vibes: ["melodicTechno"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[0, 2, 1], [4, 2], [6, 2], [8, 2], [10, 2], [12, 4], [16, 4, 1], [22, 2], [24, 4]]),
} satisfies CellDef;
