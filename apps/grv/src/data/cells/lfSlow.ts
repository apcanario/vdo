import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Lo-fi, Phrase: a slow start on the second beat, a late answer. */
export default {
  order: 68,
  name: "Slow",
  vibes: ["loFi"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[5, 3, 1], [9, 5], [17, 4, 1], [25, 3], [29, 2]]),
} satisfies CellDef;
