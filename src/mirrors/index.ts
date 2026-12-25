// The apps of the suite, in the order of the strip. A new mirror: its file, and its line here.
import type { Door, Mirror } from '../contract.ts';
import esc from './esc.ts';
import fnt from './fnt.ts';
import grv from './grv.ts';
import rdr from './rdr.ts';
import rstr from './rstr.ts';
import video from './video.ts';

export const MIRRORS: Mirror[] = [rstr, fnt, esc, rdr, grv, video];
/** Doors to apps that are not here yet. A mirror takes the place of its door. */
export const DOORS: Door[] = [
];
/** The order on the strip. */
export const ORDER = ['rdr', 'grv', 'rstr', 'esc', 'fnt', 'video'];
