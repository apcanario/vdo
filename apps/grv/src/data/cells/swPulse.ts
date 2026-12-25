import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Synthwave, Hook: three eighths, a gap, three more. */
export default {
  order: 78,
  name: "Pulse",
  vibes: ["synthwave"],
  styles: ["hook"],
  beats: 4,
  onsets: onsets([[0, 2, 1], [2, 2], [4, 2], [8, 2, 1], [10, 2], [12, 2]]),
} satisfies CellDef;
