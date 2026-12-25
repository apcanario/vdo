import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Drone, Drift: one tone held from just after the top. */
export default {
  order: 85,
  name: "Swell",
  vibes: ["drone"],
  styles: ["drift"],
  beats: 8,
  onsets: onsets([[2, 28, 1]]),
} satisfies CellDef;
