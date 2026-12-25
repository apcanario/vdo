import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Drone, Drift: one tone from the third beat, held to the next cell. */
export default {
  order: 86,
  name: "Mid",
  vibes: ["drone"],
  styles: ["drift"],
  beats: 8,
  onsets: onsets([[8, 22, 1]]),
} satisfies CellDef;
