import { onsets, type CellDef } from "../../music/data.ts";

/** F7 (spec 10.2). Signature, Hook: four notes, the first off the beat, the last held over bar 2's downbeat. */
export default {
  order: 92,
  name: "Lift",
  vibes: ["signature"],
  styles: ["hook"],
  beats: 8,
  onsets: onsets([[2, 1], [6, 1, 1], [10, 1], [16, 4]]),
} satisfies CellDef;
