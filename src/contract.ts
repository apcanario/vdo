// THE CONTRACT OF A MIRROR. One small file for each app (src/mirrors/<app>.ts) says all that the wrapper has to know:
// its engine, its controls, how it draws, how it plays, what it gives and what it takes. The wrapper has no word about any app.
// docs/CONTRACT.md is the same in prose, with the steps to add an app. A change here needs a yes from the conductor.
//
// Two rules carry it:
// 1. A state is plain data. `work` is what a person makes: undo, Keep and the storage are about it. `desk` is how the hand works on it
//    (a view, a lock, which graphic is tuned): kept too, but never a step of undo. The wrapper sees by itself which of the two changed.
// 2. A control is a pure pair, get and set. It never draws and never touches the page. What takes time runs on the bench (a worker),
//    so the finger never waits.

export interface State<W = unknown, D = unknown> { work: W; desk: D }
export type Pen = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
/** The colours of the strip in the mode of now. */
export interface Ink { plane: string; shut: string; mark: string; soft: string; ink: string; accent: string }

// ---- controls -------------------------------------------------------------------------------------------------------------------

/** S: the state of the app. N: what its last drawing said (`Work.draw`), or null before the first. */
export interface Base<S, N> {
  /** Its own in the app, for ever: it is in what is stored and in the tests. */
  id: string;
  /** The word that a person reads. */
  name: string | ((s: S, n: N | null) => string);
  /** The rows of docs/start/strip/SPEC.md, section 10, that it stands for: the text of their first cell. */
  rows: string[];
  /** Its lock, by the id in `Mirror.locks`. */
  lock?: string;
  /** False: the thing of now has no such control. It is not on the strip; in a panel it is not there, or, with `why`, it stands there and is off. */
  there?(s: S, n: N | null): boolean;
  /** One short sentence in the place of the control while `there` is false. */
  why?: string | ((s: S, n: N | null) => string);
  /** Set by hand: the panel then offers "Auto", which calls `free`. */
  held?(s: S, n: N | null): boolean;
  free?(s: S, n: N | null): S;
  /** A short line under the control in a panel. */
  hint?(s: S, n: N | null): string;
}
/** Whole numbers between two ends, as a person sees them. An engine that has 0 to 1 turns them in get and set. */
export interface Range<S, N> extends Base<S, N> {
  kind: 'range'; min: number; max: number;
  /** Other ends for the thing of now. */
  ends?(s: S, n: N | null): [number, number];
  get(s: S, n: N | null): number; set(s: S, v: number, n: N | null): S;
  /** The value as words. Without it: the number. */
  say?(v: number, s: S, n: N | null): string;
  /** Where it starts: marked on the strip when the value has left it. */
  home?: number;
  /** On the strip: 8 px for 1 and a figure at each 10, or, for 16 values and fewer, a step for each. Other numbers for this one: */
  ruler?: { unit?: number; every?: number; steps?: boolean };
  ahead?: boolean;
}
export interface Step { id: string; name: string; /** The word on the strip, where the name is long. */ short?: string; /** It is there and cannot be taken now. */ off?: boolean; /** Colours in place of a word. */ colours?: string[] }
/** One of a list. */
export interface Steps<S, N> extends Base<S, N> {
  kind: 'steps';
  steps(s: S, n: N | null): Step[];
  /** The place in the list; -1 for none of them. */
  get(s: S, n: N | null): number; set(s: S, i: number, n: N | null): S;
  /** The work with the values beside the chosen one is made ahead on the bench, while no finger moves: when the strip moves, it follows in
   *  the same frame. For an app on the bench whose drawing takes longer than a frame. The strip itself has only figures and words. */
  ahead?: boolean;
  /** The list is worked out on the bench: the name of a job (`Mirror.jobs`) that runs when the control comes to the middle and `ready` is false. */
  prepare?: { job: string; ready(s: S): boolean };
}
/** Any mix of a list. On the strip a swipe only looks, a tap switches. */
export interface Mix<S, N> extends Base<S, N> { kind: 'mix'; steps(s: S, n: N | null): Step[]; on(s: S, i: number, n: N | null): boolean; flip(s: S, i: number, n: N | null): S }
export interface Switch<S, N> extends Base<S, N> { kind: 'switch'; get(s: S, n: N | null): boolean; set(s: S, on: boolean, n: N | null): S; words?: [on: string, off: string] }
/** Words of a person. Typing is one step of undo from the first letter to the last. */
export interface Text<S, N> extends Base<S, N> { kind: 'text'; get(s: S, n: N | null): string; set(s: S, text: string, n: N | null): S; /** More than one line. */ long?: boolean }
/** A colour out of all colours. */
export interface Colour<S, N> extends Base<S, N> { kind: 'colour'; get(s: S, n: N | null): string; set(s: S, hex: string, n: N | null): S }
/** Buttons: each does one thing. */
export interface Act<S, N> extends Base<S, N> { kind: 'act'; acts(s: S, n: N | null): { id: string; name: string; off?: boolean }[]; run(id: string, hand: Hand<S, N>): void | Promise<void> }
/** Something to play with a finger. u: along the strip, c: across it, 0 to 1, up and right are more. */
export interface Surface<S, N> extends Base<S, N> { kind: 'surface'; down(u: number, c: number, hand: Hand<S, N>): void; move(u: number, c: number, hand: Hand<S, N>): void; up(hand: Hand<S, N>): void; draw(p: { g: Pen; w: number; h: number; upright: boolean; ink: Ink; s: S; n: N | null }): void }
/** Controls that depend on the thing of now, such as the sliders of the graphic that is tuned. They stand in the panel in this place. */
export interface Group<S, N> extends Base<S, N> { kind: 'group'; of(s: S, n: N | null): Control<S, N>[] }
export type Control<S = any, N = any> = Range<S, N> | Steps<S, N> | Mix<S, N> | Switch<S, N> | Text<S, N> | Colour<S, N> | Act<S, N> | Surface<S, N> | Group<S, N>;

