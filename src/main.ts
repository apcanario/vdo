// The page, and the bench: one bundle. In a worker there is no document, and the same file does the drawing (src/bench/).
import { work } from './bench/worker.ts';
import { Shell } from './shell/shell.ts';

if (typeof document === 'undefined') work(); else {
  const shell = new Shell(document.getElementById('app')!);
  Object.assign(globalThis, { suite: shell }); // for the tests and the reviewer: no other code reads it
  if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol !== 'file:' && !document.getElementById('suite-code')) navigator.serviceWorker.register('./sw.js').catch(() => {});
  console.log('release: page ready'); // the emulator smoke waits for this line: keep it where the first screen is drawn
}
