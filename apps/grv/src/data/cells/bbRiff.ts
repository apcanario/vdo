import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Breakbeat, Hook: a riff that runs to the third beat, answered by a long note. */
export default {
  order: 59,
  name: "Riff",
  vibes: ["breakbeat"],
  styles: ["hook"],
  beats: 8,
  onsets: onsets([[0, 2, 1], [4, 1], [6, 1], [8, 2], [14, 1], [16, 3, 1], [22, 1], [24, 2]]),
} satisfies CellDef;
