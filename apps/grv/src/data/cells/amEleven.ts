import { onsets, type CellDef } from "../../music/data.ts";

/** F3 (spec 10.3). Ambient, Drift: sparse long notes over a cell of 11 beats, so cells of 7, 11 and 13 never line up. */
export default {
  order: 23,
  name: "Eleven",
  vibes: ["ambient"],
  styles: ["drift"],
  beats: 11,
  onsets: onsets([[0, 16, 1], [24, 12]]),
} satisfies CellDef;
