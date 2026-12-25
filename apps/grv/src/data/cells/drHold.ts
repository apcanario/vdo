import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Drone, Drift: one tone held near two bars. */
export default {
  order: 81,
  name: "Hold",
  vibes: ["drone"],
  styles: ["drift"],
  beats: 8,
  onsets: onsets([[0, 28, 1]]),
} satisfies CellDef;
