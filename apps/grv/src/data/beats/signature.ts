import { row, type BeatDef } from "../../music/data.ts";

/** F7 (spec 10.2): Signature, Thump (the kick on every beat) plus a quiet closed hat on every offbeat. No clap, no fills. */
export default {
  order: 1.6,
  name: "Signature",
  simple: "Signature",
  swing: 0,
  grid: {
    kick: row({ 0: 1, 4: 1, 8: 1, 12: 1 }),
    clap: row({}),
    hat: row({ 2: 0.3, 6: 0.3, 10: 0.3, 14: 0.3 }),
    open: row({}),
  },
} satisfies BeatDef;
