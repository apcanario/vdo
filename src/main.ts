// The page, and the bench: one bundle. In a worker there is no document, and the same file does the drawing (src/bench/, src/engine/stream.ts).
import { work } from './bench/worker.ts';
import { LOOK } from './look.ts';
import { serve } from './engine/stream.ts';
import { doors } from './play/page.ts';
import { Screen } from './play/screen.ts';
import { Shell } from './shell/shell.ts';
import { THEMES } from './themes/index.ts';

if (typeof document === 'undefined') { work(); serve(THEMES); } else if (location.hash === '#output') Object.assign(globalThis, { screen_: new Screen() }); /* the page on the TV (src/play/screen.ts) */ else {
  const shell = new Shell(document.getElementById('app')!);
  if (LOOK.still) shell.m.sound?.stop();
  doors(shell); // Play, beside the app as it is (src/play/)
  Object.assign(globalThis, { vdo: shell }); // for the tests and the reviewer: no other code reads it
  LOOK.start(shell);
  if (LOOK.offline && import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol !== 'file:' && !document.getElementById('vdo-code')) navigator.serviceWorker.register('./sw.js').catch(() => {});
  console.log('release: page ready'); // the emulator smoke waits for this line: keep it where the first screen is drawn
}