/** What an act or a surface can ask of the wrapper. */
export interface Hand<S, N> {
  readonly s: S; readonly n: N | null;
  /** Changes the state. A change of `work` is one step of undo; calls with the same `as` in a row are one step together. */
  put(f: (s: S) => S, as?: string): void;
  /** Runs a job of the app on the bench. A new state in its answer is put, what it says is shown. */
  job(name: string, arg?: unknown): Promise<void>;
  /** The person picks files on the phone. An empty list: none. */
  files(accept: string, many?: boolean): Promise<File[]>;
  say(words: string): void;
  copy(text: string): void;
  /** Draws again: something changed that is not in the state. */
  draw(): void;
  /** Goes to a control, on the strip or in its panel. */
  go(id: string): void;
}

// ---- the bench: what takes time --------------------------------------------------------------------------------------------------

export interface Kit {
  /** A file of public/ by its path, also in the one-file build. */
  file(path: string): Promise<Uint8Array>;
  /** True in the build that is one file: public/packs/<app>-more.bin is not in it. */
  small: boolean;
}
/** 'work': the picture on the screen, sharp. 'moving': the same while a finger moves, may be coarse. 'ahead': made before it is asked for, `Steps.ahead`, may be coarse. 'kept': a small one of a kept thing. */
export type For = 'work' | 'moving' | 'ahead' | 'kept';
export interface Draw<S> { g: Pen; w: number; h: number; s: S; for: For; ink: Ink; /** Seconds, for what moves. */ t: number }
export interface Work<S, N> {
  /** 'bench': `draw` runs in the worker, the picture comes when it comes. 'page': it runs in the page, in each frame while something plays or moves; keep it under 8 ms. */
  at: 'bench' | 'page';
  /** One time, before the first drawing: fonts, tables. */
  open?(kit: Kit): Promise<void>;
  /** The word for the thing: "Poster". */
  name: string;
  /** Width and height of the thing at its full size, px, or null: it fills the place. `w` and `h` of a drawing have this shape and are never larger. */
  shape(s: S): [number, number] | null;
  /** Draws on a clean canvas of w x h device px, and gives what the controls want to know of it: plain data, or null (then the last answer stays). */
  draw(d: Draw<S>): N | null | Promise<N | null>;
  /** The page has a new `n`. For a table in the page that the controls read. */
  heard?(n: N): void;
  /** The words of a screen reader for the picture. */
  words(s: S): string;
  /** A finger on the picture, 0 to 1 from the left and from the top. The answer: the id of a text control that opens for writing, or nothing. */
  tap?(x: number, y: number, hand: Hand<S, N>): string | void;
  /** The picture is an instrument: every finger, also while it moves. Then `tap` is not called. */
  touch?: { on(s: S): boolean; down(id: number, x: number, y: number, hand: Hand<S, N>): void; move(id: number, x: number, y: number, hand: Hand<S, N>): void; up(id: number, hand: Hand<S, N>): void };
  /** On a tablet on its side the picture stands a second time, small, above the words, while one of these controls is chosen. */
  small?: string[];
  /** While true the picture has the whole screen and the parts of the wrapper are away. It opens when this turns from false to true. A tap on the picture, Enter and
   *  Escape call `tap` and always bring the wrapper back, and so does a change of app: whether `full` is false then or not. */
  full?(s: S): boolean;
}
/** What a job answers: a new state, words for the person, or both. The wrapper drops the state when a finger changed `work` meanwhile, except with `always`. */
export interface Said<S> { s?: S; say?: string; always?: boolean }
export type Job<S> = (s: S, arg: any, kit: Kit) => Promise<Said<S>>;

