import { onsets, type CellDef } from "../../music/data.ts";

/** F3 (spec 10.3). Ambient, Drift: sparse long notes over a cell of 7 beats, so cells of 7, 11 and 13 never line up. */
export default {
  order: 22,
  name: "Seven late",
  vibes: ["ambient"],
  styles: ["drift"],
  beats: 7,
  onsets: onsets([[4, 12, 1], [20, 8]]),
} satisfies CellDef;
