// The apps in the wrapper. There is one: vdo. The wrapper can hold more (docs/CONTRACT.md); its tests put a toy beside it.
import type { Door, Mirror } from '../contract.ts';
import vdo from './vdo.ts';

export const MIRRORS: Mirror[] = [vdo];
export const DOORS: Door[] = [];
export const ORDER = ['vdo'];
