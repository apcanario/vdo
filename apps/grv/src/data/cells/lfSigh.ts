import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Lo-fi, Phrase: a late sigh down, a lazy answer. */
export default {
  order: 65,
  name: "Sigh",
  vibes: ["loFi"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[2, 4, 1], [9, 3], [13, 2], [17, 3, 1], [21, 3], [25, 6]]),
} satisfies CellDef;
