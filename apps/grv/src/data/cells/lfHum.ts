import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Lo-fi, Phrase: hummed notes behind the beat. */
export default {
  order: 67,
  name: "Hum",
  vibes: ["loFi"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[1, 3, 1], [6, 2], [9, 4], [17, 2, 1], [21, 2], [25, 4]]),
} satisfies CellDef;
