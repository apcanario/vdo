// What a theme gives, and what a picture is. The engine has no word about any theme; docs/plan.md says why it is cut like this.

/** Red, green, blue, 0 to 1. */
export type Rgb = [number, number, number];
/** A layer as the shader takes it. `table`: 8 numbers for each cell of cols x rows; where it stands among the others is written into `numbers[row]`. */
export interface Baked { numbers: Float32Array; row: number; cols: number; rows: number; table: Float32Array }
export interface Frame { ground: Rgb; layers: Baked[] }
/** The states that scenes share. 'full' is reached in two ways: `cover`, the forms cover all; `clear`, they shrink to nothing. */
export type Door = 'cover' | 'clear' | 'one' | 'dots' | 'lines';
/** What a scene knows when it draws. */
export interface Ctx {
  /** Ground, form, accent. */ ink: [Rgb, Rgb, Rgb];
  /** Width and height of the picture, the shorter one is 1. */ w: number; h: number;
  /** 0 to 1; .5 is as the scene was made. */ density: number; size: number;
  ears: Ears;
  /** Four numbers from 0 to 1 that make this visit another one than the last. */ v: number[];
}
export interface Scene {
  id: string; name: string;
  /** Length of the loop. */ beats: number;
  /** u: 0 to 1. At 0 and at 1 it is the same picture, its home. */ loop(u: number, c: Ctx): Frame;
  /** u 0: home. u 1: the state. Played backwards it is the way in. */ doors: Partial<Record<Door, (u: number, c: Ctx) => Frame>>;
  /** The home is this state already: no way to go. */ home?: Door;
}
export interface Palette { id: string; name: string; /** Paper, ink and accent, as #rrggbb. */ colours: [string, string, string] }
/** A film to begin with. */
export interface Preset { id: string; name: string; seed: number; scene: string; palette: string; inks: 1 | 2; evolve: number; speed: number; density: number; size: number; pool: string[] }
export interface Theme {
  id: string; name: string; scenes: Scene[]; palettes: Palette[]; presets: Preset[];
  /** The body of the fragment shader. */ shader: string; /** vec4 for each layer. */ size: number; /** The most layers. */ layers: number;
}
/** The sound at one moment, 0 to 1. */
export interface Ears { bass: number; high: number }
