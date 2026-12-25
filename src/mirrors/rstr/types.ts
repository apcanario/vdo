import type { Facet, FileKind, Format, Level, LogoTarget, OwnFile, Scene, Shelf, Size, Spec } from '#rstr';
import type { State } from '../../contract.ts';

/** How the hand works on a design: no step of undo. */
export interface Desk {
  locks: Record<Facet, boolean>;
  /** The seven layouts on the strip, and what they were looked for with. */
  near: { of: string; seeds: number[] } | null;
  any: boolean; shelf: Shelf | null;
  /** Which graphic is tuned, which layer, which photo, which colour of the logo is in the panel. */
  tune: number; layer: string | null; add: Level; slot: number; from: number;
  out: { formats: Format[]; size: Size; bleed: boolean; kind: FileKind };
}
/** What a drawing says of itself. */
export interface Seen {
  scene: Scene;
  /** Controls that change nothing on this design. */
  dead: string[];
  note: string;
  own: (OwnFile & { family: string })[];
  photos: Record<string, [number, number] | null>;
  logo: { kind: 'svg' | 'png'; w: number; h: number; colours: string[]; map: boolean; undrawn: string[]; first: Record<string, LogoTarget> } | null;
}
export type St = State<Spec, Desk>;
