import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Lo-fi, Phrase: a long note leaning on the beat, a late reply. */
export default {
  order: 66,
  name: "Lean",
  vibes: ["loFi"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[1, 5, 1], [9, 2], [11, 3], [18, 3, 1], [22, 2], [26, 4]]),
} satisfies CellDef;
