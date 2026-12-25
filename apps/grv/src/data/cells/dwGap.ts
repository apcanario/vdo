import { onsets, type CellDef } from "../../music/data.ts";

/** F4 (spec 10.3). Downtempo, Phrase: a short phrase, a bar of rest, one note on the last beat. */
export default {
  order: 69,
  name: "Gap",
  vibes: ["downtempo"],
  styles: ["phrase"],
  beats: 8,
  onsets: onsets([[0, 4, 1], [6, 2], [8, 6], [28, 2]]),
} satisfies CellDef;
