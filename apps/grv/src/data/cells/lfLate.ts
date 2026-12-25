import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Lo-fi, Phrase: each note a sixteenth behind its beat, a long one to close. */
export default {
  order: 63,
  name: "Late",
  vibes: ["loFi"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[1, 3, 1], [5, 2], [9, 6], [17, 3, 1], [22, 2], [25, 5]]),
} satisfies CellDef;