// ---- sound, files, gifts ------------------------------------------------------------------------------------------------------------

/** An app that sounds. It runs in the page. The wrapper calls `play` only from a touch or a key. */
export interface Sound<S> {
  playing(): boolean; /** The hand is for an app whose Play also changes the state, for example the view. */ play(s: S, hand?: Hand<S, any>): void; stop(): void;
  /** The state changed, also while it is silent: the engine follows. */
  follow(s: S): void;
  /** Another app comes to the front: everything stops. */
  leave(): void;
  /** Another app listens: `ear` gets the context and the node through which all sound of this one passes, at once when they are there, else when they come. It connects to
   *  the node and takes only its own connection away again. Gives back what ends the wait. */
  listen?(ear: (ctx: AudioContext, out: AudioNode) => void): () => void;
  /** The tempo of now, or null for a sound that has none. */
  beat?(): Beat | null;
}
/** `long`: seconds of a beat. `at`: a moment, in the time of the context, at which a bar began. `bar`: beats in a bar. */
export interface Beat { long: number; at: number; bar: number }
/** What the wrapper lends of another app, so no mirror reaches into another one. */
export interface Other {
  id: string; name: string;
  /** The person has made something in it. */ used: boolean;
  /** Another word for each other work: has it changed since? */ mark(): string;
  /** Of its work of now, or of a work that came with an earlier gift. */ give<K extends Gift['kind']>(kind: K, work?: unknown): Promise<Extract<Gift, { kind: K }>>;
  /** Only an app that can be heard has it. `play` is called only from a touch or a key. */
  sound?: { playing(): boolean; play(): void; stop(): void; listen: NonNullable<Sound<any>['listen']>; beat(): Beat | null };
}
export interface Made { name: string; type: string; bytes: Blob }
export interface Out<S> {
  /** The ids of the controls of its options, in the order of the strip. `simple`: those that Simple shows. */
  controls: string[]; simple: string[];
  /** Makes the files, on the bench for a `Work` on the bench. `tell`: how much is done. An error says in its message what went wrong. */
  make(s: S, tell: (done: number, of: number) => void): Promise<Made[]>;
  /** Something runs that makes a file, such as a recording. While `on`, the Export button has the point and says Stop, one tap ends it, and the picture is drawn on. `name`: what a screen reader says. */
  busy?: { on(s: S): boolean; stop(s: S): void; name: string };
  /** The names of the files, with ', ' between them. */
  line(s: S): string;
}
/** What one app gives to another. */
export type Gift =
  | { kind: 'font'; from: string; name: string; files: { name: string; bytes: ArrayBuffer }[] }
  | { kind: 'picture'; from: string; name: string; bytes: Blob; w: number; h: number; words: string[] }
  | { kind: 'sound'; from: string; name: string; bytes: Blob; seconds: number }
  | Parts;
/** A picture as its parts, from the back to the front, in px of its full size. `work`: what it was made of, to ask for it again. */
export interface Parts { kind: 'parts'; from: string; name: string; work: unknown; w: number; h: number; ground: string; words: string[]; parts: Part[] }
interface Rect { x: number; y: number; w: number; h: number }
/** One part: a path with its colours, or a small picture. */
export interface Part {
  id: number;
  /** 'ground' and 'plane': large flat pieces. 'plate' lies under a text. 'title': one letter of it. 'small': a line of small text. */
  kind: 'ground' | 'plane' | 'shape' | 'plate' | 'title' | 'small';
  /** Parts with the same `item` belong together; `n` is the place of this one among them. */ item: number; n: number;
  box: Rect; mid: [number, number]; /** Radians: a text that leans. */ turn: number;
  /** A letter: its width and height along its own line. */ own?: [number, number]; /** A text: the whole line. */ line?: Rect;
  /** It is seen only in here, and this window stays where it is: its box, and its exact cuts. */ window?: Rect; hold?: Trim[];
  shapes?: Shape[]; picture?: ImageBitmap | HTMLCanvasElement;
}
/** A path as a row of numbers: 0 x y goes there, 1 x y is a line, 2 and six numbers a curve, 3 closes. */
export interface Trim { d: number[]; odd: boolean }
export type Fill = string | { /** Four numbers: from, to. Six: with a radius each. */ k: number[]; stops: [number, string][] };
export interface Shape { d: number[]; a: number; /** Cuts that go with the shape. */ clip: Trim[]; fill?: Fill; odd?: boolean; line?: Fill; w?: number; cap?: CanvasLineCap; join?: CanvasLineJoin; miter?: number; dash?: number[] }

