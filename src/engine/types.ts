// What a theme gives, and what a picture is. The engine has no word about any theme; docs/plan.md says why it is cut like this.

/** Red, green, blue, 0 to 1. */
export type Rgb = [number, number, number];
/** A layer as the shader takes it. `table`: 8 numbers for each cell of cols x rows; where it stands among the others is written into `numbers[row]`. */
export interface Baked { numbers: Float32Array; row: number; cols: number; rows: number; table: Float32Array }
/** A 2d canvas that nobody sees. */ export type Paper = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
/** A picture that is drawn on a 2d canvas (`Theme.paint`): which drawing, at which moment in seconds, and how. Plain data, so a worker can take it. `t2` and `k`: the end of a film that closes, where so much of another moment lies over it. `side`: the shorter side of its frame in its own px. The colours as #rrggbb. */
export interface Drawn { id: string; t: number; t2?: number; k?: number; breath: number; bass: number; side: number; near: number; thick: number; dense: number; big: string; T: string[]; sun: string }
export interface Frame { ground: Rgb; /** For a theme that paints. */ drawn?: Drawn; layers: Baked[]; /** For a theme of light: the pictures behind this one (past.ts). */ trail?: Trail; /** What lies over the picture, whatever has drawn it. Nothing: the picture itself. */ over?: Over; /** For Play: the hand that lies on it, as `pack` in src/play/hand.ts writes it. */ hand?: Float32Array }
/** Effects over a finished picture (src/effects/): which are on, and how they stand at this moment. */
export interface Over { on: string; numbers: Float32Array }
/** The steps before a picture, oldest first: `count` rows of numbers in `list`. `step` is the number of the newest in the film `film`, `part` how much of the next step has gone by. */
export interface Trail { film: number; step: number; part: number; count: number; list: Float32Array }
/** The states that scenes share. 'full' is reached in two ways: `cover`, the forms cover all; `clear`, they shrink to nothing. */
export type Door = 'cover' | 'clear' | 'one' | 'dots' | 'lines';
/** What a scene knows when it draws. */
export interface Ctx {
  /** Ground, form, accent. */ ink: [Rgb, Rgb, Rgb];
  /** Width and height of the picture, the shorter one is 1. */ w: number; h: number;
  /** 0 to 1; .5 is as the scene was made. */ density: number; size: number;
  ears: Ears;
  /** Beats since the home of the scene, less than 0 before it: what moves in a loop goes on through a door. */ flow: number;
  /** 0 to 1: how long a picture stays behind. */ trail: number;
  /** Where in its loop, in beats, the scene stood when it left: more than 0 only in a theme that is `free`. */ since?: number;
  /** Four numbers from 0 to 1 that make this visit another one than the last. */ v: number[];
  /** The age of the scene in seconds, at the pace of the start: what goes slowly hangs on it, in the loop and in the doors, and never in a state (life.ts). */ life: number;
  /** How old it was when this round of the loop began, or is when this door stands at home, and which round it is: what happens once in a round hangs on these. */ then: number; round: number;
  /** In a film that closes, for a scene that only goes forward: its age, which does not turn round, and near the end the age that it had before the beginning, with how much of that is there (`Walk.run`). */ run?: Run;
}
export interface Run { t: number; t2?: number; k?: number }
export interface Scene {
  id: string; name: string;
  /** Length of the loop. */ beats: number;
  /** u: 0 to 1. At 0 and at 1 it is the same picture, its home. */ loop(u: number, c: Ctx): Frame;
  /** u 0: home. u 1: the state. Played backwards it is the way in. */ doors: Partial<Record<Door, (u: number, c: Ctx) => Frame>>;
  /** The home is this state already: no way to go. */ home?: Door; /** It cannot hold minutes: it comes only when a person asks for it. */ aside?: boolean;
}
export interface Palette { id: string; name: string; /** Paper, ink and accent, as #rrggbb. */ colours: [string, string, string]; /** Ink and accent on a ground with this id, where the ones that are worked out would look like another palette. */ on?: Record<string, [string, string]>; /** On such a ground: the ones that are worked out. The palettes that are related to it go on to these, so a film with one of them keeps its colours. */ plain?: [string, string, string] }
/** How a scene begins when a person picks it. One for each scene. */
export interface Entry { scene: string; /** The names that it had when it was a list of its own: what was stored with one still opens. */ was?: string[]; seed: number; palette: string; inks: 1 | 2; speed: number; density: number; size: number; trail?: number; /** It goes on to other colours. */ wander?: boolean; pool: string[] }
export interface Theme {
  id: string; name: string; scenes: Scene[]; palettes: Palette[]; /** One for each scene; the first one opens the theme. */ entries: Entry[];
  /** The body of the fragment shader. */ shader: string; /** vec4 for each layer. */ size: number; /** The most layers. */ layers: number;
  /** A theme that is drawn on a 2d canvas: it paints `Frame.drawn` in w x h px, and the shader finds that as the texture `A`. Its scenes go only forward, and they have no beat of their own. */ paint?(g: Paper, w: number, h: number, d: Drawn): void;
  /** A theme that draws with light: many small elements over the pictures before them. Then `shader` is empty, and a frame has one layer of numbers. */ light?: Light;
  /** A theme of bodies: the body of the vertex shader, where corner CORNER of body BODY stands. `shader` then colours a body, and a layer has as many bodies as its table has columns; they are drawn in that order. */ bodies?: string;
  /** Its doors begin at any moment of a loop: Next need not wait for the home. */ free?: boolean;
  /** What it is, in a few words, for the control Theme and for a person who does not see the picture. */ does?: string; about?: string;
  /** It hears the middle of a sound too, and does this with it. */ middle?: string; high?: string;
  /** How it answers a hand on the picture (src/play/). */ play?: Answer;
}
/** A hand on the picture at one moment. Lengths are in shorter sides, the middle is 0, up is more. */
export interface Touch {
  /** Where it is. */ x: number; y: number; /** How much it is there: 1 while it presses. When it has let go it swings to 0, and goes below it on the way. */ k: number; /** Beats that it has been there. */ held: number;
  /** Half the width and height of the picture. */ w: number; h: number;
  /** Its last ways: where each ended, and how far it still pushes there. */ way: { x: number; y: number; dx: number; dy: number; /** How much of a mark is left there, 0 to 1: nothing where it only rested. */ mark: number }[];
}
/** The answer of a theme. */
export interface Answer {
  /** The place of the finger as amounts of the scene. */ look?(l: Amounts, t: Touch): Amounts;
  /** The picture with the hand in it. It may write into the frame. */ hand(f: Frame, t: Touch): Frame;
  /** The shader of the theme with the hand in it: the theme itself stays word for word what it was. */ shade?(shader: string): string;
}
export interface Amounts { density: number; size: number; trail: number }
/** `elements`: how many, 16000 at most. `element`: GLSL, `void element(out vec3 p,out vec3 q,out float wide,out vec3 col,out float sign)`: where element ELEMENT begins and ends, before the eye
 *  at 0 that looks along z; half its width; its light; more than 0: one more than the number of its sign, less than 0: a part of a line that goes on in the next one. `echo`: GLSL, `vec2 echo(vec2 p,float k)`, where in the last picture the light at p was, k steps ago, and
 *  `vec3 fade(vec3 c,float k)`, what is left of it, and `float between(float part)`: between two steps the strokes have moved off their echo and uncover some of it, so by this it gets weaker. `signs`: a table of 8 x 8 signs, one byte for each point. `left(numbers)`: the share of the light that is left after one step; 0: there is no echo. */
