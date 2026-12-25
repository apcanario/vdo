import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Drone, Drift: one tone held from the second beat. */
export default {
  order: 82,
  name: "Late",
  vibes: ["drone"],
  styles: ["drift"],
  beats: 8,
  onsets: onsets([[4, 26, 1]]),
} satisfies CellDef;
