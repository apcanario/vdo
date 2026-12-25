import { onsets, type CellDef } from "../../music/data.ts";

/** F7 (spec 10.2). Signature, Hook: four notes, three quick in bar 1, one held in bar 2, much rest. */
export default {
  order: 94,
  name: "Spare",
  vibes: ["signature"],
  styles: ["hook"],
  beats: 8,
  onsets: onsets([[0, 1, 1], [4, 1], [7, 1], [20, 3]]),
} satisfies CellDef;
