// The themes. A new one: a folder of its own that gives a `Theme` (src/engine/types.ts), and its line here.
import type { Theme } from '../engine/types.ts';
import { swiss } from './swiss/index.ts';
export const THEMES: Theme[] = [swiss];