// ---- the mirror -----------------------------------------------------------------------------------------------------------------------

export interface Section<S = any> { name: string; tabs: { name: string; controls: string[]; /** The tab is there only then: a group that belongs to one mode of the app. */ when?(s: S): boolean }[] }
export interface Mirror<W = any, D = any, N = any> {
  id: string;
  name: string;
  /** What it does, in at most five words. */
  does: string;
  /** Its folder in apps/, where apps/lock.json has it. */
  engine: string;
  /** A new thing. */
  start(): State<W, D>;
  /** What was stored, made whole. Never throws: what it cannot read takes its start value. */
  read(raw: unknown): State<W, D>;

  /** The state as it is seen now, where an app goes on by itself. Keep stores this one. Without it: the state itself. */
  now?(s: State<W, D>): State<W, D>;

  /** All its controls. The order says nothing. */
  controls: Control<State<W, D>, N>[];
  /** Simple: the ids on the strip, in their order. `upright`: a tablet on its side. */
  strip(s: State<W, D>, upright: boolean): string[];
  /** The one that is chosen on the first day. */
  first: string;
  /** Advanced: the row of sections and their tabs. */
  sections: Section<State<W, D>>[];
  /** In the menu of the app name. */
  menu: string[];
  /** The control of the views, `steps`: in Advanced a row above the work. */
  views?: string;
  /** What Shuffle leaves alone. Each is a boolean in `desk`. */
  locks?: { id: string; name: string }[];
  locked?(s: State<W, D>): string[];
  lock?(s: State<W, D>, id: string, on: boolean): State<W, D>;

  /** The big button. For an app with `sound` it is Play and Stop, and `main` is not there. */
  main?: { name: string; run?(s: State<W, D>): State<W, D>; /** Or a job, when it takes longer than 8 ms. */ job?: string };
  /** The button beside it. 'lock': the lock of the control that is chosen. */
  second?: 'lock' | { name: string; run(s: State<W, D>, hand: Hand<State<W, D>, N>): State<W, D> | string };
  /** Keep: whole things that a person comes back to. `name`: the word on the strip and in the views. */
  keep?: { name: string };
  undo: boolean;

  /** The app comes to the front: this is what the others lend it. */
  meet?(others: Other[], hand: Hand<State<W, D>, N>): void;
  /** The app whose sound this one uses, by its id. The wrapper lets that one play on: it gets its `leave` when this one goes to the back or hears another one. */
  hears?(s: State<W, D>): string | null;

  work: Work<State<W, D>, N>;
  sound?: Sound<State<W, D>>;
  jobs?: Record<string, Job<State<W, D>>>;
  out?: Out<State<W, D>>;
  /** What it can give, by the kind. It runs where `Work` runs. */
  gives?: Partial<{ [K in Gift['kind']]: (s: State<W, D>, kit: Kit) => Promise<Extract<Gift, { kind: K }>> }>;
  /** What it can take, by the kind. The answer is a state that uses it, and the control where a person sees it. */
  takes?: Partial<{ [K in Gift['kind']]: { job: Job<State<W, D>>; go: string } }>;
}
/** An app that is not there yet: its door says so. */
export interface Door { id: string; name: string; does: string; later: string }

/** Helps TypeScript: `export default mirror<W, D, N>({ ... })`. */
export const mirror = <W, D, N>(m: Mirror<W, D, N>): Mirror<W, D, N> => m;
export const nameOf = <S, N>(c: Control<S, N>, s: S, n: N | null): string => typeof c.name === 'function' ? c.name(s, n) : c.name;
export const isThere = <S, N>(c: Control<S, N>, s: S, n: N | null): boolean => c.there?.(s, n) ?? true;
