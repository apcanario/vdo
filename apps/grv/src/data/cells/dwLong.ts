import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Downtempo, Phrase: one long note, a gap, a short answer. */
export default {
  order: 74,
  name: "Long",
  vibes: ["downtempo"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[0, 8, 1], [16, 2, 1], [18, 2], [20, 6]]),
} satisfies CellDef;
