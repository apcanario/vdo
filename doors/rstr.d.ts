// The types of what doors/rstr.ts gives. Written from apps/rstr/src; only what the suite reads.
export type Facet = 'layout' | 'colour' | 'graphic' | 'type';
export type StyleId = 'swiss' | 'pomo' | 'brutal' | 'vapor' | 'tiles' | 'bauhaus';
export type Format = '1:1' | '3:4' | '9:16' | 'A';
export type Size = '1x' | '2x' | '3x' | 'print';
export type FileKind = 'jpeg' | 'png' | 'webp';
export type Finish = 'clean' | 'grain' | 'grunge' | 'vhs' | 'glitch';
export type Marks = 'off' | 'light' | 'full';
export type Mood = 'clean' | 'geometric' | 'textonly' | 'quirky' | 'raw' | 'dreamy';
export type Energy = 'soft' | 'bold' | 'wild';
export type Level = 'headline' | 'subhead' | 'body' | 'label' | 'caption' | 'data';
export type Slot = 'title' | 'subtitle' | 'info' | 'caption';
export type Shelf = string;
export type Value = string | number | boolean | null;
export interface TextLayer { id: string; level: Level; v: string | { k: string; v: string }[]; on: boolean; pos: string | null }
export interface PhotoSpec { id: string; treatment: string | null; place: { role?: string; scale?: number; x?: number; y?: number; crop?: number; held?: boolean } | null; focus?: { x: number; y: number }; more?: { id: string; treatment: string | null; focus?: { x: number; y: number } }[] }
export type LogoTarget = string;
export interface LogoSpec { id: string; colour: 'original' | { one: LogoTarget } | { map: Record<string, LogoTarget> } | null; place: 'corner' | 'footer' | null; size: 's' | 'm' | 'l' }
export interface Spec {
  v: 4; style: StyleId; format: Format; mode: 'light' | 'dark'; finish: Finish; marks: Marks; seeds: Record<Facet, number>;
  pick: { palette: string | null; colours: Partial<Record<'light' | 'dark', Record<string, string>>> | null; pairing: string | null; motif: string | null; layout: string | null; dialect: string | null; elements: string[] | null; mood: Mood | null; energy: Energy | null; modules?: { graphic: number; photo: number; colour: number } | null };
  photo: PhotoSpec | null; params: Record<string, number | string | boolean>; text: TextLayer[]; logo?: LogoSpec | null;
}
export interface Item { kind: string; name: string; box: unknown; params: Record<string, any>; [k: string]: any }
export interface Scene { w: number; h: number; style: string; palette: string; pairing: string; frame: string; graphics: string[]; items: Item[]; flagged?: string[]; colourWarn?: string[]; modules?: { graphic: number; photo: number; colour: number; text: number }; logo?: { drawn: boolean; note?: string }; [k: string]: any }
export type Where = { at: string; key?: string; slot?: Slot; id?: string; list?: readonly string[] };
interface One { id: string; label: string; where: Where; facet: Facet | null; set?: (s: Spec, v: Value) => Spec }
export interface Choice extends One { kind: 'choice'; options: { v: Value; label: string }[]; drawn?: Value; outside?: string }
export interface Ranged extends One { kind: 'range'; min: number; max: number; step: number; shown?: number; log?: boolean; names?: string[] }
export interface Toggle extends One { kind: 'switch'; off: Value; onLabel: string; offLabel: string }
export type Ctl = Choice | Ranged | Toggle;
export interface DesignColour { roles: string[]; base: string; now: string; label: string }
export interface Advanced { tabs: Record<'style' | 'layout' | 'graphic' | 'type' | 'colour' | 'text' | 'photo', Ctl[]>; positions: Partial<Record<Slot, Ctl>>; layerPlaces: Record<string, Ctl>; colours: DesignColour[] }
export interface Pairing { id: string; name: string; display: { family: string; weight: number } }
export interface OwnFile { visit?: boolean; weight: number; italic: boolean; variable: boolean; axis?: [number, number]; cover: number[]; sum: string }
export interface OwnFamily { name: string; files: OwnFile[]; css: string }
export type Form = Record<string, any>;

