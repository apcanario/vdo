import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Downtempo, Phrase: a call, a long gap, one note answering. */
export default {
  order: 70,
  name: "Call",
  vibes: ["downtempo"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[0, 3, 1], [4, 2], [8, 4], [24, 4, 1]]),
} satisfies CellDef;
