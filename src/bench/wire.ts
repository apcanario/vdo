// What the page and a bench say to each other. Plain data both ways.
import type { For, Gift, Ink, Made, Said, State } from '../contract.ts';
export type Ask =
  | { do: 'draw'; s: State; w: number; h: number; for: For; ink: Ink }
  | { do: 'job'; name: string; s: State; arg?: unknown }
  | { do: 'take'; s: State; gift: Gift }
  | { do: 'give'; kind: Gift['kind']; s: State }
  | { do: 'make'; s: State };
export interface Answers { draw: { picture: ImageBitmap | HTMLCanvasElement; n: unknown }; job: Said<State>; take: Said<State>; give: Gift; make: Made[] }
export type Answer<A extends Ask> = Answers[A['do']];
export type ToBench = { id: number; ask: Ask } | { start: string; base: string; packs: Record<string, ArrayBuffer>; small: boolean };
export type FromBench = { id: number; answer: Answers[keyof Answers] } | { id: number; wrong: string } | { id: number; done: number; of: number } | { ready: true };
