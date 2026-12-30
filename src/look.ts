// One app, more than one theme. A theme is a folder with the sheets of the page and front/theme.js; tools/themed.mjs --theme lays it over the app (docs/themes.md).
// What a theme can say stands here, and each thing has the answer of vdo, so an empty theme is vdo. A theme gives values and places; it draws no film, makes no sound and saves nothing itself.
// Not the themes of a film (src/themes/): those are the same in every home of the app.
import own from './front/theme.ts';
import { W } from './words.ts';
import type { Shell } from './shell/shell.ts';

export interface Group { /** The word in the row of the groups. */ name: string; /** Ids of controls, in their order. */ controls: string[]; /** The first one shows its choices in the tiles and the second stands in the line. Else the tiles are the names of the controls, and the chosen one stands in the line. */ lead?: boolean }
export interface Look {
  /** The name on the page. */ name: string | null;
  /** The name of its settings and films in the storage. `from`: where the first ones are read, when it has none of its own yet. */ key: string; from: string | null;
  /** 'strip': the frame of vdo. 'rows': the named places of src/shell/rows.ts. */ layout: 'strip' | 'rows';
  /** Html for the places that are empty: `bar-start`, `bar-end`. A place that gets nothing is not on the page. */ slots: Record<string, string>;
  /** Which keys stand in the places `bar`, `own` and `second`. A key is `name`, `undo`, `keep`, `play` (the pads), `menu`, `next`, `out`, `see`, or the id of a control that is a switch. */ places: { bar: string[]; own: string[]; second: string };
  /** The groups; null: the sections of the app. */ groups: Group[] | null;
  /** Other words for those of src/words.ts, by their name there. */ words: Partial<Record<keyof typeof W, string>>;
  /** The html in a key, such as a sign beside the word; null: the word. `on`: it plays, or the key is on. The keys of the pads: `pads-main`, `pads-second`, and `glitch`, `zoom`, `invert`, `freeze`, `hold`. */ face(key: string, word: string, on: boolean): string | null;
  /** 'own': dark, until the person says light. 'system': as the device, and the settings do not ask. */ mode: 'own' | 'system';
  /** The colour of the bar of the browser. */ bar: { dark: string; light: string };
  /** The film stands still until the person presses Play. */ still: boolean;
  /** The app keeps itself for a start with no network. False where the home does that, or nobody. */ offline: boolean;
  /** One time, when the page stands. */ start(shell: Shell): void;
  /** After each change of what stands in the places. A row that can be wider than its place has `data-lane`. */ drawn(root: HTMLElement): void;
}
/** What a theme gives. The bundle runs in the worker too, where no page is: a theme that asks the page for something when it is loaded gives a function, which is called in the page alone. */
export type Said = Partial<Look> | (() => Partial<Look>);

const said: Said = own;
export const LOOK: Look = {
  name: null, key: 'vdo.v1', from: null, layout: 'strip', slots: {}, places: { bar: ['name', 'undo', 'keep', 'play', 'menu'], own: ['next', 'held', 'out'], second: 'see' }, groups: null, words: {}, face: () => null, mode: 'own', bar: { dark: '#161618', light: '#e4e3df' }, still: false, offline: true, start() {}, drawn() {},
  ...(typeof said === 'function' ? typeof document === 'undefined' ? {} : said() : said),
};
Object.assign(W, LOOK.words);
