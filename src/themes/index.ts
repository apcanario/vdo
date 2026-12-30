// The themes. A new one: a folder of its own that gives a `Theme` (src/engine/types.ts), and its line here.
import type { Theme } from '../engine/types.ts';
import { brutalist } from './brutalist/index.ts';
import { escape } from './escape/index.ts';
import { liquid } from './liquid/index.ts';
import { phosphor } from './phosphor/index.ts';
import { swiss } from './swiss/index.ts';
export const THEMES: Theme[] = [swiss, phosphor, brutalist, liquid, escape];