export const FORMATS: Record<Format, [number, number]>; export const FORMAT_LIST: Format[]; export const SIZE_LIST: Size[]; export const SIZE_LABEL: Record<Size, string>; export const KIND_LABEL: Record<FileKind, string>;
export function sizesOf(f: Format): Size[];
export function exportDims(f: Format, z: Size, bleed?: boolean): { w: number; h: number; trimW: number; trimH: number };
export function exportName(seed: string, f: Format, width: number, k: FileKind): string;
export function makeExport(s: Spec, use: { pairing?: string }, z: Size, bleed: boolean, k: FileKind, limits?: object, force?: undefined, tell?: (i: number, n: number) => void): Promise<{ blob: Blob; w: number; h: number }>;
export function workingSizes(f: Format, k: FileKind, sizes: Size[], bleed: boolean): Size[];
export function render(c: HTMLCanvasElement | OffscreenCanvas, s: Spec, t: null, use: { pairing?: string }): Scene;
/** Draws a scene, or only some of its items, on any canvas. `noLayer`: what keeps off the text is clipped and not cut out of a layer. */
export function paint(c: unknown, sc: Scene, t: null, o: { noGround?: boolean; noLayer?: boolean }): void;
export function scene(s: Spec, m?: undefined, use?: { pairing?: string }): Scene;
export function choosePairing(s: Spec): Pairing;
export function choosePalette(s: Spec): Form;
export function defaultSpec(seeds?: Partial<Spec['seeds']>): Spec;
export function migrate(raw: unknown): Spec;
export function seedCode(s: Spec['seeds']): string;
export function leadsOf(l: readonly TextLayer[]): Partial<Record<Slot, TextLayer>>;
export function newSeed(): number; export function newSeeds(): Spec['seeds'];
export const FACETS: readonly Facet[]; export const LEVELS: Level[]; export const LEVEL_SLOT: Record<Level, Slot>; export const MAX_LAYERS: number; export const STYLE_ORDER: StyleId[]; export const DIALECTS_OF: Record<StyleId, string[]>;
export function chipsFor(s: Spec, n?: number): { id: string; colours: string[] }[];
export function offersFor(s: Spec, n?: number): { id: string; colours: string[] }[];
export function moodLayout(s: Spec): Spec;
export function advancedOf(s: Spec, sc: Scene, trial?: (s: Spec) => Scene, view?: { any: boolean; shelf: Shelf | null }): Advanced;
export function changes(s: Spec, mine: string, c: Ctl, trial: (s: Spec) => Scene): boolean;
export function designSig(sc: Scene): string;
export const TRIED: string[];
export function apply(s: Spec, c: Ctl, v: Value): Spec; export function read(s: Spec, w: Where): Value; export function human(id: string): string;
export function pairingPicker(s: Spec): Choice; export function setColour(s: Spec, roles: readonly string[], hex: string | null): Spec; export function editedForm(p: Form, s: Spec): Form;
export function treatControls(g: Item, p: Form): Ctl[]; export function treatmentControl(drawn?: string, form?: Form, style?: string): Choice; export function withOwnFont(s: Spec, name: string): Spec;
export function treatmentsFor(style: string): string[]; export function treatOffered(t: string, form: Form): boolean; export const TREATMENT_LABEL: Record<string, string>;
export const STYLES: Record<StyleId, { name: string; blurb: string }>;
export function varietyKey(sc: Scene): string;
export function photosOf(s: Spec): { id: string; treatment: string | null; focus?: { x: number; y: number } }[]; export function photoOf(id?: string | null): { w: number; h: number } | undefined; export function drawnPhotoIdsOf(s: Spec): string[]; export function releasePhotos(keep: Iterable<string>): void; export const PHOTO_MAX: number;
export interface LogoData { id: string; kind: 'svg' | 'png'; w: number; h: number; colours: string[]; map?: boolean; undrawn?: string[] }
export function logoOf(id?: string | null): LogoData | undefined; export function firstMap(d: LogoData): Record<string, LogoTarget>; export function releaseLogos(keep: Iterable<string | undefined>): void;
export function missingOf(sc: Scene, typed?: string): unknown[]; export function missingWords(m: unknown): string;
export const RECIPES: { id: Mood; name: string }[]; export const ENERGY_LIST: { id: Energy; name: string }[];
export function pickerList(style: string, any: boolean, shelf?: Shelf | null): { id: string; name: string; shelf: Shelf }[]; export function shelvesIn(l: { shelf: Shelf }[]): Shelf[]; export const SHELF_LABEL: Record<Shelf, string>; export function plainName(id: string | null | undefined, style?: string): string;
export const WHITE_ID: string; export const BLACK_ID: string;
export function defaultPairing(s: StyleId): Pairing; export function facesOf(p: Pairing): { family: string; weight: number }[]; export function pairingOf(s: StyleId, id?: string | null): Pairing | undefined;
export function ownFamilies(): readonly OwnFamily[]; export function ownFamily(n: string): OwnFamily | undefined; export function ownId(n: string): string; export function ownName(id?: string | null): string | null; export function setOwnFaces(all: readonly (OwnFile & { family: string })[]): void; export function shortName(s: string): string;
export function available(p: Pairing): boolean; export function coreFailures(): string[]; export function ensure(p: Pairing, ms?: number): Promise<boolean>; export function isLoaded(f: { family: string; weight: number }): boolean; export function loadCoreFonts(): Promise<void>; export function setFontBase(url: string): void;
export function addFonts(f: readonly File[]): Promise<{ added: { family: string; weight: number; replaced: boolean }[]; refused: { file: string; why: string }[]; kept: boolean }>; export function removeFont(name: string): Promise<boolean>; export function syncOwnFonts(): Promise<void>;
export function addPhoto(f: Blob): Promise<string>; export function ensurePhoto(id?: string | null): Promise<boolean>; export function addLogo(f: Blob): Promise<string>; export function ensureLogo(id?: string | null): Promise<boolean>;
export type Locks = Record<Facet, boolean>;
export const state: {
  shuffleFresh(s: Spec, l: Locks, recent: readonly string[], keyOf: (s: Spec) => string, seed?: undefined, reject?: (s: Spec) => boolean): { spec: Spec; recent: string[] };
  newDesign(seeds?: Spec['seeds']): Spec; withMood(s: Spec, m: Mood): Spec; withEnergy(s: Spec, e: Energy): Spec; withStyle(s: Spec, y: StyleId): Spec; reroll(s: Spec, f: Facet): Spec; holdPhoto(s: Spec, drawn: Scene | null): Spec;
  withLogo(s: Spec, id: string | null): Spec; setLogo(s: Spec, p: Partial<Pick<LogoSpec, 'colour' | 'place' | 'size'>>): Spec; withPhoto(s: Spec, id: string | null): Spec; setPhotoAt(s: Spec, k: number, id: string): Spec; setPhotoOf(s: Spec, k: number, p: { treatment?: string | null; focus?: { x: number; y: number } }): Spec;
  addPhotoSlot(s: Spec, id: string, drawn: Scene['modules'] | null): Spec; removePhotoSlot(s: Spec, k: number): Spec; newCrop(s: Spec): Spec;
  infoText(v: { k: string; v: string }[]): string; threePairs(t: string): string; addLayer(s: Spec, l: Level): Spec; removeLayer(s: Spec, id: string): Spec; moveLayer(s: Spec, id: string, by: -1 | 1): Spec; layerText(l: TextLayer): string; setLevel(s: Spec, id: string, l: Level): Spec; setLayerText(s: Spec, id: string, t: string): Spec; toggleLayer(s: Spec, id: string): Spec;
};
