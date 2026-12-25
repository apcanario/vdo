import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Lo-fi, Phrase: a line dragging behind the beat, held at the end. */
export default {
  order: 64,
  name: "Drag",
  vibes: ["loFi"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[1, 2, 1], [5, 3], [10, 2], [13, 3], [17, 6, 1], [26, 4]]),
} satisfies CellDef;
