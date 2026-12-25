import { onsets, type CellDef } from "../../music/data.ts";

/** F3 (spec 10.3). Ambient, Drift: sparse long notes over a cell of 13 beats, so cells of 7, 11 and 13 never line up. */
export default {
  order: 26,
  name: "Thirteen far",
  vibes: ["ambient"],
  styles: ["drift"],
  beats: 13,
  onsets: onsets([[6, 24, 1], [38, 10]]),
} satisfies CellDef;