export interface Light { elements: number; element: string; echo: string;
  /** GLSL, `vec3 air(vec2 p)`: soft light at a point of the echo, such as smoke. It reads `N`, the table of `cloud`. */ air?: string; cloud?(): { size: number; data: Uint8Array<ArrayBuffer> }; signs(): { size: number; data: Uint8Array<ArrayBuffer> };
  /** Skins in space that stand behind the elements, such as the wall of a tube, sharp and in each picture. `layers` nets of `rings` x `sides`, drawn ring by ring, from ring 0 on, in each ring one net after the other: so the far comes before the near when a ring has the same depth in all nets.
   *  `place`: GLSL, `vec4 skin(vec2 at,int layer,out vec3 p)`: where the point stands (at.x round it, at.y from ring to ring, 0 to 1), and four numbers for the paint. `paint`: GLSL, `vec4 paint(vec4 w)`: its light, and
   *  how much it covers. Both can read `N`, and share what they declare in `both`. `made`: GLSL, `vec4 made(vec2 at)`: a table that is drawn one time, when the skin is first seen, and that goes on over its edges; the paint reads it from `M`. `on(numbers)`: this picture has them. */ skin?: { rings: number; sides: number; layers: number; place: string; paint: string; made: { wide: number; high: number; how: string }; on(numbers: Float32Array): boolean };
  left(numbers: Float32Array): number }
/** The sound at one moment, 0 to 1. `beat`: how hard the last blow was, `age`: seconds since then. */
export interface Ears { bass: number; high: number; middle?: number; beat?: number; age?: number }
