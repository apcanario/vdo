import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Drone, Drift: one tone held the whole two bars but its last half beat. */
export default {
  order: 83,
  name: "Full",
  vibes: ["drone"],
  styles: ["drift"],
  beats: 8,
  onsets: onsets([[0, 30, 1]]),
} satisfies CellDef;
