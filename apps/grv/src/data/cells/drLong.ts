import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Drone, Drift: one tone held all but the last half bar. */
export default {
  order: 84,
  name: "Long",
  vibes: ["drone"],
  styles: ["drift"],
  beats: 8,
  onsets: onsets([[0, 24, 1]]),
} satisfies CellDef;
